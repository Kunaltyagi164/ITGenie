# ITGenie - AI IT Support Copilot PRD

## Original Problem Statement
Create a Windows desktop AI assistant application called ITGenie that acts as an AI-powered IT Support Copilot designed for companies to help employees troubleshoot IT issues, ask questions, and create support tickets.

## User Personas
1. **Employees** - Need quick IT support without waiting for human assistance
2. **IT Administrators** - Configure and manage the AI assistant for their organization

## Core Requirements (Static)
- Modern chat interface with AI-powered responses
- Company customization panel (logo, name, website, support contacts, chatbot name)
- Automatic website knowledge extraction
- Internal knowledge base training
- Support ticket creation
- Voice assistant toggle
- JWT-based authentication for admin
- Light/dark theme support

## What's Been Implemented (March 16, 2026)

### Backend (FastAPI + MongoDB)
- ✅ JWT Authentication (register, login, me endpoints)
- ✅ Company Settings CRUD
- ✅ Knowledge Base CRUD + Website Extraction
- ✅ Chat with OpenAI GPT-5.2 integration
- ✅ Support Tickets CRUD
- ✅ Chat session history

### Frontend (React + Tailwind + Shadcn)
- ✅ Main Chat Interface with AI responses
- ✅ Voice Overlay with Web Speech API
- ✅ Admin Login/Register with JWT
- ✅ Admin Dashboard with Sidebar Navigation
- ✅ Company Settings Page (General, Chatbot, Appearance tabs)
- ✅ Knowledge Base Management (Add entries, Extract from website)
- ✅ Support Tickets Management (List, Status updates, Stats)
- ✅ Theme Toggle (Light/Dark)
- ✅ Chat History Sidebar

### Integrations
- ✅ OpenAI GPT-5.2 via emergentintegrations
- ✅ Web scraping for knowledge extraction (BeautifulSoup)
- ✅ Browser Speech Recognition API for voice

## Prioritized Backlog

### P0 - Critical (MVP Complete)
- [x] Chat functionality with AI
- [x] Admin authentication
- [x] Company settings
- [x] Knowledge base
- [x] Ticket creation

### P1 - High Priority
- [ ] Electron packaging for Windows EXE
- [ ] OpenAI TTS/STT for full voice conversations
- [ ] Email notifications for tickets

### P2 - Nice to Have
- [ ] Multi-language support
- [ ] Chat analytics dashboard
- [ ] Scheduled knowledge base updates
- [ ] User feedback/ratings on AI responses

## Next Tasks
1. Package as Electron desktop app for Windows
2. Add OpenAI Realtime Voice API for voice input/output
3. Implement email notifications for new tickets
4. Add more detailed IT troubleshooting workflows
