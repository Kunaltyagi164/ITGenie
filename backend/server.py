from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi import status as http_status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import Response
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
import psutil
import platform
import socket
import subprocess
import base64
import io
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAITextToSpeech, OpenAISpeechToText
from email_service import email_service, create_ticket_notification_email, create_ticket_update_email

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
app = FastAPI(title="ITGenie API", version="2.0.0")

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["Authentication"])
chat_router = APIRouter(prefix="/chat", tags=["Chat"])
company_router = APIRouter(prefix="/company", tags=["Company"])
knowledge_router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])
tickets_router = APIRouter(prefix="/tickets", tags=["Support Tickets"])
voice_router = APIRouter(prefix="/voice", tags=["Voice Assistant"])
system_router = APIRouter(prefix="/system", tags=["System Analysis"])
users_router = APIRouter(prefix="/users", tags=["User Management"])
email_router = APIRouter(prefix="/email", tags=["Email Settings"])
analytics_router = APIRouter(prefix="/analytics", tags=["Analytics"])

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

# Employee User Models (for client app users)
class EmployeeCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    department: Optional[str] = None
    employee_id: Optional[str] = None
    is_admin: bool = False

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    department: Optional[str] = None
    employee_id: Optional[str] = None
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None

class EmployeeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    department: Optional[str] = None
    employee_id: Optional[str] = None
    role: str = "employee"
    is_active: bool = True
    is_admin: bool = False
    created_at: datetime

class EmployeeLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: EmployeeResponse
    company: Dict[str, Any]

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
    # Ticket settings
    ticket_notification_mode: str = "local"  # "local", "smtp", or "gmail_api"
    ticket_notification_email: Optional[str] = None
    ticket_auto_assign: bool = False
    ticket_default_assignee: Optional[str] = None
    # SMTP Settings
    smtp_host: Optional[str] = None
    smtp_port: int = 587
    smtp_username: Optional[str] = None
    smtp_password: Optional[str] = None  # Stored encrypted in production
    smtp_use_tls: bool = True
    # Gmail API Settings
    gmail_connected: bool = False
    gmail_email: Optional[str] = None
    gmail_credentials: Optional[Dict[str, Any]] = None  # OAuth tokens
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
    ticket_notification_mode: Optional[str] = None
    ticket_notification_email: Optional[str] = None
    ticket_auto_assign: Optional[bool] = None
    ticket_default_assignee: Optional[str] = None
    # SMTP Settings
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    smtp_username: Optional[str] = None
    smtp_password: Optional[str] = None
    smtp_use_tls: Optional[bool] = None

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
    role: str
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    include_system_context: bool = False
    language: str = "en"
    user_id: Optional[str] = None  # For client app users

class ChatResponse(BaseModel):
    response: str
    session_id: str
    message_id: str
    ticket_created: Optional[Dict[str, Any]] = None  # Auto-created ticket info

