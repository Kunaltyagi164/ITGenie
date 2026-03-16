# ITGenie - AI IT Support Copilot PRD

## Original Problem Statement
Create a Windows desktop AI assistant application called ITGenie that acts as an AI-powered IT Support Copilot designed for companies to help employees troubleshoot IT issues, ask questions, and create support tickets.

## User Personas
1. **IT Administrators** - Configure and manage the AI assistant for their organization, manage tickets, users
2. **Employees/Clients** - Need quick IT support without waiting for human assistance, create and track tickets

## Core Requirements (Static)
- Modern chat interface with AI-powered responses
- Company customization panel (name, logo, colors, contacts)
- Automatic website knowledge extraction
- Internal knowledge base training
- Support ticket creation and management
- Voice assistant with multilingual support
- JWT-based authentication for admin
- Light/dark theme support
- System analysis for contextual troubleshooting
- IT contact information display

## What's Been Implemented

### Phase 1 - MVP (Base Features)
- [x] JWT Authentication (Admin & Client)
- [x] Company Settings CRUD
- [x] Knowledge Base CRUD + Website Extraction
- [x] Chat with OpenAI GPT-5.2
- [x] Support Tickets CRUD
- [x] Chat session history
- [x] Admin Dashboard
- [x] Theme Toggle

### Phase 2 - Voice & System Analysis
- [x] Voice Assistant with OpenAI Whisper STT / TTS
- [x] Multilingual support (8 languages)
- [x] Local System Analysis (CPU, RAM, Disk, Network, VPN, Processes)
- [x] AI-Aware Troubleshooting
- [x] System Status Bar

### Phase 3 - Enhanced UX
- [x] Setup/Configuration Page - Landing page for IT admins
- [x] Draggable Floating Voice Button - Position saved in localStorage
- [x] IT Contact Footer - Bottom-left panel with phone, email, website
- [x] Quick Action Buttons - 6 common IT issue shortcuts
- [x] Improved Microphone Permission Handling
- [x] Admin Settings Link from chat page
- [x] Company Branding throughout the app

### Phase 4 - Ticket Management System (March 16, 2026)
- [x] **Admin Ticket Management Page** (`TicketManagementPage.jsx`)
  - Stats cards: Open, In Progress, Pending, Resolved, High Priority, Total
  - Advanced filters: Status, Priority, Category, Sort options
  - Search by ticket number, title, description, user email/name
  - Ticket list with inline actions
- [x] **Ticket Detail Modal with Tabs**
  - Details tab: Status, Priority, Category, Assigned To dropdowns
  - Notes tab: Add public/internal notes, view conversation
  - History tab: Timeline of all ticket actions
- [x] **Client My Tickets Page** (`MyTicketsPage.jsx`)
  - View own tickets with stats (Total, Active, Resolved)
  - Filter and search functionality
  - Add replies to tickets
  - View ticket history and resolution
- [x] **Ticket Numbers** - Auto-generated (TKT-0001, TKT-0002, etc.)
- [x] **Ticket Notes System**
  - Public notes visible to both admin and client
  - Internal notes visible only to admins
  - Conversation thread in ticket detail
- [x] **Ticket History/Audit Trail**
  - Track status changes, priority changes, assignments
  - Timestamped action log
- [x] **Company Settings - Notifications Tab**
  - In-App Only: View tickets in admin dashboard
  - Email + In-App: Get email alerts for new tickets
  - Auto-Assign Tickets toggle
- [x] **Animated Robot Logo** (`AnimatedRobotLogo.jsx`)
  - Animated SVG with moving eyes, mouth, antenna
  - Glow effects and smooth animations
- [x] **Logo Options in Company Settings**
  - Default: Animated Robot logo
  - URL: Provide external logo URL
  - Upload: Upload logo image (base64)

### Backend Endpoints
- `/api/auth/*` - Authentication (admin & client login)
- `/api/chat/*` - Chat with optional system context
- `/api/company/*` - Company settings
- `/api/knowledge/*` - Knowledge base
- `/api/tickets/*` - Full ticket CRUD, notes, stats, my-tickets
- `/api/voice/*` - Voice transcription, synthesis, chat
- `/api/system/*` - System information and monitoring
- `/api/users/*` - Employee user management

### Frontend Pages
- `/` - Main chat interface with quick actions, My Tickets button
- `/setup` - Company configuration landing page
- `/admin/login` - Admin authentication
- `/admin/dashboard` - Company settings with Notifications tab
- `/admin/users` - User management
- `/admin/knowledge` - Knowledge base management
- `/admin/tickets` - Full ticket management

### Key Components
- `VoiceAssistant` - Full voice chat with TTS/STT
- `DraggableVoiceButton` - Draggable floating button
- `SystemStatusBar` - Expandable system metrics
- `ITContactFooter` - Contact info panel
- `AnimatedRobotLogo` - Animated SVG logo
- `TicketManagementPage` - Admin ticket management
- `MyTicketsPage` - Client ticket view

## Prioritized Backlog

### P0 - Critical (Complete)
- [x] All core features implemented
- [x] Ticket Management System complete

### P1 - High Priority (Next)
- [ ] Electron packaging for Windows EXE
- [ ] Background Windows service for system monitoring
- [ ] Email notifications for tickets (currently logged, integration pending)
- [ ] Linux client packaging

### P2 - Nice to Have
- [ ] Multi-language UI translations
- [ ] Chat analytics dashboard
- [ ] Scheduled knowledge base updates
- [ ] Remote desktop integration

## Tech Stack
- **Backend**: FastAPI, MongoDB (motor), Pydantic, psutil, bcrypt, JWT
- **Frontend**: React, Tailwind CSS, Shadcn/UI, Framer Motion
- **AI**: OpenAI GPT-5.2 via Emergent Integrations
- **Voice**: OpenAI Whisper STT, TTS

## Database Collections
- `users` - Admin users
- `employees` - Client/employee users
- `company_settings` - Company configuration
- `knowledge_base` - FAQ and documentation
- `chat_messages` - Chat history
- `support_tickets` - Tickets with notes and history

## Test Credentials
- **Admin**: admin@test.com / admin123
- **Test User ID**: test_user_123
