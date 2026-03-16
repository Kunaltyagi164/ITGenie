import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Building2, Globe, Mail, Phone, Sparkles, MessageSquare, 
  Palette, ArrowRight, Check, Download, Shield, Users, 
  Cpu, Bot, Headphones, Settings, ChevronRight, Monitor, Terminal
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function SetupPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [existingSettings, setExistingSettings] = useState(null);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  
  const [formData, setFormData] = useState({
    company_name: '',
    company_logo: '',
    company_website: '',
    support_email: '',
    support_phone: '',
    chatbot_name: 'ITGenie',
    chatbot_greeting: "Hello! I'm your IT Support assistant. How can I help you today?",
    primary_color: '#6366f1'
  });

  useEffect(() => {
    checkExistingSetup();
  }, []);

  const checkExistingSetup = async () => {
    try {
      const response = await fetch(`${API_URL}/api/company/settings`);
      if (response.ok) {
        const data = await response.json();
        // Check if it's been configured (not default)
        if (data.company_name !== 'My Company') {
          setExistingSettings(data);
          setFormData(data);
        }
      }
    } catch (error) {
      console.error('Failed to check existing setup:', error);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const saveSettings = async () => {
    setIsLoading(true);
    try {
      // First register a default admin if not exists
      try {
        await fetch(`${API_URL}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.support_email || 'admin@company.com',
            password: 'itgenie2026',
            name: 'IT Admin'
          })
        });
      } catch (e) {
        // Admin might already exist
      }

      // Login to get token
      const loginResponse = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.support_email || 'admin@company.com',
          password: 'itgenie2026'
        })
      });

      let token = '';
      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        token = loginData.access_token;
      }

      // Save settings
      const response = await fetch(`${API_URL}/api/company/settings`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Configuration saved successfully!');
        setStep(3);
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save configuration');
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    { icon: Bot, title: 'AI-Powered Support', desc: 'GPT-5.2 powered intelligent IT assistance' },
    { icon: Headphones, title: 'Voice Assistant', desc: 'Multilingual voice support in 8+ languages' },
    { icon: Cpu, title: 'System Analysis', desc: 'Real-time diagnostics and troubleshooting' },
    { icon: Shield, title: 'Secure & Private', desc: 'Local-only data collection, enterprise-grade security' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/30 dark:from-slate-950 dark:via-indigo-950/30 dark:to-purple-950/30">
      {/* Header */}
      <header className="border-b border-slate-200/50 dark:border-slate-800/50 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl text-slate-900 dark:text-white">ITGenie</h1>
              <p className="text-xs text-slate-500">AI IT Support Platform</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {existingSettings && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setShowDownloadModal(true)}
                  className="gap-2"
                  data-testid="download-clients-btn"
                >
                  <Download className="w-4 h-4" />
                  Download Clients
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate('/')}
                  className="gap-2"
                >
                  Go to App <ChevronRight className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Step 1: Welcome */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            {/* Hero */}
            <div className="mb-12">
              <motion.div
                className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl"
                animate={{ 
                  boxShadow: ['0 25px 50px -12px rgba(99, 102, 241, 0.3)', '0 25px 50px -12px rgba(99, 102, 241, 0.5)', '0 25px 50px -12px rgba(99, 102, 241, 0.3)']
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Sparkles className="w-12 h-12 text-white" />
              </motion.div>
              
              <h1 className="font-display text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">
                Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">ITGenie</span>
              </h1>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mb-8">
                The AI-powered IT Support Copilot that helps your employees resolve technical issues instantly with voice assistance and intelligent system analysis.
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg transition-shadow border-slate-200 dark:border-slate-700">
                    <CardContent className="pt-6">
                      <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center mb-4 mx-auto">
                        <feature.icon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-2">{feature.title}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{feature.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* CTA */}
            <Button
              onClick={() => setStep(2)}
              size="lg"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-6 text-lg rounded-xl shadow-lg hover:shadow-xl transition-all"
              data-testid="start-setup-btn"
            >
              Configure for Your Company
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>

            {existingSettings && (
              <p className="mt-4 text-sm text-slate-500">
                Already configured? <button onClick={() => navigate('/')} className="text-indigo-600 hover:underline">Go to app →</button>
              </p>
            )}
          </motion.div>
        )}

        {/* Step 2: Configuration Form */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto"
          >
            <div className="text-center mb-8">
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2">
                Configure ITGenie
              </h2>
              <p className="text-slate-600 dark:text-slate-400">
                Set up the AI assistant for your organization
              </p>
            </div>

            <Card className="shadow-xl border-slate-200 dark:border-slate-700">
              <CardContent className="p-8 space-y-8">
                {/* Company Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 className="w-5 h-5 text-indigo-500" />
                    <h3 className="font-semibold text-slate-900 dark:text-white">Company Information</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="company_name">Company Name *</Label>
                      <Input
                        id="company_name"
                        value={formData.company_name}
                        onChange={(e) => handleInputChange('company_name', e.target.value)}
                        placeholder="Acme Corporation"
                        data-testid="setup-company-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="company_website">Company Website</Label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="company_website"
                          value={formData.company_website}
                          onChange={(e) => handleInputChange('company_website', e.target.value)}
                          placeholder="https://example.com"
                          className="pl-10"
                          data-testid="setup-website"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="company_logo">Logo URL</Label>
                    <Input
                      id="company_logo"
                      value={formData.company_logo}
                      onChange={(e) => handleInputChange('company_logo', e.target.value)}
                      placeholder="https://example.com/logo.png"
                      data-testid="setup-logo"
                    />
                  </div>
                </div>

                {/* IT Support Contact */}
                <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-4">
                    <Headphones className="w-5 h-5 text-indigo-500" />
                    <h3 className="font-semibold text-slate-900 dark:text-white">IT Support Contact</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="support_email">Support Email *</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="support_email"
                          type="email"
                          value={formData.support_email}
                          onChange={(e) => handleInputChange('support_email', e.target.value)}
                          placeholder="it-support@company.com"
                          className="pl-10"
                          data-testid="setup-email"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="support_phone">Support Phone</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="support_phone"
                          value={formData.support_phone}
                          onChange={(e) => handleInputChange('support_phone', e.target.value)}
                          placeholder="+1 (555) 123-4567"
                          className="pl-10"
                          data-testid="setup-phone"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chatbot Configuration */}
                <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare className="w-5 h-5 text-indigo-500" />
                    <h3 className="font-semibold text-slate-900 dark:text-white">AI Assistant Settings</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="chatbot_name">Assistant Name</Label>
                      <Input
                        id="chatbot_name"
                        value={formData.chatbot_name}
                        onChange={(e) => handleInputChange('chatbot_name', e.target.value)}
                        placeholder="ITGenie"
                        data-testid="setup-chatbot-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="primary_color">Brand Color</Label>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          id="primary_color"
                          value={formData.primary_color}
                          onChange={(e) => handleInputChange('primary_color', e.target.value)}
                          className="w-12 h-10 rounded-lg cursor-pointer border-0"
                          data-testid="setup-color"
                        />
                        <Input
                          value={formData.primary_color}
                          onChange={(e) => handleInputChange('primary_color', e.target.value)}
                          className="w-32 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="chatbot_greeting">Welcome Message</Label>
                    <Textarea
                      id="chatbot_greeting"
                      value={formData.chatbot_greeting}
                      onChange={(e) => handleInputChange('chatbot_greeting', e.target.value)}
                      placeholder="Hello! I'm your IT Support assistant..."
                      rows={3}
                      data-testid="setup-greeting"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-6 border-t border-slate-200 dark:border-slate-700">
                  <Button
                    variant="outline"
                    onClick={() => setStep(1)}
                  >
                    Back
                  </Button>
                  <Button
                    onClick={saveSettings}
                    disabled={!formData.company_name || !formData.support_email || isLoading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-8"
                    data-testid="save-setup-btn"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        Save & Continue
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 3: Success / Download */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-2xl mx-auto"
          >
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center">
              <Check className="w-10 h-10 text-green-600 dark:text-green-400" />
            </div>
            
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-4">
              Configuration Complete!
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 mb-8">
              ITGenie is now configured for <strong>{formData.company_name}</strong>. 
              Your employees can start using the AI IT Support assistant.
            </p>

            <div className="bg-slate-100 dark:bg-slate-800 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Configuration Summary</h3>
              <div className="grid grid-cols-2 gap-4 text-left text-sm">
                <div>
                  <p className="text-slate-500">Company</p>
                  <p className="font-medium text-slate-900 dark:text-white">{formData.company_name}</p>
                </div>
                <div>
                  <p className="text-slate-500">Assistant Name</p>
                  <p className="font-medium text-slate-900 dark:text-white">{formData.chatbot_name}</p>
                </div>
                <div>
                  <p className="text-slate-500">Support Email</p>
                  <p className="font-medium text-slate-900 dark:text-white">{formData.support_email}</p>
                </div>
                <div>
                  <p className="text-slate-500">Support Phone</p>
                  <p className="font-medium text-slate-900 dark:text-white">{formData.support_phone || 'Not set'}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                onClick={() => navigate('/')}
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8"
                data-testid="launch-app-btn"
              >
                <Sparkles className="w-5 h-5 mr-2" />
                Launch ITGenie
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/admin/login')}
                className="gap-2"
              >
                <Settings className="w-5 h-5" />
                Admin Dashboard
              </Button>

              <Button
                variant="outline"
                size="lg"
                onClick={() => setShowDownloadModal(true)}
                className="gap-2"
              >
                <Download className="w-5 h-5" />
                Download Clients
              </Button>
            </div>

            <p className="mt-6 text-sm text-slate-500">
              Admin credentials: {formData.support_email} / itgenie2026
            </p>
          </motion.div>
        )}
      </main>

      {/* Download Clients Modal */}
      <Dialog open={showDownloadModal} onOpenChange={setShowDownloadModal}>
        <DialogContent className="sm:max-w-lg" data-testid="download-modal">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="w-5 h-5 text-indigo-500" />
              Download Client Applications
            </DialogTitle>
            <DialogDescription>
              Download ITGenie client for your employees' computers
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-6 space-y-4">
            {/* Windows Client */}
            <Card className="border-slate-200 dark:border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                      <Monitor className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">Windows Client</h3>
                      <p className="text-sm text-slate-500">Windows 10/11 (64-bit)</p>
                    </div>
                  </div>
                  <Button variant="outline" disabled className="gap-2">
                    <Download className="w-4 h-4" />
                    Coming Soon
                  </Button>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Windows EXE installer will be available soon. You can add your custom EXE file later.
                </p>
              </CardContent>
            </Card>

            {/* Linux Client */}
            <Card className="border-slate-200 dark:border-slate-700 border-indigo-500/50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-orange-100 dark:bg-orange-900/50 flex items-center justify-center">
                      <Terminal className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">Linux Client</h3>
                      <p className="text-sm text-slate-500">Ubuntu, Debian, Fedora, etc.</p>
                    </div>
                  </div>
                  <a 
                    href="/itgenie-client-linux.tar.gz"
                    download
                    className="inline-flex"
                  >
                    <Button className="bg-indigo-600 hover:bg-indigo-700 gap-2" data-testid="download-linux-btn">
                      <Download className="w-4 h-4" />
                      Download
                    </Button>
                  </a>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Ready-to-run Linux application. Extract and run <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">./itgenie-client</code>
                </p>
              </CardContent>
            </Card>

            {/* Server URL Info */}
            <div className="bg-slate-100 dark:bg-slate-800 rounded-lg p-4">
              <h4 className="text-sm font-medium text-slate-900 dark:text-white mb-2">Server Configuration</h4>
              <p className="text-xs text-slate-500 mb-2">
                Client applications will connect to this admin server:
              </p>
              <code className="block bg-white dark:bg-slate-900 px-3 py-2 rounded text-sm font-mono text-indigo-600 dark:text-indigo-400">
                {API_URL}
              </code>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDownloadModal(false)}>
              Close
            </Button>
            <Link to="/admin/users">
              <Button className="bg-indigo-600 hover:bg-indigo-700 gap-2">
                <Users className="w-4 h-4" />
                Manage Users
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 dark:border-slate-800/50 mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-sm text-slate-500">
          <p>ITGenie - AI IT Support Platform • Powered by OpenAI GPT-5.2</p>
        </div>
      </footer>
    </div>
  );
}
