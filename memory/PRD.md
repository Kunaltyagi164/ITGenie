# ITGenie - AI IT Support Copilot PRD

## Original Problem Statement
Create a Windows desktop AI assistant application called ITGenie that acts as an AI-powered IT Support Copilot designed for companies to help employees troubleshoot IT issues, ask questions, and create support tickets.

## User Personas
1. **IT Administrators** - Configure and manage the AI assistant for their organization, manage tickets, users, view analytics
2. **Employees/Clients** - Need quick IT support without waiting for human assistance, create and track tickets

## Core Requirements
- Modern chat interface with AI-powered responses
- Company customization panel (name, logo, colors, contacts)
- Support ticket creation and management with full workflow
- Voice assistant with multilingual support
- JWT-based authentication for admin and clients
- Email notifications for tickets (SMTP and Gmail API)
- Desktop packaging for Windows/Linux

---

## What's Been Implemented

### Phase 1 - MVP (Base Features) ✅
- JWT Authentication (Admin & Client)
- Company Settings CRUD
- Knowledge Base CRUD + Website Extraction
- Chat with OpenAI GPT-5.2
- Support Tickets CRUD
- Chat session history
- Admin Dashboard
- Theme Toggle

### Phase 2 - Voice & System Analysis ✅
- Voice Assistant with OpenAI Whisper STT / TTS
- Multilingual support (8 languages)
- Local System Analysis (CPU, RAM, Disk, Network, VPN, Processes)
- AI-Aware Troubleshooting
- System Status Bar

### Phase 3 - Enhanced UX ✅
- Setup/Configuration Page
- Draggable Floating Voice Button
- IT Contact Footer
- Quick Action Buttons
- Animated Robot Logo

### Phase 4 - Ticket Management System (March 16, 2026) ✅
- Admin Ticket Management Page with filters, stats, notes
- Client My Tickets Page with conversation thread
- Ticket numbers (TKT-0001 format)
- Ticket history/audit trail
- Public and internal notes system

### Phase 5 - Email, Analytics, i18n, Electron (March 16, 2026) ✅

#### Email Notifications
- **SMTP Integration** - Configure Gmail SMTP or any custom SMTP server
  - Host, Port, Username, Password configuration
  - TLS support
  - Test email functionality
- **Gmail API Integration** - OAuth2 flow for Google account connection
  - One-click Gmail authorization
  - Token refresh handling
  - Connect/Disconnect functionality
- **Beautiful HTML email templates** for:
  - New ticket creation (to admin)
  - Ticket status updates (to client)

#### Chat Analytics Dashboard
- Real-time statistics:
  - Total Chats
  - Unique Users
  - Average Response Time
  - Issues Resolved
  - Growth percentages
- **Chat Volume Chart** - Area chart showing chats/messages over time
- **Issue Categories** - Pie chart of ticket categories
- **Response Time by Hour** - Bar chart of AI response latency
- **Popular Issues** table with trend indicators
- Time range filters (7 days, 30 days, 90 days)

#### Multi-Language UI (i18n)
- i18next integration with react-i18next
- Browser language detection
- Language selector component
- Translation files for:
  - English (en)
  - Spanish (es)
  - Hindi (hi)
- Covers: navigation, auth, chat, tickets, settings, system status

#### Electron Desktop Packaging
- Complete Electron configuration for:
  - **Windows** (.exe installer, portable)
  - **Linux** (AppImage, .deb package)
- electron-builder configuration
- Preload scripts for system access
- Tray icon integration
- Backend bundling support
- **Installation Guide** with step-by-step instructions

---

## Tech Stack

### Backend
- FastAPI with async support
- MongoDB (motor async driver)
- Pydantic v2 models
- bcrypt for password hashing
- JWT authentication
- psutil for system monitoring
- aiosmtplib for async SMTP
- Google Auth libraries for Gmail API

### Frontend
- React 18
- Tailwind CSS
- Shadcn/UI components
- Framer Motion animations
- Recharts for analytics
- i18next for internationalization
- react-router-dom v7

### Desktop
- Electron 28
- electron-builder

### AI Integration
- OpenAI GPT-5.2 via Emergent Integrations
- OpenAI Whisper STT/TTS

---

## Key API Endpoints

### Authentication
- `POST /api/auth/register` - Admin registration
- `POST /api/auth/login` - Admin login
- `POST /api/client/login` - Employee login

### Tickets
- `GET /api/tickets/` - List all tickets
- `GET /api/tickets/stats` - Ticket statistics
- `GET /api/tickets/my-tickets` - User's tickets
- `POST /api/tickets/` - Create ticket
- `PUT /api/tickets/{id}` - Update ticket
- `POST /api/tickets/{id}/notes` - Add note
- `DELETE /api/tickets/{id}` - Delete ticket

### Email
- `GET /api/email/config` - Get email config
- `POST /api/email/smtp/configure` - Configure SMTP
- `POST /api/email/smtp/test` - Test SMTP
- `GET /api/email/gmail/auth-url` - Get Gmail OAuth URL
- `GET /api/email/gmail/callback` - Gmail OAuth callback
- `POST /api/email/gmail/disconnect` - Disconnect Gmail
- `POST /api/email/gmail/test` - Test Gmail API

### Analytics
- `GET /api/analytics/chat` - Chat analytics data

---

## Database Collections
- `users` - Admin accounts
- `employees` - Client/employee accounts  
- `company_settings` - Company configuration including email settings
- `knowledge_base` - FAQ and documentation
- `chat_messages` - Chat history
- `support_tickets` - Tickets with notes and history
- `oauth_states` - OAuth state verification

---

## File Structure

```
/app/
├── backend/
│   ├── server.py         # FastAPI application
│   ├── email_service.py  # Email service module
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── i18n.js       # i18n configuration
│   │   ├── locales/      # Translation files
│   │   ├── components/
│   │   │   ├── AnimatedRobotLogo.jsx
│   │   │   ├── LanguageSelector.jsx
│   │   │   └── ui/       # Shadcn components
│   │   └── pages/
│   │       ├── ChatPage.jsx
│   │       ├── AdminDashboard.jsx
│   │       ├── TicketManagementPage.jsx
│   │       ├── MyTicketsPage.jsx
│   │       └── AnalyticsDashboard.jsx
│   └── package.json
├── electron/
│   ├── electron/
│   │   ├── main.js       # Electron main process
│   │   └── preload.js    # Preload scripts
│   ├── package.electron.json
│   └── INSTALLATION_GUIDE.md
└── memory/
    └── PRD.md
```

---

## Test Credentials
- **Admin**: admin@test.com / admin123
- **Test User ID**: test_user_123

---

## Prioritized Backlog

### P0 - Complete ✅
All core features implemented

### P1 - Next Steps
- [ ] Build and test Electron packages on Windows/Linux
- [ ] Add more language translations (Arabic, German, French, Chinese, Japanese)
- [ ] Implement real response time tracking

### P2 - Future
- [ ] Background Windows service for always-on system monitoring
- [ ] Remote desktop integration
- [ ] Scheduled knowledge base updates
- [ ] AI-powered ticket auto-categorization

---

## Deployment Notes

### For Web Deployment
- Frontend served via nginx
- Backend runs on port 8001
- MongoDB connection via MONGO_URL env var
- JWT secret via JWT_SECRET_KEY env var

### For Desktop Deployment
1. Copy `package.electron.json` to `frontend/package.json`
2. Run `npm install` in frontend
3. Run `npm run electron:build:win` or `npm run electron:build:linux`
4. Installers created in `frontend/dist/`

---

*Last Updated: March 16, 2026*
