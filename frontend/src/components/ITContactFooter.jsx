import React from 'react';
import { Phone, Mail, Globe, MessageSquare, Headphones } from 'lucide-react';

export default function ITContactFooter({ companySettings }) {
  if (!companySettings) return null;

  const hasContactInfo = companySettings.support_email || companySettings.support_phone || companySettings.company_website;

  if (!hasContactInfo) return null;

  return (
    <div 
      className="fixed bottom-0 left-0 z-30 p-4 max-w-xs"
      data-testid="it-contact-footer"
    >
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
            <Headphones className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              IT Support
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {companySettings.company_name || 'Contact Us'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {companySettings.support_phone && (
            <a 
              href={`tel:${companySettings.support_phone}`}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors group"
              data-testid="contact-phone"
            >
              <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center group-hover:bg-green-200 dark:group-hover:bg-green-900 transition-colors">
                <Phone className="w-4 h-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Call IT Support</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {companySettings.support_phone}
                </p>
              </div>
            </a>
          )}

          {companySettings.support_email && (
            <a 
              href={`mailto:${companySettings.support_email}`}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors group"
              data-testid="contact-email"
            >
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-900 transition-colors">
                <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Email IT Team</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate max-w-[180px]">
                  {companySettings.support_email}
                </p>
              </div>
            </a>
          )}

          {companySettings.company_website && (
            <a 
              href={companySettings.company_website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors group"
              data-testid="contact-website"
            >
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center group-hover:bg-purple-200 dark:group-hover:bg-purple-900 transition-colors">
                <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">IT Portal</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate max-w-[180px]">
                  {companySettings.company_website.replace(/^https?:\/\//, '')}
                </p>
              </div>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
