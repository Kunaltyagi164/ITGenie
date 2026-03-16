from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import httpx
from bs4 import BeautifulSoup
import re
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET_KEY', 'itgenie_default_secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Create the main app
app = FastAPI(title="ITGenie API", version="1.0.0")

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["Authentication"])
chat_router = APIRouter(prefix="/chat", tags=["Chat"])
company_router = APIRouter(prefix="/company", tags=["Company"])
knowledge_router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])
tickets_router = APIRouter(prefix="/tickets", tags=["Support Tickets"])

security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str = "admin"
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class CompanySettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_name: str = "My Company"
    company_logo: Optional[str] = None
    company_website: Optional[str] = None
    support_email: Optional[str] = None
    support_phone: Optional[str] = None
    chatbot_name: str = "ITGenie"
    chatbot_greeting: str = "Hello! I'm your IT Support assistant. How can I help you today?"
    it_workflows: List[str] = []
    primary_color: str = "#6366f1"
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CompanySettingsUpdate(BaseModel):
    company_name: Optional[str] = None
    company_logo: Optional[str] = None
    company_website: Optional[str] = None
    support_email: Optional[str] = None
    support_phone: Optional[str] = None
    chatbot_name: Optional[str] = None
    chatbot_greeting: Optional[str] = None
    it_workflows: Optional[List[str]] = None
    primary_color: Optional[str] = None

class KnowledgeEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    category: str = "general"
    source: str = "manual"
    source_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class KnowledgeCreate(BaseModel):
    title: str
    content: str
    category: str = "general"

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    role: str  # "user" or "assistant"
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str
    message_id: str

class SupportTicket(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    category: str = "general"
    priority: str = "medium"
    status: str = "open"
    user_email: Optional[str] = None
    chat_session_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TicketCreate(BaseModel):
    title: str
    description: str
    category: str = "general"
    priority: str = "medium"
    user_email: Optional[str] = None
    chat_session_id: Optional[str] = None

class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None

class WebsiteExtractRequest(BaseModel):
    url: str

class WebsiteExtractResponse(BaseModel):
    success: bool
    entries_created: int
    message: str

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {"user_id": user_id, "email": email, "exp": expiration}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_company_settings():
    settings = await db.company_settings.find_one({}, {"_id": 0})
    if not settings:
        default_settings = CompanySettings()
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.company_settings.insert_one(doc)
        return default_settings.model_dump()
    if isinstance(settings.get('updated_at'), str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    return settings

async def get_knowledge_context():
    entries = await db.knowledge_base.find({}, {"_id": 0}).to_list(100)
    if not entries:
        return ""
    context = "Knowledge Base:\n"
    for entry in entries:
        context += f"- {entry['title']}: {entry['content']}\n"
    return context

# ==================== AUTH ROUTES ====================

@auth_router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "password_hash": hash_password(user_data.password),
        "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email)
    user_response = UserResponse(
        id=user_id,
        email=user_data.email,
        name=user_data.name,
        role="admin",
        created_at=datetime.fromisoformat(user_doc["created_at"])
    )
    return TokenResponse(access_token=token, user=user_response)

@auth_router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"])
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user.get("role", "admin"),
        created_at=datetime.fromisoformat(user["created_at"]) if isinstance(user["created_at"], str) else user["created_at"]
    )
    return TokenResponse(access_token=token, user=user_response)

@auth_router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user.get("role", "admin"),
        created_at=datetime.fromisoformat(current_user["created_at"]) if isinstance(current_user["created_at"], str) else current_user["created_at"]
    )

# ==================== COMPANY ROUTES ====================

@company_router.get("/settings", response_model=CompanySettings)
async def get_settings():
    settings = await get_company_settings()
    return CompanySettings(**settings)

@company_router.put("/settings", response_model=CompanySettings)
async def update_settings(updates: CompanySettingsUpdate, current_user: dict = Depends(get_current_user)):
    settings = await get_company_settings()
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.company_settings.update_one({}, {"$set": update_data})
    
    updated_settings = await get_company_settings()
    return CompanySettings(**updated_settings)

# ==================== KNOWLEDGE BASE ROUTES ====================

@knowledge_router.get("/", response_model=List[KnowledgeEntry])
async def list_knowledge():
    entries = await db.knowledge_base.find({}, {"_id": 0}).to_list(1000)
    for entry in entries:
        if isinstance(entry.get('created_at'), str):
            entry['created_at'] = datetime.fromisoformat(entry['created_at'])
    return entries

