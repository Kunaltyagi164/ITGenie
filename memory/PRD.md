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
- Voice assistant with multilingual support
- JWT-based authentication for admin
- Light/dark theme support
- System analysis for contextual troubleshooting

## What's Been Implemented

### Phase 1 (March 16, 2026) - MVP
- ✅ JWT Authentication (register, login, me endpoints)
- ✅ Company Settings CRUD
- ✅ Knowledge Base CRUD + Website Extraction
- ✅ Chat with OpenAI GPT-5.2 integration
- ✅ Support Tickets CRUD
- ✅ Chat session history
- ✅ Main Chat Interface
- ✅ Admin Dashboard with Sidebar Navigation
- ✅ Theme Toggle (Light/Dark)

### Phase 2 (March 16, 2026) - Voice & System Analysis
- ✅ **Voice Assistant Module**
  - OpenAI Whisper STT (Speech-to-Text)
  - OpenAI TTS (Text-to-Speech) with multiple voices (nova, alloy, echo, etc.)
  - Multilingual support: English, Hindi, Spanish, Arabic, German, Tamil, Telugu, Bengali
  - Floating robot AI button (bottom-right)
  - Full voice conversation workflow: speak → transcribe → AI → synthesize → play
  - Voice/language selectors in overlay

- ✅ **Local System Analysis Engine**
  - CPU usage monitoring (real-time percentage)
  - RAM usage monitoring
  - Disk usage monitoring
  - Network status detection
  - Internet connectivity check
  - VPN connection status detection
  - Running processes tracking
  - Top CPU-consuming applications
  - Top Memory-consuming applications
  - Device name and OS version

- ✅ **AI-Aware Troubleshooting**
  - Chat includes `include_system_context` flag
  - AI receives real-time system data
  - Contextual responses based on actual system metrics
  - Automatic system analysis for performance-related queries

- ✅ **System Status Bar UI**
  - Compact status bar showing CPU, RAM, Disk, Network
  - Expandable details panel
  - Progress bars for resource usage
  - Top processes display

### Backend Endpoints
- `/api/auth/*` - Authentication
- `/api/chat/*` - Chat with optional system context
- `/api/company/*` - Company settings
- `/api/knowledge/*` - Knowledge base management
- `/api/tickets/*` - Support tickets
- `/api/voice/transcribe` - Audio to text (Whisper)
- `/api/voice/synthesize` - Text to speech
- `/api/voice/chat` - Complete voice chat flow
- `/api/system/info` - Full system information
- `/api/system/quick-check` - Quick system health
- `/api/system/processes` - Top processes

### Integrations
- ✅ OpenAI GPT-5.2 via emergentintegrations
- ✅ OpenAI Whisper for Speech-to-Text
- ✅ OpenAI TTS for Text-to-Speech
- ✅ Web scraping for knowledge extraction (BeautifulSoup)
- ✅ psutil for system monitoring

## Prioritized Backlog

### P0 - Critical (Complete)
- [x] Chat functionality with AI
- [x] Admin authentication
- [x] Company settings
- [x] Knowledge base
- [x] Ticket creation
- [x] Voice assistant with TTS/STT
- [x] System analysis integration

### P1 - High Priority
- [ ] Electron packaging for Windows EXE
- [ ] Background Windows service for system monitoring
- [ ] Email notifications for tickets

### P2 - Nice to Have
- [ ] Multi-language UI translations
- [ ] Chat analytics dashboard
- [ ] Scheduled knowledge base updates
- [ ] User feedback/ratings on AI responses
- [ ] Real-time voice conversations (WebRTC)

## Next Tasks
1. Package as Electron desktop app for Windows
2. Create Windows installer with background service
3. Implement email notifications for new tickets
4. Add more detailed IT troubleshooting workflows