# Enhanced Ticket Models
class TicketNote(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    author_id: str
    author_name: str
    author_role: str  # "admin" or "employee"
    content: str
    is_internal: bool = False  # Internal notes visible only to admins
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TicketHistory(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    action: str  # "created", "status_changed", "assigned", "note_added", "priority_changed"
    details: str
    performed_by: str
    performed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SupportTicket(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticket_number: Optional[str] = None  # Human-readable ticket number like TKT-0001
    title: str
    description: str
    category: str = "general"
    priority: str = "medium"
    status: str = "open"  # open, in_progress, pending, resolved, closed
    user_id: Optional[str] = None  # Employee who created the ticket
    user_email: Optional[str] = None
    user_name: Optional[str] = None
    assigned_to: Optional[str] = None  # Admin assigned to handle
    assigned_to_name: Optional[str] = None
    chat_session_id: Optional[str] = None
    resolution: Optional[str] = None  # Resolution details when closed
    notes: List[Dict[str, Any]] = []
    history: List[Dict[str, Any]] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TicketCreate(BaseModel):
    title: str
    description: str
    category: str = "general"
    priority: str = "medium"
    user_email: Optional[str] = None
    user_name: Optional[str] = None
    user_id: Optional[str] = None
    chat_session_id: Optional[str] = None

class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    resolution: Optional[str] = None

class TicketNoteCreate(BaseModel):
    content: str
    is_internal: bool = False

class TicketSettings(BaseModel):
    notification_mode: str = "local"  # "local" or "email"
    notification_email: Optional[str] = None
    auto_assign: bool = False
    default_assignee: Optional[str] = None

class WebsiteExtractRequest(BaseModel):
    url: str

class WebsiteExtractResponse(BaseModel):
    success: bool
    entries_created: int
    message: str

# Voice Models
class VoiceChatRequest(BaseModel):
    session_id: Optional[str] = None
    include_system_context: bool = True
    language: str = "en"
    voice: str = "nova"

class VoiceChatResponse(BaseModel):
    text_response: str
    audio_base64: str
    session_id: str
    message_id: str

class TTSRequest(BaseModel):
    text: str
    voice: str = "nova"
    speed: float = 1.0

# System Analysis Models
class ProcessInfo(BaseModel):
    pid: int
    name: str
    cpu_percent: float
    memory_percent: float
    memory_mb: float

class NetworkAdapterInfo(BaseModel):
    name: str
    is_up: bool
    speed_mbps: Optional[int] = None
    addresses: List[str] = []

class SystemInfo(BaseModel):
    device_name: str
    os_version: str
    cpu_usage_percent: float
    cpu_count: int
    ram_total_gb: float
    ram_used_gb: float
    ram_usage_percent: float
    disk_total_gb: float
    disk_used_gb: float
    disk_usage_percent: float
    network_connected: bool
    internet_available: bool
    vpn_connected: bool
    top_cpu_processes: List[ProcessInfo]
    top_memory_processes: List[ProcessInfo]
    network_adapters: List[NetworkAdapterInfo]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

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

# ==================== SYSTEM ANALYSIS HELPERS ====================

def get_system_info() -> SystemInfo:
    """Collect comprehensive system information"""
    try:
        # Basic system info
        device_name = platform.node()
        os_version = f"{platform.system()} {platform.release()} ({platform.version()})"
        
        # CPU info
        cpu_usage = psutil.cpu_percent(interval=0.5)
        cpu_count = psutil.cpu_count()
        
        # Memory info
        memory = psutil.virtual_memory()
        ram_total_gb = round(memory.total / (1024**3), 2)
        ram_used_gb = round(memory.used / (1024**3), 2)
        ram_usage_percent = memory.percent
        
        # Disk info
        disk = psutil.disk_usage('/')
        disk_total_gb = round(disk.total / (1024**3), 2)
        disk_used_gb = round(disk.used / (1024**3), 2)
        disk_usage_percent = disk.percent
        
        # Network info
        network_connected = False
        internet_available = False
        vpn_connected = False
        network_adapters = []
        
        try:
            net_if_addrs = psutil.net_if_addrs()
            net_if_stats = psutil.net_if_stats()
            
            for iface_name, addrs in net_if_addrs.items():
                if iface_name == 'lo':
                    continue
                    
                stats = net_if_stats.get(iface_name)
                is_up = stats.isup if stats else False
                speed = stats.speed if stats else None
                
                addresses = [addr.address for addr in addrs if addr.family == socket.AF_INET]
                
                if is_up and addresses:
                    network_connected = True
                    
                # Check for VPN interfaces
                vpn_indicators = ['tun', 'tap', 'vpn', 'wg', 'ppp', 'ipsec']
                if any(indicator in iface_name.lower() for indicator in vpn_indicators):
                    if is_up:
                        vpn_connected = True
                
                network_adapters.append(NetworkAdapterInfo(
                    name=iface_name,
                    is_up=is_up,
                    speed_mbps=speed if speed and speed > 0 else None,
                    addresses=addresses
                ))
            
            # Check internet connectivity
            try:
                socket.create_connection(("8.8.8.8", 53), timeout=3)
                internet_available = True
            except OSError:
                internet_available = False
                
        except Exception as e:
            logger.error(f"Network info error: {e}")
        
        # Get top processes by CPU
        top_cpu_processes = []
        top_memory_processes = []
        
        try:
            processes = []
            for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent', 'memory_info']):
                try:
                    pinfo = proc.info
                    if pinfo['name'] and pinfo['cpu_percent'] is not None:
                        memory_mb = pinfo['memory_info'].rss / (1024**2) if pinfo.get('memory_info') else 0
                        processes.append(ProcessInfo(
                            pid=pinfo['pid'],
                            name=pinfo['name'],
                            cpu_percent=pinfo['cpu_percent'] or 0,
                            memory_percent=pinfo['memory_percent'] or 0,
                            memory_mb=round(memory_mb, 2)
                        ))
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    continue
            
            # Sort and get top 5
            top_cpu_processes = sorted(processes, key=lambda x: x.cpu_percent, reverse=True)[:5]
            top_memory_processes = sorted(processes, key=lambda x: x.memory_percent, reverse=True)[:5]
            
        except Exception as e:
            logger.error(f"Process info error: {e}")
        
        return SystemInfo(
            device_name=device_name,
            os_version=os_version,
            cpu_usage_percent=cpu_usage,
            cpu_count=cpu_count,
            ram_total_gb=ram_total_gb,
            ram_used_gb=ram_used_gb,
            ram_usage_percent=ram_usage_percent,
            disk_total_gb=disk_total_gb,
            disk_used_gb=disk_used_gb,
            disk_usage_percent=disk_usage_percent,
            network_connected=network_connected,
            internet_available=internet_available,
            vpn_connected=vpn_connected,
            top_cpu_processes=top_cpu_processes,
            top_memory_processes=top_memory_processes,
            network_adapters=network_adapters
        )
    except Exception as e:
        logger.error(f"System info collection error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to collect system info: {str(e)}")

def format_system_context_for_ai(system_info: SystemInfo) -> str:
    """Format system information for AI context"""
    cpu_processes = ", ".join([f"{p.name} ({p.cpu_percent}%)" for p in system_info.top_cpu_processes[:3]])
    mem_processes = ", ".join([f"{p.name} ({p.memory_mb:.0f}MB)" for p in system_info.top_memory_processes[:3]])
    
    network_status = "connected" if system_info.network_connected else "disconnected"
    internet_status = "available" if system_info.internet_available else "not available"
    vpn_status = "connected" if system_info.vpn_connected else "not connected"
    
    context = f"""
CURRENT SYSTEM STATUS (Real-time data from user's computer):
- Device: {system_info.device_name}
- OS: {system_info.os_version}
- CPU Usage: {system_info.cpu_usage_percent}% ({"HIGH" if system_info.cpu_usage_percent > 80 else "MODERATE" if system_info.cpu_usage_percent > 50 else "Normal"})
- RAM Usage: {system_info.ram_used_gb}GB / {system_info.ram_total_gb}GB ({system_info.ram_usage_percent}%) ({"HIGH" if system_info.ram_usage_percent > 85 else "MODERATE" if system_info.ram_usage_percent > 70 else "Normal"})
- Disk Usage: {system_info.disk_used_gb}GB / {system_info.disk_total_gb}GB ({system_info.disk_usage_percent}%) ({"LOW SPACE" if system_info.disk_usage_percent > 90 else "Normal"})
- Network: {network_status}
- Internet: {internet_status}
- VPN: {vpn_status}
- Top CPU-consuming apps: {cpu_processes if cpu_processes else "None detected"}
- Top Memory-consuming apps: {mem_processes if mem_processes else "None detected"}

Use this system information to provide contextual and accurate troubleshooting advice. Reference specific metrics when relevant to the user's question."""
    
    return context

# Language mapping for voice
LANGUAGE_VOICES = {
    "en": "nova",      # English
    "hi": "nova",      # Hindi
    "es": "nova",      # Spanish
    "ar": "nova",      # Arabic
    "de": "nova",      # German
    "ta": "nova",      # Tamil
    "te": "nova",      # Telugu
    "bn": "nova",      # Bengali
    "mr": "nova",      # Marathi
    "gu": "nova",      # Gujarati
}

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
        
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.decompose()
        
        entries_created = 0
        
        faq_sections = soup.find_all(['section', 'div'], class_=re.compile(r'faq|help|support', re.I))
        for section in faq_sections:
            questions = section.find_all(['h2', 'h3', 'h4', 'dt', 'button'])
            for q in questions[:10]:
                q_text = q.get_text(strip=True)
                if len(q_text) > 10 and '?' in q_text or len(q_text) > 20:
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
        
        main_content = soup.find(['main', 'article']) or soup.find('body')
        if main_content:
            headings = main_content.find_all(['h1', 'h2', 'h3'])[:15]
            for heading in headings:
                h_text = heading.get_text(strip=True)
                if len(h_text) > 5:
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

# ==================== SYSTEM ANALYSIS ROUTES ====================

@system_router.get("/info", response_model=SystemInfo)
async def get_system_information():
    """Get comprehensive system information for AI-aware troubleshooting"""
    return get_system_info()

@system_router.get("/quick-check")
async def quick_system_check():
    """Quick system health check with key metrics"""
    try:
        cpu = psutil.cpu_percent(interval=0.3)
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage('/')
        
        # Check internet
        internet_ok = False
        try:
            socket.create_connection(("8.8.8.8", 53), timeout=2)
            internet_ok = True
        except OSError:
            pass
        
        return {
            "cpu_percent": cpu,
            "ram_percent": memory.percent,
            "disk_percent": disk.percent,
            "internet_available": internet_ok,
            "status": "healthy" if cpu < 90 and memory.percent < 95 else "warning"
        }
    except Exception as e:
        logger.error(f"Quick check error: {e}")
        return {"status": "error", "message": str(e)}

@system_router.get("/processes")
async def get_top_processes():
    """Get top resource-consuming processes"""
    try:
        processes = []
        for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent', 'memory_info']):
            try:
                pinfo = proc.info
                if pinfo['name'] and pinfo['cpu_percent'] is not None:
                    memory_mb = pinfo['memory_info'].rss / (1024**2) if pinfo.get('memory_info') else 0
                    processes.append({
                        "pid": pinfo['pid'],
                        "name": pinfo['name'],
                        "cpu_percent": pinfo['cpu_percent'] or 0,
                        "memory_percent": pinfo['memory_percent'] or 0,
                        "memory_mb": round(memory_mb, 2)
                    })
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        
        top_cpu = sorted(processes, key=lambda x: x['cpu_percent'], reverse=True)[:10]
        top_memory = sorted(processes, key=lambda x: x['memory_percent'], reverse=True)[:10]
        
        return {
            "top_cpu_processes": top_cpu,
            "top_memory_processes": top_memory
        }
    except Exception as e:
        logger.error(f"Process list error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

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
    
    # Get system context if requested
    system_context = ""
    if request.include_system_context:
        try:
            system_info = get_system_info()
            system_context = format_system_context_for_ai(system_info)
        except Exception as e:
            logger.error(f"Failed to get system context: {e}")
            system_context = "\n[System analysis temporarily unavailable]\n"
    
    # Get chat history for context
    history = await db.chat_messages.find(
        {"session_id": session_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(20)
    
    # Build system message with system context
    system_message = f"""You are {company.get('chatbot_name', 'ITGenie')}, a friendly and helpful IT Support assistant for {company.get('company_name', 'the company')}.

Your role is to help employees troubleshoot IT issues, answer technical questions, and guide them through common IT problems.

Be conversational, helpful, and clear. When system data is available, use it to provide specific, contextual advice.
If you can't solve a problem, suggest creating a support ticket.

IMPORTANT: When the user asks about performance issues, slow computer, network problems, or VPN - ALWAYS reference the system data provided to give accurate, specific responses.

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
{system_context}

Company Support Contact: {company.get('support_email', 'IT Support Team')}

If the issue requires human intervention, kindly suggest the user create a support ticket.

Respond in the same language the user writes in. If they write in Hindi, respond in Hindi. If Spanish, respond in Spanish."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_message
        )
        chat.with_model("openai", "gpt-5.2")
        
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

# ==================== VOICE ROUTES ====================

@voice_router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("en")
):
    """Transcribe audio to text using OpenAI Whisper"""
    try:
        audio_content = await audio.read()
        
        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        
        # Create a file-like object
        audio_file = io.BytesIO(audio_content)
        audio_file.name = audio.filename or "audio.webm"
        
        response = await stt.transcribe(
            file=audio_file,
            model="whisper-1",
            response_format="json",
            language=language if language != "auto" else None
        )
        
        return {
            "success": True,
            "text": response.text,
            "language": language
        }
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

@voice_router.post("/synthesize")
async def synthesize_speech(request: TTSRequest):
    """Convert text to speech using OpenAI TTS"""
    try:
        tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
        
        audio_base64 = await tts.generate_speech_base64(
            text=request.text,
            model="tts-1",
            voice=request.voice,
            speed=request.speed,
            response_format="mp3"
        )
        
        return {
            "success": True,
            "audio_base64": audio_base64,
            "format": "mp3"
        }
    except Exception as e:
        logger.error(f"TTS error: {e}")
        raise HTTPException(status_code=500, detail=f"Speech synthesis failed: {str(e)}")

@voice_router.post("/chat", response_model=VoiceChatResponse)
async def voice_chat(
    audio: UploadFile = File(...),
    session_id: Optional[str] = Form(None),
    include_system_context: bool = Form(True),
    language: str = Form("en"),
    voice: str = Form("nova")
):
    """Complete voice chat: transcribe → AI response → synthesize"""
    try:
        # Step 1: Transcribe audio
        audio_content = await audio.read()
        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        
        audio_file = io.BytesIO(audio_content)
        audio_file.name = audio.filename or "audio.webm"
        
        transcription = await stt.transcribe(
            file=audio_file,
            model="whisper-1",
            response_format="json",
            language=language if language != "auto" else None
        )
        
        user_text = transcription.text
        logger.info(f"Transcribed: {user_text}")
        
        # Step 2: Get AI response
        chat_request = ChatRequest(
            message=user_text,
            session_id=session_id,
            include_system_context=include_system_context,
            language=language
        )
        
        chat_response = await send_message(chat_request)
        
        # Step 3: Synthesize response
        tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
        
        # Truncate response for TTS if too long (max 4096 chars)
        tts_text = chat_response.response[:4000] if len(chat_response.response) > 4000 else chat_response.response
        
        audio_base64 = await tts.generate_speech_base64(
            text=tts_text,
            model="tts-1",
            voice=voice,
            speed=1.0,
            response_format="mp3"
        )
        
        return VoiceChatResponse(
            text_response=chat_response.response,
            audio_base64=audio_base64,
            session_id=chat_response.session_id,
            message_id=chat_response.message_id
        )
        
    except Exception as e:
        logger.error(f"Voice chat error: {e}")
        raise HTTPException(status_code=500, detail=f"Voice chat failed: {str(e)}")

# ==================== TICKET ROUTES ====================

async def generate_ticket_number():
    """Generate a human-readable ticket number"""
    count = await db.support_tickets.count_documents({})
    return f"TKT-{str(count + 1).zfill(4)}"

async def add_ticket_history(ticket_id: str, action: str, details: str, performed_by: str):
    """Add history entry to a ticket"""
    history_entry = {
        "id": str(uuid.uuid4()),
        "action": action,
        "details": details,
        "performed_by": performed_by,
        "performed_at": datetime.now(timezone.utc).isoformat()
    }
    await db.support_tickets.update_one(
        {"id": ticket_id},
        {"$push": {"history": history_entry}}
    )

@tickets_router.get("/", response_model=List[SupportTicket])
async def list_tickets(user_id: Optional[str] = None):
    """List all tickets, optionally filtered by user_id for clients"""
    query = {}
    if user_id:
        query["user_id"] = user_id
    
    tickets = await db.support_tickets.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for ticket in tickets:
        if isinstance(ticket.get('created_at'), str):
            ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
        if isinstance(ticket.get('updated_at'), str):
            ticket['updated_at'] = datetime.fromisoformat(ticket['updated_at'])
        # Ensure lists exist
        if 'notes' not in ticket:
            ticket['notes'] = []
        if 'history' not in ticket:
            ticket['history'] = []
    return tickets

@tickets_router.get("/my-tickets")
async def get_my_tickets(user_id: str):
    """Get tickets for a specific user (client endpoint)"""
    tickets = await db.support_tickets.find(
        {"user_id": user_id}, 
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    for ticket in tickets:
        if isinstance(ticket.get('created_at'), str):
            ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
        if isinstance(ticket.get('updated_at'), str):
            ticket['updated_at'] = datetime.fromisoformat(ticket['updated_at'])
        # Filter out internal notes for clients
        ticket['notes'] = [n for n in ticket.get('notes', []) if not n.get('is_internal', False)]
    
    return tickets

@tickets_router.post("/", response_model=SupportTicket)
async def create_ticket(ticket_data: TicketCreate):
    """Create a new support ticket"""
    ticket_number = await generate_ticket_number()
    
    # Get company settings for auto-assign
    company = await get_company_settings()
    assigned_to = None
    assigned_to_name = None
    if company.get('ticket_auto_assign') and company.get('ticket_default_assignee'):
        assigned_to = company['ticket_default_assignee']
        # Get assignee name
        admin = await db.users.find_one({"id": assigned_to}, {"_id": 0})
        if admin:
            assigned_to_name = admin.get('name')
    
    ticket = SupportTicket(
        ticket_number=ticket_number,
        title=ticket_data.title,
        description=ticket_data.description,
        category=ticket_data.category,
        priority=ticket_data.priority,
        user_id=ticket_data.user_id,
        user_email=ticket_data.user_email,
        user_name=ticket_data.user_name,
        chat_session_id=ticket_data.chat_session_id,
        assigned_to=assigned_to,
        assigned_to_name=assigned_to_name,
        notes=[],
        history=[{
            "id": str(uuid.uuid4()),
            "action": "created",
            "details": f"Ticket {ticket_number} created",
            "performed_by": ticket_data.user_name or ticket_data.user_email or "System",
            "performed_at": datetime.now(timezone.utc).isoformat()
        }]
    )
    
    doc = ticket.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.support_tickets.insert_one(doc)
    
    # Send email notification if configured
    try:
        await send_ticket_notification(doc, "created")
    except Exception as e:
        logger.error(f"Failed to send ticket notification: {str(e)}")
    
    return ticket

@tickets_router.get("/stats")
async def get_ticket_stats():
    """Get ticket statistics"""
    total = await db.support_tickets.count_documents({})
    open_count = await db.support_tickets.count_documents({"status": "open"})
    in_progress = await db.support_tickets.count_documents({"status": "in_progress"})
    pending = await db.support_tickets.count_documents({"status": "pending"})
    resolved = await db.support_tickets.count_documents({"status": "resolved"})
    closed = await db.support_tickets.count_documents({"status": "closed"})
    
    # Priority breakdown
    high_priority = await db.support_tickets.count_documents({"priority": {"$in": ["high", "urgent"]}})
    
    return {
        "total": total,
        "open": open_count,
        "in_progress": in_progress,
        "pending": pending,
        "resolved": resolved,
        "closed": closed,
        "high_priority": high_priority
    }

@tickets_router.get("/{ticket_id}", response_model=SupportTicket)
async def get_ticket(ticket_id: str):
    """Get a specific ticket by ID or ticket number"""
    # Try by ID first, then by ticket number
    ticket = await db.support_tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        ticket = await db.support_tickets.find_one({"ticket_number": ticket_id}, {"_id": 0})
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if isinstance(ticket.get('created_at'), str):
        ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
    if isinstance(ticket.get('updated_at'), str):
        ticket['updated_at'] = datetime.fromisoformat(ticket['updated_at'])
    if 'notes' not in ticket:
        ticket['notes'] = []
    if 'history' not in ticket:
        ticket['history'] = []
    return ticket

@tickets_router.put("/{ticket_id}", response_model=SupportTicket)
async def update_ticket(ticket_id: str, updates: TicketUpdate, current_user: dict = Depends(get_current_user)):
    """Update a ticket (admin only)"""
    # Get current ticket for history
    current_ticket = await db.support_tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not current_ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    # Track status changes
    if 'status' in update_data and update_data['status'] != current_ticket.get('status'):
        await add_ticket_history(
            ticket_id, 
            "status_changed",
            f"Status changed from '{current_ticket.get('status')}' to '{update_data['status']}'",
            current_user.get('name', current_user.get('email'))
        )
    
    # Track assignment changes
    if 'assigned_to' in update_data and update_data['assigned_to'] != current_ticket.get('assigned_to'):
        await add_ticket_history(
            ticket_id,
            "assigned",
            f"Ticket assigned to {update_data.get('assigned_to_name', 'Unknown')}",
            current_user.get('name', current_user.get('email'))
        )
    
    # Track priority changes
    if 'priority' in update_data and update_data['priority'] != current_ticket.get('priority'):
        await add_ticket_history(
            ticket_id,
            "priority_changed",
            f"Priority changed from '{current_ticket.get('priority')}' to '{update_data['priority']}'",
            current_user.get('name', current_user.get('email'))
        )
    
    result = await db.support_tickets.update_one({"id": ticket_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return await get_ticket(ticket_id)

@tickets_router.post("/{ticket_id}/notes")
async def add_ticket_note(ticket_id: str, note_data: TicketNoteCreate, author_id: str, author_name: str, author_role: str = "admin"):
    """Add a note to a ticket"""
    ticket = await db.support_tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    note = {
        "id": str(uuid.uuid4()),
        "author_id": author_id,
        "author_name": author_name,
        "author_role": author_role,
        "content": note_data.content,
        "is_internal": note_data.is_internal,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.support_tickets.update_one(
        {"id": ticket_id},
        {
            "$push": {"notes": note},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    await add_ticket_history(
        ticket_id,
        "note_added",
        f"{'Internal note' if note_data.is_internal else 'Note'} added by {author_name}",
        author_name
    )
    
    return {"message": "Note added", "note": note}

@tickets_router.delete("/{ticket_id}")
async def delete_ticket(ticket_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a ticket (admin only)"""
    result = await db.support_tickets.delete_one({"id": ticket_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"message": "Ticket deleted"}

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "ITGenie API is running", "version": "2.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# ==================== USER MANAGEMENT ROUTES ====================

@users_router.get("/", response_model=List[EmployeeResponse])
async def list_employees(current_user: dict = Depends(get_current_user)):
    """List all employees (admin only)"""
    employees = await db.employees.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for emp in employees:
        if isinstance(emp.get('created_at'), str):
            emp['created_at'] = datetime.fromisoformat(emp['created_at'])
    return employees

@users_router.post("/", response_model=EmployeeResponse)
async def create_employee(employee_data: EmployeeCreate, current_user: dict = Depends(get_current_user)):
    """Create a new employee (admin only)"""
    existing = await db.employees.find_one({"email": employee_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    employee_id = str(uuid.uuid4())
    employee_doc = {
        "id": employee_id,
        "email": employee_data.email,
        "name": employee_data.name,
        "password_hash": hash_password(employee_data.password),
        "department": employee_data.department,
        "employee_id": employee_data.employee_id,
        "role": "employee",
        "is_active": True,
        "is_admin": employee_data.is_admin,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.employees.insert_one(employee_doc)
    
    return EmployeeResponse(
        id=employee_id,
        email=employee_data.email,
        name=employee_data.name,
        department=employee_data.department,
        employee_id=employee_data.employee_id,
        role="employee",
        is_active=True,
        is_admin=employee_data.is_admin,
        created_at=datetime.fromisoformat(employee_doc["created_at"])
    )

@users_router.put("/{user_id}", response_model=EmployeeResponse)
async def update_employee(user_id: str, updates: EmployeeUpdate, current_user: dict = Depends(get_current_user)):
    """Update an employee (admin only)"""
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No updates provided")
    
    result = await db.employees.update_one({"id": user_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    employee = await db.employees.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if isinstance(employee.get('created_at'), str):
        employee['created_at'] = datetime.fromisoformat(employee['created_at'])
    return EmployeeResponse(**employee)

@users_router.delete("/{user_id}")
async def delete_employee(user_id: str, current_user: dict = Depends(get_current_user)):
    """Delete an employee (admin only)"""
    result = await db.employees.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Employee not found")
    return {"message": "Employee deleted"}

@users_router.post("/reset-password/{user_id}")
async def reset_employee_password(user_id: str, new_password: str = Form(...), current_user: dict = Depends(get_current_user)):
    """Reset an employee's password (admin only)"""
    result = await db.employees.update_one(
        {"id": user_id}, 
        {"$set": {"password_hash": hash_password(new_password)}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Employee not found")
    return {"message": "Password reset successfully"}

@users_router.post("/import-csv")
async def import_employees_csv(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Import employees from CSV file (admin only)
    CSV format: email,name,password,department,employee_id
    """
    import csv
    from io import StringIO
    
    content = await file.read()
    content_str = content.decode('utf-8')
    
    reader = csv.DictReader(StringIO(content_str))
    
    imported = 0
    skipped = 0
    errors = []
    
    for row in reader:
        try:
            email = row.get('email', '').strip()
            name = row.get('name', '').strip()
            password = row.get('password', 'changeme123').strip()
            department = row.get('department', '').strip() or None
            emp_id = row.get('employee_id', '').strip() or None
            
            if not email or not name:
                skipped += 1
                continue
            
            # Check if already exists
            existing = await db.employees.find_one({"email": email})
            if existing:
                skipped += 1
                continue
            
            employee_id = str(uuid.uuid4())
            employee_doc = {
                "id": employee_id,
                "email": email,
                "name": name,
                "password_hash": hash_password(password),
                "department": department,
                "employee_id": emp_id,
                "role": "employee",
                "is_active": True,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.employees.insert_one(employee_doc)
            imported += 1
            
        except Exception as e:
            errors.append(str(e))
            skipped += 1
    
    return {
        "message": "Import complete",
        "imported": imported,
        "skipped": skipped,
        "errors": errors[:5] if errors else []
    }

@users_router.get("/export-csv")
async def export_employees_csv(current_user: dict = Depends(get_current_user)):
    """Export employees to CSV file (admin only)"""
    import csv
    from io import StringIO
    
    employees = await db.employees.find({}, {"_id": 0, "password_hash": 0}).to_list(10000)
    
    output = StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow(['email', 'name', 'department', 'employee_id', 'is_active', 'created_at'])
    
    # Data rows
    for emp in employees:
        writer.writerow([
            emp.get('email', ''),
            emp.get('name', ''),
            emp.get('department', ''),
            emp.get('employee_id', ''),
            emp.get('is_active', True),
            emp.get('created_at', '')
        ])
    
    csv_content = output.getvalue()
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=employees.csv"}
    )

@users_router.get("/count")
async def get_employee_count(current_user: dict = Depends(get_current_user)):
    """Get total employee count"""
    total = await db.employees.count_documents({})
    active = await db.employees.count_documents({"is_active": True})
    return {"total": total, "active": active}

# ==================== CLIENT AUTH ROUTE ====================

@auth_router.post("/client-login", response_model=EmployeeLoginResponse)
async def client_login(credentials: UserLogin):
    """Login endpoint for client application (employees)"""
    employee = await db.employees.find_one({"email": credentials.email}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, employee.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not employee.get("is_active", True):
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    token = create_token(employee["id"], employee["email"])
    
    # Get company settings
    company_settings = await get_company_settings()
    
    user_response = EmployeeResponse(
        id=employee["id"],
        email=employee["email"],
        name=employee["name"],
        department=employee.get("department"),
        employee_id=employee.get("employee_id"),
        role="employee",
        is_active=employee.get("is_active", True),
        created_at=datetime.fromisoformat(employee["created_at"]) if isinstance(employee["created_at"], str) else employee["created_at"]
    )
    
    return EmployeeLoginResponse(
        access_token=token,
        user=user_response,
        company={
            "name": company_settings.get("company_name"),
            "logo": company_settings.get("company_logo"),
            "chatbot_name": company_settings.get("chatbot_name"),
            "chatbot_greeting": company_settings.get("chatbot_greeting"),
            "support_email": company_settings.get("support_email"),
            "support_phone": company_settings.get("support_phone"),
            "company_website": company_settings.get("company_website"),
            "primary_color": company_settings.get("primary_color")
        }
    )

# ==================== EMAIL SETTINGS ROUTES ====================

class SMTPConfig(BaseModel):
    smtp_host: str
    smtp_port: int = 587
    smtp_username: str
    smtp_password: str
    smtp_use_tls: bool = True

class TestEmailRequest(BaseModel):
    to_email: str

@email_router.get("/config")
async def get_email_config():
    """Get current email configuration (without sensitive data)"""
    settings = await get_company_settings()
    return {
        "notification_mode": settings.get("ticket_notification_mode", "local"),
        "notification_email": settings.get("ticket_notification_email"),
        "smtp_configured": bool(settings.get("smtp_host")),
        "smtp_host": settings.get("smtp_host"),
        "smtp_port": settings.get("smtp_port", 587),
        "smtp_username": settings.get("smtp_username"),
        "smtp_use_tls": settings.get("smtp_use_tls", True),
        "gmail_connected": settings.get("gmail_connected", False),
        "gmail_email": settings.get("gmail_email")
    }

@email_router.post("/smtp/configure")
async def configure_smtp(config: SMTPConfig):
    """Configure SMTP settings"""
    await db.company_settings.update_one(
        {},
        {
            "$set": {
                "smtp_host": config.smtp_host,
                "smtp_port": config.smtp_port,
                "smtp_username": config.smtp_username,
                "smtp_password": config.smtp_password,
                "smtp_use_tls": config.smtp_use_tls,
                "ticket_notification_mode": "smtp",
                "updated_at": datetime.now(timezone.utc)
            }
        },
        upsert=True
    )
    return {"message": "SMTP configured successfully", "mode": "smtp"}

@email_router.post("/smtp/test")
async def test_smtp_email(request: TestEmailRequest):
    """Send a test email via SMTP"""
    settings = await get_company_settings()
    
    if not settings.get("smtp_host"):
        raise HTTPException(status_code=400, detail="SMTP not configured")
    
    config = {
        "smtp_host": settings["smtp_host"],
        "smtp_port": settings.get("smtp_port", 587),
        "smtp_username": settings["smtp_username"],
        "smtp_password": settings["smtp_password"],
        "smtp_use_tls": settings.get("smtp_use_tls", True),
        "from_name": settings.get("company_name", "ITGenie")
    }
    
    html_content = f"""
    <html>
    <body style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #6366f1;">🧪 ITGenie Test Email</h2>
        <p>This is a test email from <strong>{settings.get('company_name', 'ITGenie')}</strong>.</p>
        <p>If you received this email, your SMTP configuration is working correctly!</p>
        <hr style="border: 1px solid #e2e8f0; margin: 20px 0;">
        <p style="color: #64748b; font-size: 12px;">Sent from ITGenie IT Support System</p>
    </body>
    </html>
    """
    
    plain_content = f"ITGenie Test Email\n\nThis is a test email from {settings.get('company_name', 'ITGenie')}.\nIf you received this email, your SMTP configuration is working correctly!"
    
    success = await email_service.send_via_smtp(
        to_email=request.to_email,
        subject="ITGenie Test Email ✅",
        html_content=html_content,
        plain_content=plain_content,
        config=config
    )
    
    if success:
        return {"message": "Test email sent successfully", "to": request.to_email}
    else:
        raise HTTPException(status_code=500, detail="Failed to send test email. Check SMTP configuration.")

@email_router.get("/gmail/auth-url")
async def get_gmail_auth_url(redirect_uri: str):
    """Get Gmail OAuth authorization URL"""
    client_id = os.environ.get("GOOGLE_CLIENT_ID")
    client_secret = os.environ.get("GOOGLE_CLIENT_SECRET")
    
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=400, 
            detail="Google OAuth credentials not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables."
        )
    
    state = str(uuid.uuid4())
    
    # Store state temporarily
    await db.oauth_states.insert_one({
        "state": state,
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)
    })
    
    auth_url = email_service.get_gmail_auth_url(client_id, client_secret, redirect_uri, state)
    
    return {"auth_url": auth_url, "state": state}

@email_router.get("/gmail/callback")
async def gmail_oauth_callback(code: str, state: str):
    """Handle Gmail OAuth callback"""
    from fastapi.responses import RedirectResponse
    
    # Verify state
    state_doc = await db.oauth_states.find_one_and_delete({"state": state})
    if not state_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired OAuth state")
    
    client_id = os.environ.get("GOOGLE_CLIENT_ID")
    client_secret = os.environ.get("GOOGLE_CLIENT_SECRET")
    redirect_uri = os.environ.get("GMAIL_REDIRECT_URI", f"{os.environ.get('REACT_APP_BACKEND_URL', '')}/api/email/gmail/callback")
    
    try:
        credentials = await email_service.exchange_gmail_code(code, client_id, client_secret, redirect_uri)
        
        # Store credentials in company settings
        await db.company_settings.update_one(
            {},
            {
                "$set": {
                    "gmail_connected": True,
                    "gmail_email": credentials.get("email"),
                    "gmail_credentials": {
                        "access_token": credentials["access_token"],
                        "refresh_token": credentials["refresh_token"],
                        "token_uri": credentials["token_uri"],
                        "client_id": credentials["client_id"],
                        "client_secret": credentials["client_secret"],
                        "expires_at": credentials["expires_at"],
                        "email": credentials["email"]
                    },
                    "ticket_notification_mode": "gmail_api",
                    "updated_at": datetime.now(timezone.utc)
                }
            },
            upsert=True
        )
        
        # Redirect back to admin settings
        frontend_url = os.environ.get("REACT_APP_BACKEND_URL", "").replace("/api", "")
        return RedirectResponse(url=f"{frontend_url}/admin/dashboard?gmail=connected")
        
    except Exception as e:
        logger.error(f"Gmail OAuth error: {str(e)}")
        frontend_url = os.environ.get("REACT_APP_BACKEND_URL", "").replace("/api", "")
        return RedirectResponse(url=f"{frontend_url}/admin/dashboard?gmail=error&message={str(e)}")

@email_router.post("/gmail/disconnect")
async def disconnect_gmail():
    """Disconnect Gmail API"""
    await db.company_settings.update_one(
        {},
        {
            "$set": {
                "gmail_connected": False,
                "gmail_email": None,
                "gmail_credentials": None,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )
    return {"message": "Gmail disconnected"}

@email_router.post("/gmail/test")
async def test_gmail_email(request: TestEmailRequest):
    """Send a test email via Gmail API"""
    settings = await get_company_settings()
    
    if not settings.get("gmail_connected") or not settings.get("gmail_credentials"):
        raise HTTPException(status_code=400, detail="Gmail API not connected")
    
    html_content = f"""
    <html>
    <body style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #6366f1;">🧪 ITGenie Test Email (Gmail API)</h2>
        <p>This is a test email from <strong>{settings.get('company_name', 'ITGenie')}</strong>.</p>
        <p>If you received this email, your Gmail API connection is working correctly!</p>
        <hr style="border: 1px solid #e2e8f0; margin: 20px 0;">
        <p style="color: #64748b; font-size: 12px;">Sent via Gmail API from ITGenie IT Support System</p>
    </body>
    </html>
    """
    
    success = await email_service.send_via_gmail_api(
        to_email=request.to_email,
        subject="ITGenie Test Email (Gmail API) ✅",
        html_content=html_content,
        credentials=settings["gmail_credentials"]
    )
    
    if success:
        return {"message": "Test email sent successfully via Gmail API", "to": request.to_email}
    else:
        raise HTTPException(status_code=500, detail="Failed to send test email. Try reconnecting Gmail.")

# Helper function to send ticket notification
async def send_ticket_notification(ticket: dict, action: str = "created"):
    """Send email notification for ticket events"""
    settings = await get_company_settings()
    notification_mode = settings.get("ticket_notification_mode", "local")
    
    if notification_mode == "local":
        logger.info(f"Ticket {action}: {ticket.get('ticket_number')} - Local notification mode, no email sent")
        return
    
    notification_email = settings.get("ticket_notification_email") or settings.get("support_email")
    if not notification_email:
        logger.warning("No notification email configured")
        return
    
    company_name = settings.get("company_name", "ITGenie")
    admin_url = os.environ.get("REACT_APP_BACKEND_URL", "").replace("/api", "")
    
    if action == "created":
        html_content, plain_content = create_ticket_notification_email(
            ticket_number=ticket.get("ticket_number", ""),
            title=ticket.get("title", ""),
            description=ticket.get("description", ""),
            priority=ticket.get("priority", "medium"),
            user_name=ticket.get("user_name", "Unknown"),
            user_email=ticket.get("user_email", ""),
            company_name=company_name,
            admin_dashboard_url=admin_url
        )
        subject = f"New Support Ticket {ticket.get('ticket_number')} - {ticket.get('title', '')[:50]}"
    else:
        html_content, plain_content = create_ticket_update_email(
            ticket_number=ticket.get("ticket_number", ""),
            title=ticket.get("title", ""),
            update_type=action,
            update_details=ticket.get("description", ""),
            new_status=ticket.get("status", "open"),
            company_name=company_name,
            client_view_url=admin_url
        )
        subject = f"Ticket Update {ticket.get('ticket_number')} - {action}"
    
    try:
        if notification_mode == "smtp":
            config = {
                "smtp_host": settings["smtp_host"],
                "smtp_port": settings.get("smtp_port", 587),
                "smtp_username": settings["smtp_username"],
                "smtp_password": settings["smtp_password"],
                "smtp_use_tls": settings.get("smtp_use_tls", True),
                "from_name": company_name
            }
            await email_service.send_via_smtp(
                to_email=notification_email,
                subject=subject,
                html_content=html_content,
                plain_content=plain_content,
                config=config
            )
        elif notification_mode == "gmail_api" and settings.get("gmail_credentials"):
            await email_service.send_via_gmail_api(
                to_email=notification_email,
                subject=subject,
                html_content=html_content,
                credentials=settings["gmail_credentials"]
            )
        
        logger.info(f"Ticket notification sent for {ticket.get('ticket_number')}")
    except Exception as e:
        logger.error(f"Failed to send ticket notification: {str(e)}")

# ==================== ANALYTICS ROUTES ====================

@analytics_router.get("/chat")
async def get_chat_analytics(time_range: str = "7d"):
    """Get chat analytics data"""
    # Calculate date range
    days = 7 if time_range == "7d" else 30 if time_range == "30d" else 90
    start_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    # Get total statistics
    total_chats = await db.chat_messages.count_documents({
        "role": "user",
        "timestamp": {"$gte": start_date.isoformat()}
    })
    
    total_messages = await db.chat_messages.count_documents({
        "timestamp": {"$gte": start_date.isoformat()}
    })
    
    # Get unique users (sessions)
    pipeline = [
        {"$match": {"timestamp": {"$gte": start_date.isoformat()}}},
        {"$group": {"_id": "$session_id"}},
        {"$count": "unique_users"}
    ]
    unique_result = await db.chat_messages.aggregate(pipeline).to_list(1)
    unique_users = unique_result[0]["unique_users"] if unique_result else 0
    
    # Get resolved tickets
    resolved = await db.support_tickets.count_documents({
        "status": {"$in": ["resolved", "closed"]},
        "created_at": {"$gte": start_date.isoformat()}
    })
    
    # Calculate chat volume by day
    chat_volume = []
    for i in range(days - 1, -1, -1):
        day = datetime.now(timezone.utc) - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        day_chats = await db.chat_messages.count_documents({
            "role": "user",
            "timestamp": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
        })
        
        day_messages = await db.chat_messages.count_documents({
            "timestamp": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
        })
        
        chat_volume.append({
            "date": day.strftime("%b %d"),
            "chats": day_chats,
            "messages": day_messages
        })
    
    # Category distribution from tickets
    category_pipeline = [
        {"$match": {"created_at": {"$gte": start_date.isoformat()}}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    category_result = await db.support_tickets.aggregate(category_pipeline).to_list(10)
    
    category_colors = {
        "network": "#6366f1",
        "software": "#8b5cf6",
        "hardware": "#a855f7",
        "email": "#d946ef",
        "vpn": "#ec4899",
        "general": "#f43f5e"
    }
    
    categories = [
        {
            "name": cat["_id"].title() if cat["_id"] else "General",
            "value": cat["count"],
            "color": category_colors.get(cat["_id"], "#6366f1")
        }
        for cat in category_result
    ]
    
    # Response times by hour (mock for now as we don't track response times)
    response_times = [
        {"hour": f"{h:02d}:00", "avgTime": 1.5 + (h % 4) * 0.3, "chats": 10 + h % 10}
        for h in range(24)
    ]
    
    return {
        "stats": {
            "total_chats": total_chats,
            "total_messages": total_messages,
            "unique_users": unique_users,
            "avg_response_time": 2.3,  # Placeholder
            "resolved_issues": resolved,
            "satisfaction_rate": 94.2,  # Placeholder
            "chat_growth": 12.5,  # Placeholder
            "user_growth": 8.3  # Placeholder
        },
        "chat_volume": chat_volume,
        "categories": categories if categories else [
            {"name": "General", "value": 100, "color": "#6366f1"}
        ],
        "response_times": response_times
    }

# Include all routers
api_router.include_router(auth_router)
api_router.include_router(chat_router)
api_router.include_router(company_router)
api_router.include_router(knowledge_router)
api_router.include_router(tickets_router)
api_router.include_router(voice_router)
api_router.include_router(system_router)
api_router.include_router(users_router)
api_router.include_router(email_router)
api_router.include_router(analytics_router)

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