@knowledge_router.post("/", response_model=KnowledgeEntry)
async def create_knowledge(entry_data: KnowledgeCreate, current_user: dict = Depends(get_current_user)):
    entry = KnowledgeEntry(
        title=entry_data.title,
        content=entry_data.content,
        category=entry_data.category,
        source="manual"
    )
    doc = entry.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.knowledge_base.insert_one(doc)
    return entry

@knowledge_router.delete("/{entry_id}")
async def delete_knowledge(entry_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.knowledge_base.delete_one({"id": entry_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Entry not found")
    return {"message": "Entry deleted"}

@knowledge_router.post("/extract", response_model=WebsiteExtractResponse)
async def extract_from_website(request: WebsiteExtractRequest, current_user: dict = Depends(get_current_user)):
    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as http_client:
            response = await http_client.get(request.url)
            response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'lxml')
        
        # Remove script and style elements
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.decompose()
        
        entries_created = 0
        
        # Extract FAQs from common patterns
        faq_sections = soup.find_all(['section', 'div'], class_=re.compile(r'faq|help|support', re.I))
        for section in faq_sections:
            questions = section.find_all(['h2', 'h3', 'h4', 'dt', 'button'])
            for q in questions[:10]:  # Limit to 10 per section
                q_text = q.get_text(strip=True)
                if len(q_text) > 10 and '?' in q_text or len(q_text) > 20:
                    # Find the answer
                    answer_elem = q.find_next(['p', 'dd', 'div'])
                    if answer_elem:
                        a_text = answer_elem.get_text(strip=True)
                        if len(a_text) > 20:
                            entry = KnowledgeEntry(
                                title=q_text[:200],
                                content=a_text[:1000],
                                category="faq",
                                source="website",
                                source_url=request.url
                            )
                            doc = entry.model_dump()
                            doc['created_at'] = doc['created_at'].isoformat()
                            await db.knowledge_base.insert_one(doc)
                            entries_created += 1
        
        # Extract main content headings and paragraphs
        main_content = soup.find(['main', 'article']) or soup.find('body')
        if main_content:
            headings = main_content.find_all(['h1', 'h2', 'h3'])[:15]
            for heading in headings:
                h_text = heading.get_text(strip=True)
                if len(h_text) > 5:
                    # Get following paragraphs
                    content_parts = []
                    for sibling in heading.find_next_siblings()[:3]:
                        if sibling.name in ['p', 'ul', 'ol']:
                            content_parts.append(sibling.get_text(strip=True))
                        elif sibling.name in ['h1', 'h2', 'h3']:
                            break
                    
                    if content_parts:
                        content = ' '.join(content_parts)
                        if len(content) > 30:
                            entry = KnowledgeEntry(
                                title=h_text[:200],
                                content=content[:1000],
                                category="documentation",
                                source="website",
                                source_url=request.url
                            )
                            doc = entry.model_dump()
                            doc['created_at'] = doc['created_at'].isoformat()
                            await db.knowledge_base.insert_one(doc)
                            entries_created += 1
        
        return WebsiteExtractResponse(
            success=True,
            entries_created=entries_created,
            message=f"Successfully extracted {entries_created} knowledge entries from the website"
        )
    except httpx.HTTPError as e:
        logger.error(f"HTTP error extracting from {request.url}: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to fetch website: {str(e)}")
    except Exception as e:
        logger.error(f"Error extracting from {request.url}: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing website: {str(e)}")

# ==================== CHAT ROUTES ====================

@chat_router.post("/send", response_model=ChatResponse)
async def send_message(request: ChatRequest):
    session_id = request.session_id or str(uuid.uuid4())
    
    # Save user message
    user_msg = ChatMessage(session_id=session_id, role="user", content=request.message)
    user_doc = user_msg.model_dump()
    user_doc['timestamp'] = user_doc['timestamp'].isoformat()
    await db.chat_messages.insert_one(user_doc)
    
    # Get company settings and knowledge context
    company = await get_company_settings()
    knowledge_context = await get_knowledge_context()
    
    # Get chat history for context
    history = await db.chat_messages.find(
        {"session_id": session_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(20)
    
    # Build system message
    system_message = f"""You are {company.get('chatbot_name', 'ITGenie')}, a friendly and helpful IT Support assistant for {company.get('company_name', 'the company')}.

Your role is to help employees troubleshoot IT issues, answer technical questions, and guide them through common IT problems.

Be conversational, helpful, and clear. If you can't solve a problem, suggest creating a support ticket.

Common IT issues you can help with:
- VPN connection problems
- Slow computer performance
- Email/Outlook issues
- Network connectivity problems
- Printer issues
- Password resets
- Software installation help
- General troubleshooting

{knowledge_context}

Company Support Contact: {company.get('support_email', 'IT Support Team')}

If the issue requires human intervention, kindly suggest the user create a support ticket."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_message
        )
        chat.with_model("openai", "gpt-5.2")
        
        # Build conversation context
        conversation_context = ""
        for msg in history[-10:]:
            role_label = "User" if msg['role'] == 'user' else "Assistant"
            conversation_context += f"{role_label}: {msg['content']}\n"
        
        full_message = f"{conversation_context}\nUser: {request.message}" if conversation_context else request.message
        
        user_message = UserMessage(text=full_message)
        ai_response = await chat.send_message(user_message)
        
    except Exception as e:
        logger.error(f"AI error: {e}")
        ai_response = f"I apologize, but I'm having trouble connecting to my AI systems right now. Please try again in a moment, or contact IT support directly at {company.get('support_email', 'your IT department')}."
    
    # Save assistant message
    assistant_msg = ChatMessage(session_id=session_id, role="assistant", content=ai_response)
    assistant_doc = assistant_msg.model_dump()
    assistant_doc['timestamp'] = assistant_doc['timestamp'].isoformat()
    await db.chat_messages.insert_one(assistant_doc)
    
    return ChatResponse(
        response=ai_response,
        session_id=session_id,
        message_id=assistant_msg.id
    )

@chat_router.get("/history/{session_id}", response_model=List[ChatMessage])
async def get_chat_history(session_id: str):
    messages = await db.chat_messages.find(
        {"session_id": session_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(100)
    
    for msg in messages:
        if isinstance(msg.get('timestamp'), str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return messages

@chat_router.get("/sessions", response_model=List[Dict[str, Any]])
async def get_chat_sessions():
    pipeline = [
        {"$group": {
            "_id": "$session_id",
            "message_count": {"$sum": 1},
            "last_message": {"$last": "$timestamp"},
            "first_message": {"$first": "$content"}
        }},
        {"$sort": {"last_message": -1}},
        {"$limit": 50}
    ]
    sessions = await db.chat_messages.aggregate(pipeline).to_list(50)
    return [{"session_id": s["_id"], "message_count": s["message_count"], 
             "last_message": s["last_message"], "preview": s["first_message"][:50]} for s in sessions]

# ==================== TICKET ROUTES ====================

@tickets_router.get("/", response_model=List[SupportTicket])
async def list_tickets():
    tickets = await db.support_tickets.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for ticket in tickets:
        if isinstance(ticket.get('created_at'), str):
            ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
        if isinstance(ticket.get('updated_at'), str):
            ticket['updated_at'] = datetime.fromisoformat(ticket['updated_at'])
    return tickets

@tickets_router.post("/", response_model=SupportTicket)
async def create_ticket(ticket_data: TicketCreate):
    ticket = SupportTicket(
        title=ticket_data.title,
        description=ticket_data.description,
        category=ticket_data.category,
        priority=ticket_data.priority,
        user_email=ticket_data.user_email,
        chat_session_id=ticket_data.chat_session_id
    )
    doc = ticket.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.support_tickets.insert_one(doc)
    return ticket

@tickets_router.get("/{ticket_id}", response_model=SupportTicket)
async def get_ticket(ticket_id: str):
    ticket = await db.support_tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(ticket.get('created_at'), str):
        ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
    if isinstance(ticket.get('updated_at'), str):
        ticket['updated_at'] = datetime.fromisoformat(ticket['updated_at'])
    return ticket

@tickets_router.put("/{ticket_id}", response_model=SupportTicket)
async def update_ticket(ticket_id: str, updates: TicketUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    result = await db.support_tickets.update_one({"id": ticket_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return await get_ticket(ticket_id)

@tickets_router.delete("/{ticket_id}")
async def delete_ticket(ticket_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.support_tickets.delete_one({"id": ticket_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"message": "Ticket deleted"}

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "ITGenie API is running", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include all routers
api_router.include_router(auth_router)
api_router.include_router(chat_router)
api_router.include_router(company_router)
api_router.include_router(knowledge_router)
api_router.include_router(tickets_router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
