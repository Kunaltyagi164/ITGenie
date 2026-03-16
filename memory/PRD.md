# ITGenie - AI IT Support Copilot PRD

## Original Problem Statement
Create a Windows desktop AI assistant application called ITGenie that acts as an AI-powered IT Support Copilot designed for companies to help employees troubleshoot IT issues, ask questions, and create support tickets.

## User Personas
1. **Employees** - Need quick IT support without waiting for human assistance
2. **IT Administrators** - Configure and manage the AI assistant for their organization

## Core Requirements (Static)
- Modern chat interface with AI-powered responses
- Company customization panel
- Automatic website knowledge extraction
- Internal knowledge base training
- Support ticket creation
- Voice assistant with multilingual support
- JWT-based authentication for admin
- Light/dark theme support
- System analysis for contextual troubleshooting
- IT contact information display

## What's Been Implemented

### Phase 1 - MVP (Base Features)
- ✅ JWT Authentication
- ✅ Company Settings CRUD
- ✅ Knowledge Base CRUD + Website Extraction
- ✅ Chat with OpenAI GPT-5.2
- ✅ Support Tickets CRUD
- ✅ Chat session history
- ✅ Admin Dashboard
- ✅ Theme Toggle

### Phase 2 - Voice & System Analysis
- ✅ Voice Assistant with OpenAI Whisper STT / TTS
- ✅ Multilingual support (8 languages)
- ✅ Local System Analysis (CPU, RAM, Disk, Network, VPN, Processes)
- ✅ AI-Aware Troubleshooting
- ✅ System Status Bar

### Phase 3 - Enhanced UX (March 16, 2026)
- ✅ **Setup/Configuration Page** - Landing page for IT admins to configure company before using
- ✅ **Draggable Floating Voice Button** - Robot AI icon that can be positioned anywhere on screen, position saved in localStorage
- ✅ **IT Contact Footer** - Bottom-left panel showing phone, email, website from company settings
- ✅ **Quick Action Buttons** - 6 common IT issue shortcuts (VPN, Slow Computer, Network, Password, Software, System Check)
- ✅ **Improved Microphone Permission Handling** - Clear error messages, permission request button, HTTPS warning
- ✅ **Admin Settings Link** - Easy access to admin dashboard from chat page
- ✅ **Company Branding** - Logo and name displayed throughout the app

### Backend Endpoints
- `/api/auth/*` - Authentication
- `/api/chat/*` - Chat with optional system context
- `/api/company/*` - Company settings
- `/api/knowledge/*` - Knowledge base
- `/api/tickets/*` - Support tickets
- `/api/voice/*` - Voice transcription, synthesis, chat
- `/api/system/*` - System information and monitoring

### Frontend Pages
- `/` - Main chat interface with quick actions
- `/setup` - Company configuration landing page
- `/admin/login` - Admin authentication
- `/admin/dashboard` - Company settings
- `/admin/knowledge` - Knowledge base management
- `/admin/tickets` - Ticket management

### Components
- VoiceAssistant - Full voice chat with TTS/STT
- DraggableVoiceButton - Draggable floating button
- SystemStatusBar - Expandable system metrics
- ITContactFooter - Contact info panel

## Prioritized Backlog

### P0 - Critical (Complete)
- [x] All core features implemented

### P1 - High Priority
- [ ] Electron packaging for Windows EXE
- [ ] Background Windows service for system monitoring
- [ ] Email notifications for tickets
- [ ] Real-time WebRTC voice conversations

### P2 - Nice to Have
- [ ] Multi-language UI translations
- [ ] Chat analytics dashboard
- [ ] Scheduled knowledge base updates
- [ ] Remote desktop integration

## Next Tasks
1. Package as Electron desktop app for Windows
2. Create Windows installer with background service
3. Implement email notifications for new tickets
