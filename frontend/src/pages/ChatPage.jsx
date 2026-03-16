import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, MicOff, Ticket, Moon, Sun, Menu, Sparkles, MessageSquare, Bot, Activity, Cpu, HardDrive, Wifi, WifiOff, Globe } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '../components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { useTheme } from '../App';
import { toast } from 'sonner';
import VoiceAssistant from '../components/VoiceAssistant';
import SystemStatusBar from '../components/SystemStatusBar';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ChatPage() {
  const { theme, toggleTheme } = useTheme();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('itgenie_session') || null);
  const [companySettings, setCompanySettings] = useState(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketForm, setTicketForm] = useState({ title: '', description: '', category: 'general', priority: 'medium', user_email: '' });
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [systemStatus, setSystemStatus] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Language options
  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'ta', name: 'தமிழ்', flag: '🇮🇳' },
    { code: 'te', name: 'తెలుగు', flag: '🇮🇳' },
    { code: 'bn', name: 'বাংলা', flag: '🇮🇳' },
  ];

  useEffect(() => {
    fetchCompanySettings();
    if (sessionId) {
      fetchChatHistory();
    }
    // Fetch system status on load
    fetchSystemStatus();
    
    // Poll system status every 30 seconds
    const interval = setInterval(fetchSystemStatus, 30000);
    return () => clearInterval(interval);
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchCompanySettings = async () => {
    try {
      const response = await fetch(`${API_URL}/api/company/settings`);
      if (response.ok) {
        const data = await response.json();
        setCompanySettings(data);
        document.title = `${data.chatbot_name || 'ITGenie'} - IT Support`;
      }
    } catch (error) {
      console.error('Failed to fetch company settings:', error);
    }
  };

  const fetchChatHistory = async () => {
    try {
      const response = await fetch(`${API_URL}/api/chat/history/${sessionId}`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (error) {
      console.error('Failed to fetch chat history:', error);
    }
  };

  const fetchSystemStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/api/system/quick-check`);
      if (response.ok) {
        const data = await response.json();
        setSystemStatus(data);
      }
    } catch (error) {
      console.error('Failed to fetch system status:', error);
    }
  };

  const sendMessage = async (messageText = inputValue, includeSystemContext = false) => {
    if (!messageText.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Check if message is about system issues
    const systemKeywords = ['slow', 'performance', 'cpu', 'memory', 'ram', 'network', 'internet', 'vpn', 'disk', 'storage', 'hang', 'freeze', 'lag', 'धीमा', 'lento', 'langsam'];
    const shouldIncludeSystem = includeSystemContext || systemKeywords.some(kw => messageText.toLowerCase().includes(kw));

    if (shouldIncludeSystem) {
      setIsAnalyzing(true);
    }

    try {
      const response = await fetch(`${API_URL}/api/chat/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: messageText.trim(), 
          session_id: sessionId,
          include_system_context: shouldIncludeSystem,
          language: selectedLanguage
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (!sessionId) {
          setSessionId(data.session_id);
          localStorage.setItem('itgenie_session', data.session_id);
        }

        const assistantMessage = {
          id: data.message_id,
          role: 'assistant',
          content: data.response,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
      setIsAnalyzing(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startNewChat = () => {
    const newSessionId = crypto.randomUUID();
    setSessionId(newSessionId);
    localStorage.setItem('itgenie_session', newSessionId);
    setMessages([]);
    setSidebarOpen(false);
  };

  const createTicket = async () => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...ticketForm, chat_session_id: sessionId })
      });

      if (response.ok) {
        toast.success('Support ticket created successfully!');
        setShowTicketModal(false);
        setTicketForm({ title: '', description: '', category: 'general', priority: 'medium', user_email: '' });
      } else {
        throw new Error('Failed to create ticket');
      }
    } catch (error) {
      console.error('Error creating ticket:', error);
      toast.error('Failed to create ticket. Please try again.');
    }
  };

  const handleVoiceMessage = (text) => {
    sendMessage(text, true);
  };

  const chatbotName = companySettings?.chatbot_name || 'ITGenie';
  const greeting = companySettings?.chatbot_greeting || "Hello! I'm your IT Support assistant. How can I help you today?";
  const companyName = companySettings?.company_name || 'IT Support';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col" data-testid="chat-page">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-slate-200/50 dark:border-slate-800/50" data-testid="chat-header">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" data-testid="menu-toggle">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 p-0">
                <ChatSidebar 
                  onNewChat={startNewChat} 
                  sessionId={sessionId}
                  onSelectSession={(id) => {
                    setSessionId(id);
                    localStorage.setItem('itgenie_session', id);
                    setSidebarOpen(false);
                  }}
                />
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2">
              {companySettings?.company_logo ? (
                <img src={companySettings.company_logo} alt="Logo" className="w-8 h-8 rounded-lg object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
              )}
              <div>
                <h1 className="font-display font-semibold text-slate-900 dark:text-white text-lg leading-tight" data-testid="chatbot-name">
                  {chatbotName}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">{companyName}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Selector */}
            <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
              <SelectTrigger className="w-[100px] h-9 text-xs" data-testid="language-selector">
                <SelectValue>
                  {languages.find(l => l.code === selectedLanguage)?.flag} {languages.find(l => l.code === selectedLanguage)?.code.toUpperCase()}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {languages.map(lang => (
                  <SelectItem key={lang.code} value={lang.code}>
                    {lang.flag} {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* System Status Indicator */}
            {systemStatus && (
              <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                {systemStatus.internet_available ? (
                  <Wifi className="w-3 h-3 text-green-500" />
                ) : (
                  <WifiOff className="w-3 h-3 text-red-500" />
                )}
                <span className={`text-xs ${systemStatus.cpu_percent > 80 ? 'text-orange-500' : 'text-slate-500'}`}>
                  {Math.round(systemStatus.cpu_percent)}%
                </span>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-slate-600 dark:text-slate-400"
              data-testid="theme-toggle"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTicketModal(true)}
              className="hidden sm:flex items-center gap-2 border-slate-200 dark:border-slate-700"
              data-testid="create-ticket-btn"
            >
              <Ticket className="w-4 h-4" />
              <span>Create Ticket</span>
            </Button>
          </div>
        </div>
      </header>

      {/* System Status Bar */}
      <SystemStatusBar systemStatus={systemStatus} />

      {/* Main Content */}
      <div className="flex-1 flex max-w-6xl mx-auto w-full">
        {/* Sidebar - Desktop */}
        <aside className="hidden lg:block w-72 border-r border-slate-200/50 dark:border-slate-800/50 bg-white/50 dark:bg-slate-900/50">
          <ChatSidebar 
            onNewChat={startNewChat} 
            sessionId={sessionId}
            onSelectSession={(id) => {
              setSessionId(id);
              localStorage.setItem('itgenie_session', id);
            }}
          />
        </aside>

        {/* Chat Area */}
        <main className="flex-1 flex flex-col min-h-0">
          <ScrollArea className="flex-1 p-4 md:p-6">
            <div className="max-w-3xl mx-auto space-y-4 pb-4">
              {messages.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-12"
                >
                  <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg glow-primary">
                    <Sparkles className="w-10 h-10 text-white" />
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white mb-3" data-testid="welcome-title">
                    Welcome to {chatbotName}
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-8">
                    {greeting}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    {['VPN not connecting', 'My computer is slow', 'Outlook issues', 'Check my system'].map((suggestion) => (
                      <Button
                        key={suggestion}
                        variant="outline"
                        size="sm"
                        onClick={() => sendMessage(suggestion, suggestion.includes('system') || suggestion.includes('slow'))}
                        className="rounded-full border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950"
                        data-testid={`suggestion-${suggestion.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {suggestion}
                      </Button>
                    ))}
                  </div>
                </motion.div>
              )}

              <AnimatePresence mode="popLayout">
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2, delay: index * 0.05 }}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    data-testid={`message-${message.role}`}
                  >
                    <div
                      className={`max-w-[85%] md:max-w-[75%] ${
                        message.role === 'user'
                          ? 'bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-3'
                          : 'bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm'
                      }`}
                    >
                      <p className="whitespace-pre-wrap text-sm md:text-base leading-relaxed">{message.content}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Loading indicator with system analysis */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-3">
                      {isAnalyzing ? (
                        <>
                          <Activity className="w-4 h-4 text-indigo-500 animate-pulse" />
                          <span className="text-sm text-slate-500">Analyzing your system...</span>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="p-4 md:p-6 border-t border-slate-200/50 dark:border-slate-800/50 bg-white/50 dark:bg-slate-900/50">
            <div className="max-w-3xl mx-auto">
              <div className="relative flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-full p-2 shadow-inner">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your IT question..."
                  className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-slate-900 dark:text-white placeholder:text-slate-500"
                  disabled={isLoading}
                  data-testid="chat-input"
                />
                <Button
                  onClick={() => sendMessage()}
                  disabled={!inputValue.trim() || isLoading}
                  className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm btn-scale h-10 w-10 p-0"
                  data-testid="send-btn"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-center text-slate-400 mt-3">
                {chatbotName} can analyze your system for contextual troubleshooting
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* Floating Voice Assistant Button */}
      <motion.button
        onClick={() => setIsVoiceActive(true)}
        className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg flex items-center justify-center z-40 hover:scale-110 transition-transform"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        data-testid="floating-voice-btn"
      >
        <Bot className="w-7 h-7" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse" />
      </motion.button>

      {/* Ticket Modal */}
      <Dialog open={showTicketModal} onOpenChange={setShowTicketModal}>
        <DialogContent className="sm:max-w-md" data-testid="ticket-modal">
          <DialogHeader>
            <DialogTitle className="font-display">Create Support Ticket</DialogTitle>
            <DialogDescription>
              Fill in the details below to create a new IT support ticket.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="ticket-title">Title</Label>
              <Input
                id="ticket-title"
                placeholder="Brief description of the issue"
                value={ticketForm.title}
                onChange={(e) => setTicketForm(prev => ({ ...prev, title: e.target.value }))}
                data-testid="ticket-title-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ticket-email">Your Email</Label>
              <Input
                id="ticket-email"
                type="email"
                placeholder="your.email@company.com"
                value={ticketForm.user_email}
                onChange={(e) => setTicketForm(prev => ({ ...prev, user_email: e.target.value }))}
                data-testid="ticket-email-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ticket-description">Description</Label>
              <Textarea
                id="ticket-description"
                placeholder="Detailed description of your issue..."
                value={ticketForm.description}
                onChange={(e) => setTicketForm(prev => ({ ...prev, description: e.target.value }))}
                rows={4}
                data-testid="ticket-description-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={ticketForm.category}
                  onValueChange={(value) => setTicketForm(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger data-testid="ticket-category-select">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="network">Network</SelectItem>
                    <SelectItem value="hardware">Hardware</SelectItem>
                    <SelectItem value="software">Software</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="vpn">VPN</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select
                  value={ticketForm.priority}
                  onValueChange={(value) => setTicketForm(prev => ({ ...prev, priority: value }))}
                >
                  <SelectTrigger data-testid="ticket-priority-select">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTicketModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={createTicket}
              disabled={!ticketForm.title || !ticketForm.description}
              className="bg-indigo-600 hover:bg-indigo-700"
              data-testid="submit-ticket-btn"
            >
              Create Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Voice Assistant Overlay */}
      <VoiceAssistant 
        isActive={isVoiceActive} 
        onClose={() => setIsVoiceActive(false)}
        onMessage={handleVoiceMessage}
        chatbotName={chatbotName}
        sessionId={sessionId}
        language={selectedLanguage}
      />
    </div>
  );
}

// Chat Sidebar Component
function ChatSidebar({ onNewChat, sessionId, onSelectSession }) {
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/chat/sessions`);
      if (response.ok) {
        const data = await response.json();
        setSessions(data);
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
    }
  };

  return (
    <div className="h-full flex flex-col" data-testid="chat-sidebar">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800">
        <Button 
          onClick={onNewChat}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
          data-testid="new-chat-btn"
        >
          <MessageSquare className="w-4 h-4 mr-2" />
          New Chat
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {sessions.map((session) => (
            <button
              key={session.session_id}
              onClick={() => onSelectSession(session.session_id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                session.session_id === sessionId
                  ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-900 dark:text-indigo-100'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              data-testid={`session-${session.session_id}`}
            >
              <p className="truncate font-medium">{session.preview}</p>
              <p className="text-xs text-slate-500 mt-0.5">{session.message_count} messages</p>
            </button>
          ))}
          {sessions.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-4">No chat history yet</p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
