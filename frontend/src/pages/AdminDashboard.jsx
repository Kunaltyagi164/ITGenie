import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Settings, Database, Ticket, LogOut, Menu, X, Sparkles, 
  Building2, Globe, Mail, Phone, MessageSquare, Palette,
  Plus, Trash2, ExternalLink, Search, RefreshCw, FileText,
  CheckCircle, Clock, AlertCircle, XCircle, Users, Upload, Link as LinkIcon, Bell, BarChart3,
  Download, Monitor
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Switch } from '../components/ui/switch';
import { useAuth } from '../App';
import { toast } from 'sonner';
import UserManagement from './UserManagement';
import TicketManagementPage from './TicketManagementPage';
import AnalyticsDashboard from './AnalyticsDashboard';
import AnimatedRobotLogo from '../components/AnimatedRobotLogo';
import LanguageSelector from '../components/LanguageSelector';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AdminDashboard() {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navItems = [
    { path: '/admin/dashboard', icon: Settings, label: 'Company Settings' },
    { path: '/admin/users', icon: Users, label: 'User Management' },
    { path: '/admin/knowledge', icon: Database, label: 'Knowledge Base' },
    { path: '/admin/tickets', icon: Ticket, label: 'Support Tickets' },
    { path: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
  ];

  const [showDownloadModal, setShowDownloadModal] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex" data-testid="admin-dashboard">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 dark:bg-slate-950 border-r border-slate-800 transform transition-transform duration-300 lg:transform-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        data-testid="admin-sidebar"
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-slate-800">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-display font-semibold text-white text-lg">ITGenie</h1>
                <p className="text-xs text-slate-400">Admin Panel</p>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Download Clients Button */}
          <div className="p-4 border-t border-slate-800">
            <Button
              variant="outline"
              className="w-full justify-start text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white mb-3"
              onClick={() => setShowDownloadModal(true)}
              data-testid="download-clients-btn"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Clients
            </Button>
          </div>

          {/* User section */}
          <div className="p-4 border-t border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
                <span className="text-white font-medium">{user?.name?.charAt(0) || 'A'}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'Admin'}</p>
                <p className="text-xs text-slate-400 truncate">{user?.email || ''}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800"
              onClick={handleLogout}
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
              data-testid="mobile-menu-btn"
            >
              <Menu className="w-6 h-6" />
            </Button>
            <span className="font-display font-semibold text-slate-900 dark:text-white">Admin Panel</span>
            <LanguageSelector />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 lg:p-8">
          <Routes>
            <Route path="/dashboard" element={<CompanySettingsPage token={token} />} />
            <Route path="/users" element={<UserManagement token={token} />} />
            <Route path="/knowledge" element={<KnowledgeBasePage token={token} />} />
            <Route path="/tickets" element={<TicketManagementPage token={token} />} />
            <Route path="/analytics" element={<AnalyticsDashboard token={token} />} />
            <Route path="*" element={<CompanySettingsPage token={token} />} />
          </Routes>
        </main>
      </div>

      {/* Download Clients Modal */}
      <Dialog open={showDownloadModal} onOpenChange={setShowDownloadModal}>
        <DialogContent className="sm:max-w-lg" data-testid="download-clients-modal">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="w-5 h-5 text-indigo-500" />
              Download ITGenie Clients
            </DialogTitle>
            <DialogDescription>
              Download the ITGenie desktop application for your employees
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Windows */}
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                  <Monitor className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white">Windows</h4>
                  <p className="text-sm text-slate-500">Windows 10/11 (64-bit)</p>
                </div>
              </div>
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => {
                  toast.info('Windows installer will be available after Electron build');
                }}
                data-testid="download-windows-btn"
              >
                <Download className="w-4 h-4" />
                .exe
              </Button>
            </div>

            {/* Linux */}
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-orange-100 dark:bg-orange-900/50 flex items-center justify-center">
                  <svg className="w-6 h-6 text-orange-600" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 00-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.132 1.884 1.071.771-.06 1.592-.536 2.257-1.306.631-.765 1.683-1.084 2.378-1.503.348-.199.629-.469.649-.853.023-.4-.2-.811-.714-1.376v-.097l-.003-.003c-.17-.2-.25-.535-.338-.926-.085-.401-.182-.786-.492-1.046h-.003c-.059-.054-.123-.067-.188-.135a.357.357 0 00-.19-.064c.431-1.278.264-2.55-.173-3.694-.533-1.41-1.465-2.638-2.175-3.483-.796-1.005-1.576-1.957-1.56-3.368.026-2.152.236-6.133-3.544-6.139zm.529 3.405h.013c.213 0 .396.062.584.198.19.135.33.332.438.533.105.259.158.459.166.724 0-.02.006-.04.006-.06v.105a.086.086 0 01-.004-.021l-.004-.024a1.807 1.807 0 01-.15.706.953.953 0 01-.213.335.71.71 0 00-.088-.042c-.104-.045-.198-.064-.284-.133a1.312 1.312 0 00-.22-.066c.05-.06.146-.133.183-.198.053-.128.082-.264.088-.402v-.02a1.21 1.21 0 00-.061-.4c-.045-.134-.101-.2-.183-.333-.084-.066-.167-.132-.267-.132h-.016c-.093 0-.176.03-.262.132a.8.8 0 00-.205.334 1.18 1.18 0 00-.09.4v.019c.002.089.008.179.02.267-.193-.067-.438-.135-.607-.202-.192-.067-.399-.2-.523-.267a.801.801 0 00-.183-.133h-.006c.073-.063.141-.135.198-.198.143-.133.26-.333.349-.465a1.807 1.807 0 00.217-.593.932.932 0 00.007-.282v-.023c0-.268.05-.534.146-.769.105-.265.255-.467.455-.602.221-.133.461-.198.707-.198zm.624 3.402h-.009a.321.321 0 00-.092.013c.034-.044.068-.09.099-.135h.002a.304.304 0 000 .122zm-.553.132c-.046-.003-.09-.012-.132-.022a.255.255 0 00.055.048.163.163 0 00.077-.026zm.254 1.203c.03.015.056.038.076.065a.167.167 0 01.052.107c-.014-.062-.044-.115-.058-.116-.015-.001-.016.007-.001.023a.24.24 0 01.03.086c-.01-.025-.017-.064-.002-.064.03 0 .048.073.052.112a.26.26 0 01-.003.07.18.18 0 01-.076.098.162.162 0 01-.123.006.19.19 0 01-.083-.062c-.019-.028-.031-.058-.038-.09a.235.235 0 01-.01-.088c-.017.011-.034.023-.05.035a.115.115 0 01-.087.023.094.094 0 01-.074-.054.14.14 0 01.006-.114.229.229 0 01.062-.065l.066-.048.066-.048zm3.614.89h.006c.08 0 .16.024.232.064a.437.437 0 01.224.341c0 .022-.007.046-.01.068a.362.362 0 01-.058.116.44.44 0 01-.102.107.44.44 0 01-.27.09h-.006a.442.442 0 01-.315-.132.437.437 0 01-.132-.313.435.435 0 01.132-.313.442.442 0 01.3-.128zm-7.75.212h.006c.08 0 .16.023.232.063a.437.437 0 01.224.342.352.352 0 01-.011.068.363.363 0 01-.057.115.44.44 0 01-.103.108.44.44 0 01-.27.09h-.005a.442.442 0 01-.316-.133.437.437 0 01-.132-.313.435.435 0 01.132-.312.442.442 0 01.3-.128zm7.692.548a.124.124 0 01.028.002.186.186 0 01.098.06.235.235 0 01.062.116c.015.054.015.11 0 .164a.238.238 0 01-.064.119.193.193 0 01-.097.058.132.132 0 01-.11-.025.174.174 0 01-.07-.082.272.272 0 01-.035-.124c0-.04.006-.078.018-.116a.246.246 0 01.065-.119.159.159 0 01.105-.053zm-7.614.063a.159.159 0 01.064.01.193.193 0 01.067.042.234.234 0 01.073.118.275.275 0 01.002.17.234.234 0 01-.07.12.197.197 0 01-.113.047.132.132 0 01-.108-.034.177.177 0 01-.068-.091.277.277 0 01-.023-.12.277.277 0 01.023-.121.235.235 0 01.073-.117.16.16 0 01.08-.024z"/>
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white">Linux</h4>
                  <p className="text-sm text-slate-500">Ubuntu/Debian (AppImage)</p>
                </div>
              </div>
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => {
                  toast.info('Linux installer will be available after Electron build');
                }}
                data-testid="download-linux-btn"
              >
                <Download className="w-4 h-4" />
                AppImage
              </Button>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Build Instructions</p>
                  <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                    Run <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">npm run electron:build:win</code> or <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">npm run electron:build:linux</code> in the frontend directory to generate installers.
                  </p>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDownloadModal(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Company Settings Page
function CompanySettingsPage({ token }) {
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [logoMode, setLogoMode] = useState('default'); // 'default', 'url', 'upload'
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    if (settings?.company_logo) {
      setLogoMode('url');
    }
  }, [settings?.company_logo]);

  const fetchSettings = async () => {
    try {
      const response = await fetch(`${API_URL}/api/company/settings`);
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/company/settings`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        toast.success('Settings saved successfully!');
      } else {
        throw new Error('Failed to save');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings(prev => ({ ...prev, company_logo: reader.result }));
        setLogoMode('upload');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoModeChange = (mode) => {
    setLogoMode(mode);
    if (mode === 'default') {
      setSettings(prev => ({ ...prev, company_logo: null }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-indigo-500/20" />
          <span className="text-slate-500">Loading settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto" data-testid="company-settings-page">
      <div className="mb-8">
        <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
          Company Settings
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Customize ITGenie for your organization
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="bg-slate-100 dark:bg-slate-800">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="chatbot">Chatbot</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-500" />
                Company Information
              </CardTitle>
              <CardDescription>
                Basic information about your company
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company_name">Company Name</Label>
                  <Input
                    id="company_name"
                    value={settings?.company_name || ''}
                    onChange={(e) => setSettings(prev => ({ ...prev, company_name: e.target.value }))}
                    placeholder="Acme Corporation"
                    data-testid="company-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company_website">Website URL</Label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      id="company_website"
                      value={settings?.company_website || ''}
                      onChange={(e) => setSettings(prev => ({ ...prev, company_website: e.target.value }))}
                      placeholder="https://example.com"
                      className="pl-10"
                      data-testid="company-website-input"
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="support_email">Support Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      id="support_email"
                      type="email"
                      value={settings?.support_email || ''}
                      onChange={(e) => setSettings(prev => ({ ...prev, support_email: e.target.value }))}
                      placeholder="it-support@company.com"
                      className="pl-10"
                      data-testid="support-email-input"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="support_phone">Support Phone</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      id="support_phone"
                      value={settings?.support_phone || ''}
                      onChange={(e) => setSettings(prev => ({ ...prev, support_phone: e.target.value }))}
                      placeholder="+1 (555) 123-4567"
                      className="pl-10"
                      data-testid="support-phone-input"
                    />
                  </div>
                </div>
              </div>

              {/* Logo Section */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <Label className="text-base font-semibold">Company Logo</Label>
                
                {/* Logo Preview */}
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-600">
                    {logoMode === 'default' || !settings?.company_logo ? (
                      <AnimatedRobotLogo size={60} />
                    ) : (
                      <img 
                        src={settings.company_logo} 
                        alt="Company Logo" 
                        className="w-full h-full object-cover"
                        onError={() => {
                          toast.error('Failed to load logo image');
                          handleLogoModeChange('default');
                        }}
                      />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-slate-500 mb-3">
                      Choose how to set your company logo
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant={logoMode === 'default' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleLogoModeChange('default')}
                        className="gap-2"
                        data-testid="logo-default-btn"
                      >
                        <Sparkles className="w-4 h-4" />
                        Animated Robot
                      </Button>
                      <Button
                        type="button"
                        variant={logoMode === 'url' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setLogoMode('url')}
                        className="gap-2"
                        data-testid="logo-url-btn"
                      >
                        <LinkIcon className="w-4 h-4" />
                        URL
                      </Button>
                      <Button
                        type="button"
                        variant={logoMode === 'upload' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="gap-2"
                        data-testid="logo-upload-btn"
                      >
                        <Upload className="w-4 h-4" />
                        Upload
                      </Button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* URL Input */}
                {logoMode === 'url' && (
                  <div className="space-y-2">
                    <Label htmlFor="company_logo">Logo URL</Label>
                    <Input
                      id="company_logo"
                      value={settings?.company_logo || ''}
                      onChange={(e) => setSettings(prev => ({ ...prev, company_logo: e.target.value }))}
                      placeholder="https://example.com/logo.png"
                      data-testid="company-logo-input"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chatbot">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-indigo-500" />
                Chatbot Configuration
              </CardTitle>
              <CardDescription>
                Customize how your IT assistant interacts with users
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="chatbot_name">Chatbot Name</Label>
                <Input
                  id="chatbot_name"
                  value={settings?.chatbot_name || ''}
                  onChange={(e) => setSettings(prev => ({ ...prev, chatbot_name: e.target.value }))}
                  placeholder="ITGenie"
                  data-testid="chatbot-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="chatbot_greeting">Greeting Message</Label>
                <Textarea
                  id="chatbot_greeting"
                  value={settings?.chatbot_greeting || ''}
                  onChange={(e) => setSettings(prev => ({ ...prev, chatbot_greeting: e.target.value }))}
                  placeholder="Hello! I'm your IT Support assistant. How can I help you today?"
                  rows={3}
                  data-testid="chatbot-greeting-input"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-indigo-500" />
                Appearance
              </CardTitle>
              <CardDescription>
                Customize the visual appearance of your assistant
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="primary_color">Primary Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id="primary_color"
                    value={settings?.primary_color || '#6366f1'}
                    onChange={(e) => setSettings(prev => ({ ...prev, primary_color: e.target.value }))}
                    className="w-12 h-12 rounded-lg cursor-pointer border-0"
                    data-testid="primary-color-input"
                  />
                  <Input
                    value={settings?.primary_color || '#6366f1'}
                    onChange={(e) => setSettings(prev => ({ ...prev, primary_color: e.target.value }))}
                    className="w-32 font-mono"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-indigo-500" />
                Ticket Notifications
              </CardTitle>
              <CardDescription>
                Configure how you receive notifications for new support tickets
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label className="text-base">Notification Method</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card 
                    className={`cursor-pointer transition-all ${
                      settings?.ticket_notification_mode === 'local' 
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' 
                        : 'hover:border-slate-400'
                    }`}
                    onClick={() => setSettings(prev => ({ ...prev, ticket_notification_mode: 'local' }))}
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                          <Bell className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-slate-900 dark:text-white">In-App Only</h4>
                          <p className="text-sm text-slate-500">Dashboard view only</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card 
                    className={`cursor-pointer transition-all ${
                      settings?.ticket_notification_mode === 'smtp' 
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' 
                        : 'hover:border-slate-400'
                    }`}
                    onClick={() => setSettings(prev => ({ ...prev, ticket_notification_mode: 'smtp' }))}
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                          <Mail className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-slate-900 dark:text-white">SMTP Email</h4>
                          <p className="text-sm text-slate-500">Gmail SMTP or custom</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card 
                    className={`cursor-pointer transition-all ${
                      settings?.ticket_notification_mode === 'gmail_api' 
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' 
                        : 'hover:border-slate-400'
                    }`}
                    onClick={() => setSettings(prev => ({ ...prev, ticket_notification_mode: 'gmail_api' }))}
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/50 flex items-center justify-center">
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                            <path d="M22 6C22 4.9 21.1 4 20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6ZM20 6L12 11L4 6H20ZM20 18H4V8L12 13L20 8V18Z" fill="#EA4335"/>
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-medium text-slate-900 dark:text-white">Gmail API</h4>
                          <p className="text-sm text-slate-500">Connect your Google account</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* SMTP Configuration */}
              {settings?.ticket_notification_mode === 'smtp' && (
                <div className="space-y-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <h4 className="font-medium text-slate-900 dark:text-white">SMTP Configuration</h4>
                  <p className="text-sm text-slate-500 mb-4">
                    For Gmail, use: smtp.gmail.com, port 587, and create an{' '}
                    <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
                      App Password
                    </a>
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="smtp_host">SMTP Host</Label>
                      <Input
                        id="smtp_host"
                        value={settings?.smtp_host || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, smtp_host: e.target.value }))}
                        placeholder="smtp.gmail.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="smtp_port">Port</Label>
                      <Input
                        id="smtp_port"
                        type="number"
                        value={settings?.smtp_port || 587}
                        onChange={(e) => setSettings(prev => ({ ...prev, smtp_port: parseInt(e.target.value) }))}
                        placeholder="587"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="smtp_username">Email / Username</Label>
                      <Input
                        id="smtp_username"
                        type="email"
                        value={settings?.smtp_username || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, smtp_username: e.target.value }))}
                        placeholder="your-email@gmail.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="smtp_password">Password / App Password</Label>
                      <Input
                        id="smtp_password"
                        type="password"
                        value={settings?.smtp_password || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, smtp_password: e.target.value }))}
                        placeholder="••••••••••••••••"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ticket_notification_email">Send Notifications To</Label>
                    <Input
                      id="ticket_notification_email"
                      type="email"
                      value={settings?.ticket_notification_email || ''}
                      onChange={(e) => setSettings(prev => ({ ...prev, ticket_notification_email: e.target.value }))}
                      placeholder="it-team@company.com"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={settings?.smtp_use_tls !== false}
                      onCheckedChange={(checked) => setSettings(prev => ({ ...prev, smtp_use_tls: checked }))}
                    />
                    <Label>Use TLS (recommended)</Label>
                  </div>
                </div>
              )}

              {/* Gmail API Configuration */}
              {settings?.ticket_notification_mode === 'gmail_api' && (
                <div className="space-y-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <h4 className="font-medium text-slate-900 dark:text-white">Gmail API Connection</h4>
                  {settings?.gmail_connected ? (
                    <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="font-medium text-green-800 dark:text-green-200">Connected</p>
                          <p className="text-sm text-green-600">{settings?.gmail_email}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            await fetch(`${API_URL}/api/email/gmail/disconnect`, { method: 'POST' });
                            setSettings(prev => ({ ...prev, gmail_connected: false, gmail_email: null }));
                            toast.success('Gmail disconnected');
                          } catch (error) {
                            toast.error('Failed to disconnect Gmail');
                          }
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        Disconnect
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm text-slate-500">
                        Connect your Google account to send emails via Gmail API. This requires setting up OAuth credentials in Google Cloud Console.
                      </p>
                      <Button
                        onClick={async () => {
                          try {
                            const redirectUri = `${API_URL}/api/email/gmail/callback`;
                            const response = await fetch(`${API_URL}/api/email/gmail/auth-url?redirect_uri=${encodeURIComponent(redirectUri)}`);
                            const data = await response.json();
                            if (data.auth_url) {
                              window.location.href = data.auth_url;
                            } else {
                              toast.error(data.detail || 'Failed to get auth URL');
                            }
                          } catch (error) {
                            toast.error('Google OAuth credentials not configured on server');
                          }
                        }}
                        className="gap-2"
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                        </svg>
                        Connect Gmail Account
                      </Button>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="ticket_notification_email_gmail">Send Notifications To</Label>
                    <Input
                      id="ticket_notification_email_gmail"
                      type="email"
                      value={settings?.ticket_notification_email || ''}
                      onChange={(e) => setSettings(prev => ({ ...prev, ticket_notification_email: e.target.value }))}
                      placeholder="it-team@company.com"
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Auto-Assign Tickets</Label>
                    <p className="text-sm text-slate-500">Automatically assign new tickets to a default admin</p>
                  </div>
                  <Switch
                    checked={settings?.ticket_auto_assign || false}
                    onCheckedChange={(checked) => setSettings(prev => ({ ...prev, ticket_auto_assign: checked }))}
                    data-testid="auto-assign-switch"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="mt-6 flex justify-end">
        <Button
          onClick={saveSettings}
          disabled={isSaving}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-8"
          data-testid="save-settings-btn"
        >
          {isSaving ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            'Save Settings'
          )}
        </Button>
      </div>
    </div>
  );
}

// Knowledge Base Page
function KnowledgeBasePage({ token }) {
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showExtractModal, setShowExtractModal] = useState(false);
  const [newEntry, setNewEntry] = useState({ title: '', content: '', category: 'general' });
  const [extractUrl, setExtractUrl] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchEntries();
  }, []);

  const fetchEntries = async () => {
    try {
      const response = await fetch(`${API_URL}/api/knowledge/`);
      if (response.ok) {
        const data = await response.json();
        setEntries(data);
      }
    } catch (error) {
      console.error('Failed to fetch entries:', error);
      toast.error('Failed to load knowledge base');
    } finally {
      setIsLoading(false);
    }
  };

  const addEntry = async () => {
    try {
      const response = await fetch(`${API_URL}/api/knowledge/`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newEntry)
      });

      if (response.ok) {
        toast.success('Entry added successfully!');
        setShowAddModal(false);
        setNewEntry({ title: '', content: '', category: 'general' });
        fetchEntries();
      } else {
        throw new Error('Failed to add entry');
      }
    } catch (error) {
      console.error('Add error:', error);
      toast.error('Failed to add entry');
    }
  };

  const deleteEntry = async (entryId) => {
    try {
      const response = await fetch(`${API_URL}/api/knowledge/${entryId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        toast.success('Entry deleted');
        fetchEntries();
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete entry');
    }
  };

  const extractFromWebsite = async () => {
    setIsExtracting(true);
    try {
      const response = await fetch(`${API_URL}/api/knowledge/extract`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ url: extractUrl })
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Extracted ${data.entries_created} entries from website!`);
        setShowExtractModal(false);
        setExtractUrl('');
        fetchEntries();
      } else {
        throw new Error(data.detail || 'Extraction failed');
      }
    } catch (error) {
      console.error('Extract error:', error);
      toast.error(error.message || 'Failed to extract from website');
    } finally {
      setIsExtracting(false);
    }
  };

  const filteredEntries = entries.filter(entry => 
    entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto" data-testid="knowledge-base-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Knowledge Base
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Manage the information your AI assistant uses
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowExtractModal(true)}
            className="gap-2"
            data-testid="extract-website-btn"
          >
            <Globe className="w-4 h-4" />
            Extract from Website
          </Button>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
            data-testid="add-entry-btn"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Search knowledge base..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="knowledge-search-input"
        />
      </div>

      {/* Entries Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-indigo-500/20" />
            <span className="text-slate-500">Loading knowledge base...</span>
          </div>
        </div>
      ) : filteredEntries.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Database className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <h3 className="font-medium text-slate-900 dark:text-white mb-2">No entries found</h3>
            <p className="text-slate-500 mb-4">
              {searchQuery ? 'Try adjusting your search query' : 'Add your first knowledge entry to get started'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredEntries.map((entry) => (
            <Card key={entry.id} className="card-interactive" data-testid={`knowledge-entry-${entry.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base line-clamp-2">{entry.title}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteEntry(entry.id)}
                    className="text-slate-400 hover:text-red-500 shrink-0"
                    data-testid={`delete-entry-${entry.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">{entry.category}</Badge>
                  {entry.source === 'website' && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <Globe className="w-3 h-3" />
                      Web
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-3">
                  {entry.content}
                </p>
                {entry.source_url && (
                  <a 
                    href={entry.source_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 mt-2"
                  >
                    View source <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Entry Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent data-testid="add-entry-modal">
          <DialogHeader>
            <DialogTitle>Add Knowledge Entry</DialogTitle>
            <DialogDescription>
              Add information that your AI assistant can use to help users
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="entry-title">Title</Label>
              <Input
                id="entry-title"
                value={newEntry.title}
                onChange={(e) => setNewEntry(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., How to reset your password"
                data-testid="entry-title-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-category">Category</Label>
              <Select
                value={newEntry.category}
                onValueChange={(value) => setNewEntry(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger data-testid="entry-category-select">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="faq">FAQ</SelectItem>
                  <SelectItem value="troubleshooting">Troubleshooting</SelectItem>
                  <SelectItem value="documentation">Documentation</SelectItem>
                  <SelectItem value="policy">Policy</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-content">Content</Label>
              <Textarea
                id="entry-content"
                value={newEntry.content}
                onChange={(e) => setNewEntry(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Detailed information about this topic..."
                rows={5}
                data-testid="entry-content-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button 
              onClick={addEntry}
              disabled={!newEntry.title || !newEntry.content}
              className="bg-indigo-600 hover:bg-indigo-700"
              data-testid="submit-entry-btn"
            >
              Add Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Extract from Website Modal */}
      <Dialog open={showExtractModal} onOpenChange={setShowExtractModal}>
        <DialogContent data-testid="extract-modal">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-indigo-500" />
              Extract from Website
            </DialogTitle>
            <DialogDescription>
              Automatically extract FAQs and documentation from your company website
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="extract-url">Website URL</Label>
              <Input
                id="extract-url"
                value={extractUrl}
                onChange={(e) => setExtractUrl(e.target.value)}
                placeholder="https://yourcompany.com/help"
                data-testid="extract-url-input"
              />
            </div>
            <p className="text-sm text-slate-500">
              The AI will scan the page and extract relevant information for the knowledge base.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExtractModal(false)}>Cancel</Button>
            <Button 
              onClick={extractFromWebsite}
              disabled={!extractUrl || isExtracting}
              className="bg-indigo-600 hover:bg-indigo-700"
              data-testid="submit-extract-btn"
            >
              {isExtracting ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Extracting...
                </span>
              ) : (
                'Extract Knowledge'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
