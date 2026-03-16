import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ClientLogin({ onLoginSuccess }) {
  const [isLoading, setIsLoading] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [companyInfo, setCompanyInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCompanyInfo();
  }, []);

  const fetchCompanyInfo = async () => {
    try {
      const response = await fetch(`${API_URL}/api/company/settings`);
      if (response.ok) {
        const data = await response.json();
        setCompanyInfo(data);
      }
    } catch (error) {
      console.error('Failed to fetch company info:', error);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/client-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });

      const data = await response.json();

      if (response.ok) {
        // Store token and user info
        localStorage.setItem('itgenie_client_token', data.access_token);
        localStorage.setItem('itgenie_client_user', JSON.stringify(data.user));
        localStorage.setItem('itgenie_client_company', JSON.stringify(data.company));
        
        toast.success(`Welcome, ${data.user.name}!`);
        
        if (onLoginSuccess) {
          onLoginSuccess(data);
        }
      } else {
        setError(data.detail || 'Invalid credentials');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Failed to connect to server. Please check your network.');
    } finally {
      setIsLoading(false);
    }
  };

  const companyName = companyInfo?.company_name || 'ITGenie';
  const chatbotName = companyInfo?.chatbot_name || 'ITGenie';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4" data-testid="client-login-page">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-6">
            {companyInfo?.company_logo ? (
              <img src={companyInfo.company_logo} alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow-lg" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2" data-testid="client-title">
            {chatbotName}
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            IT Support Assistant - {companyName}
          </p>
        </div>

        <Card className="border-slate-200 dark:border-slate-800 shadow-xl" data-testid="client-auth-card">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6 text-center">
              Employee Login
            </h2>
            
            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="your.email@company.com"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                    className="pl-10"
                    required
                    data-testid="client-email-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                    className="pl-10"
                    required
                    data-testid="client-password-input"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white btn-scale"
                disabled={isLoading}
                data-testid="client-login-btn"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </Button>
            </form>

            {companyInfo?.support_email && (
              <p className="mt-6 text-center text-sm text-slate-500">
                Need help? Contact <a href={`mailto:${companyInfo.support_email}`} className="text-indigo-600 hover:underline">{companyInfo.support_email}</a>
              </p>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-400 mt-6">
          Powered by ITGenie AI IT Support Platform
        </p>
      </motion.div>
    </div>
  );
}
