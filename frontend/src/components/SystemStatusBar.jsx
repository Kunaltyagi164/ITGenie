import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, HardDrive, Activity, Wifi, WifiOff, ChevronDown, ChevronUp, Monitor } from 'lucide-react';
import { Button } from './ui/button';
import { Progress } from './ui/progress';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function SystemStatusBar({ systemStatus }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [detailedInfo, setDetailedInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDetailedInfo = async () => {
    if (detailedInfo && !isExpanded) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/system/info`);
      if (response.ok) {
        const data = await response.json();
        setDetailedInfo(data);
      }
    } catch (error) {
      console.error('Failed to fetch detailed system info:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isExpanded) {
      fetchDetailedInfo();
    }
  }, [isExpanded]);

  if (!systemStatus) return null;

  const getStatusColor = (percent) => {
    if (percent >= 90) return 'text-red-500 bg-red-500';
    if (percent >= 70) return 'text-orange-500 bg-orange-500';
    return 'text-green-500 bg-green-500';
  };

  const cpuColor = getStatusColor(systemStatus.cpu_percent);
  const ramColor = getStatusColor(systemStatus.ram_percent);
  const diskColor = getStatusColor(systemStatus.disk_percent);

  return (
    <div className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/50 dark:bg-slate-900/50">
      {/* Compact Status Bar */}
      <div 
        className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
        data-testid="system-status-bar"
      >
        <div className="flex items-center gap-6">
          {/* CPU */}
          <div className="flex items-center gap-2">
            <Cpu className={`w-4 h-4 ${cpuColor.split(' ')[0]}`} />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              CPU: <span className={cpuColor.split(' ')[0]}>{Math.round(systemStatus.cpu_percent)}%</span>
            </span>
          </div>

          {/* RAM */}
          <div className="flex items-center gap-2">
            <Activity className={`w-4 h-4 ${ramColor.split(' ')[0]}`} />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              RAM: <span className={ramColor.split(' ')[0]}>{Math.round(systemStatus.ram_percent)}%</span>
            </span>
          </div>

          {/* Disk */}
          <div className="hidden sm:flex items-center gap-2">
            <HardDrive className={`w-4 h-4 ${diskColor.split(' ')[0]}`} />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Disk: <span className={diskColor.split(' ')[0]}>{Math.round(systemStatus.disk_percent)}%</span>
            </span>
          </div>

          {/* Network */}
          <div className="flex items-center gap-2">
            {systemStatus.internet_available ? (
              <Wifi className="w-4 h-4 text-green-500" />
            ) : (
              <WifiOff className="w-4 h-4 text-red-500" />
            )}
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {systemStatus.internet_available ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>

        <Button 
          variant="ghost" 
          size="sm" 
          className="h-6 px-2 text-xs text-slate-500"
          data-testid="expand-system-btn"
        >
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          <span className="ml-1 hidden sm:inline">Details</span>
        </Button>
      </div>

      {/* Expanded Details */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="max-w-6xl mx-auto px-4 py-4 border-t border-slate-200/50 dark:border-slate-800/50">
              {isLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full" />
                </div>
              ) : detailedInfo ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* System Info */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <Monitor className="w-4 h-4" />
                      System
                    </h4>
                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                      <p>Device: <span className="font-mono">{detailedInfo.device_name}</span></p>
                      <p>OS: <span className="font-mono">{detailedInfo.os_version}</span></p>
                      <p>CPUs: {detailedInfo.cpu_count}</p>
                    </div>
                  </div>

                  {/* Resource Usage */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      Resources
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600 dark:text-slate-400">CPU</span>
                          <span className={cpuColor.split(' ')[0]}>{detailedInfo.cpu_usage_percent}%</span>
                        </div>
                        <Progress value={detailedInfo.cpu_usage_percent} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600 dark:text-slate-400">RAM ({detailedInfo.ram_used_gb}GB / {detailedInfo.ram_total_gb}GB)</span>
                          <span className={ramColor.split(' ')[0]}>{detailedInfo.ram_usage_percent}%</span>
                        </div>
                        <Progress value={detailedInfo.ram_usage_percent} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-600 dark:text-slate-400">Disk ({detailedInfo.disk_used_gb}GB / {detailedInfo.disk_total_gb}GB)</span>
                          <span className={diskColor.split(' ')[0]}>{detailedInfo.disk_usage_percent}%</span>
                        </div>
                        <Progress value={detailedInfo.disk_usage_percent} className="h-2" />
                      </div>
                    </div>
                  </div>

                  {/* Network & Top Processes */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <Wifi className="w-4 h-4" />
                      Network & Processes
                    </h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${detailedInfo.internet_available ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className="text-slate-600 dark:text-slate-400">
                          Internet: {detailedInfo.internet_available ? 'Connected' : 'Disconnected'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${detailedInfo.vpn_connected ? 'bg-green-500' : 'bg-slate-400'}`} />
                        <span className="text-slate-600 dark:text-slate-400">
                          VPN: {detailedInfo.vpn_connected ? 'Connected' : 'Not Connected'}
                        </span>
                      </div>
                      
                      {detailedInfo.top_cpu_processes?.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                          <p className="text-slate-500 mb-1">Top CPU Apps:</p>
                          <div className="space-y-1">
                            {detailedInfo.top_cpu_processes.slice(0, 3).map((proc, i) => (
                              <div key={i} className="flex justify-between text-slate-600 dark:text-slate-400">
                                <span className="truncate max-w-[120px]">{proc.name}</span>
                                <span className={proc.cpu_percent > 20 ? 'text-orange-500' : ''}>{proc.cpu_percent.toFixed(1)}%</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-center text-sm text-slate-500">Unable to load system details</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
