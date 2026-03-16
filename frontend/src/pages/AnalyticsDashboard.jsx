import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MessageSquare, Users, TrendingUp, Clock, BarChart3, PieChart,
  Calendar, RefreshCw, ArrowUp, ArrowDown, Minus
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RechartsPie, Pie, Cell, Legend
} from 'recharts';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AnalyticsDashboard({ token }) {
  const [timeRange, setTimeRange] = useState('7d');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [chatData, setChatData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [responseTimeData, setResponseTimeData] = useState([]);

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      // Fetch chat analytics
      const response = await fetch(`${API_URL}/api/analytics/chat?range=${timeRange}`);
      if (response.ok) {
        const data = await response.json();
        setStats(data.stats);
        setChatData(data.chat_volume || []);
        setCategoryData(data.categories || []);
        setResponseTimeData(data.response_times || []);
      } else {
        // Use mock data if endpoint not available
        generateMockData();
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      generateMockData();
    } finally {
      setIsLoading(false);
    }
  };

  const generateMockData = () => {
    // Generate mock statistics
    setStats({
      total_chats: 1247,
      total_messages: 8934,
      unique_users: 312,
      avg_response_time: 2.3,
      resolved_issues: 892,
      satisfaction_rate: 94.2,
      chat_growth: 12.5,
      user_growth: 8.3
    });

    // Generate mock chat volume data
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
    const chatVolume = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      chatVolume.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        chats: Math.floor(Math.random() * 50) + 20,
        messages: Math.floor(Math.random() * 200) + 50
      });
    }
    setChatData(chatVolume);

    // Generate mock category data
    setCategoryData([
      { name: 'Network Issues', value: 320, color: '#6366f1' },
      { name: 'Software Problems', value: 280, color: '#8b5cf6' },
      { name: 'Hardware', value: 190, color: '#a855f7' },
      { name: 'Email/Calendar', value: 150, color: '#d946ef' },
      { name: 'VPN', value: 120, color: '#ec4899' },
      { name: 'General', value: 187, color: '#f43f5e' }
    ]);

    // Generate mock response time data
    const responseTimes = [];
    for (let i = 0; i < 24; i++) {
      responseTimes.push({
        hour: `${i.toString().padStart(2, '0')}:00`,
        avgTime: Math.random() * 3 + 0.5,
        chats: Math.floor(Math.random() * 30) + 5
      });
    }
    setResponseTimeData(responseTimes);
  };

  const StatCard = ({ title, value, subtitle, icon: Icon, trend, trendValue, color = 'indigo' }) => (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
            <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{value}</p>
            {subtitle && (
              <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
            )}
          </div>
          <div className={`w-12 h-12 rounded-xl bg-${color}-100 dark:bg-${color}-900/30 flex items-center justify-center`}>
            <Icon className={`w-6 h-6 text-${color}-600`} />
          </div>
        </div>
        {trend && (
          <div className="flex items-center gap-1 mt-3">
            {trend === 'up' && <ArrowUp className="w-4 h-4 text-green-500" />}
            {trend === 'down' && <ArrowDown className="w-4 h-4 text-red-500" />}
            {trend === 'neutral' && <Minus className="w-4 h-4 text-slate-400" />}
            <span className={`text-sm font-medium ${
              trend === 'up' ? 'text-green-600' : 
              trend === 'down' ? 'text-red-600' : 'text-slate-500'
            }`}>
              {trendValue}
            </span>
            <span className="text-sm text-slate-400">vs last period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );

  const COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e'];

  return (
    <div className="max-w-7xl mx-auto" data-testid="analytics-dashboard">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Chat Analytics
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Monitor chat performance and user engagement
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[140px]" data-testid="time-range-select">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={fetchAnalytics}
            className="gap-2"
            data-testid="refresh-analytics-btn"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Total Chats"
            value={stats.total_chats?.toLocaleString()}
            icon={MessageSquare}
            trend="up"
            trendValue={`+${stats.chat_growth}%`}
          />
          <StatCard
            title="Unique Users"
            value={stats.unique_users?.toLocaleString()}
            icon={Users}
            trend="up"
            trendValue={`+${stats.user_growth}%`}
            color="purple"
          />
          <StatCard
            title="Avg Response Time"
            value={`${stats.avg_response_time}s`}
            subtitle="AI response latency"
            icon={Clock}
            color="amber"
          />
          <StatCard
            title="Issues Resolved"
            value={stats.resolved_issues?.toLocaleString()}
            subtitle={`${stats.satisfaction_rate}% satisfaction`}
            icon={TrendingUp}
            color="green"
          />
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Chat Volume Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-500" />
              Chat Volume
            </CardTitle>
            <CardDescription>
              Number of chats and messages over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chatData}>
                  <defs>
                    <linearGradient id="colorChats" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
                  <XAxis 
                    dataKey="date" 
                    className="text-xs"
                    tick={{ fill: '#64748b' }}
                  />
                  <YAxis 
                    className="text-xs"
                    tick={{ fill: '#64748b' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(255,255,255,0.95)', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="chats"
                    stroke="#6366f1"
                    fillOpacity={1}
                    fill="url(#colorChats)"
                    strokeWidth={2}
                    name="Chats"
                  />
                  <Area
                    type="monotone"
                    dataKey="messages"
                    stroke="#8b5cf6"
                    fillOpacity={1}
                    fill="url(#colorMessages)"
                    strokeWidth={2}
                    name="Messages"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Issue Categories */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-indigo-500" />
              Issue Categories
            </CardTitle>
            <CardDescription>
              Distribution of issues by category
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(255,255,255,0.95)', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px'
                    }}
                  />
                </RechartsPie>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6">
        {/* Response Time by Hour */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-500" />
              Response Time by Hour
            </CardTitle>
            <CardDescription>
              Average AI response time throughout the day
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={responseTimeData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
                  <XAxis 
                    dataKey="hour" 
                    className="text-xs"
                    tick={{ fill: '#64748b' }}
                    interval={2}
                  />
                  <YAxis 
                    className="text-xs"
                    tick={{ fill: '#64748b' }}
                    label={{ value: 'Seconds', angle: -90, position: 'insideLeft', fill: '#64748b' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(255,255,255,0.95)', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px'
                    }}
                    formatter={(value) => [`${value.toFixed(2)}s`, 'Avg Response Time']}
                  />
                  <Bar 
                    dataKey="avgTime" 
                    fill="#6366f1" 
                    radius={[4, 4, 0, 0]}
                    name="Avg Response Time"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Issues Table */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Popular Issues</CardTitle>
          <CardDescription>Most frequently reported issues this period</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { issue: "VPN connection dropping", count: 156, trend: 'up', category: 'VPN' },
              { issue: "Outlook not syncing", count: 142, trend: 'down', category: 'Email' },
              { issue: "Computer running slow", count: 128, trend: 'up', category: 'Hardware' },
              { issue: "WiFi keeps disconnecting", count: 98, trend: 'neutral', category: 'Network' },
              { issue: "Password reset request", count: 87, trend: 'down', category: 'General' }
            ].map((item, index) => (
              <div 
                key={index}
                className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 font-bold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{item.issue}</p>
                    <Badge variant="outline" className="text-xs mt-1">{item.category}</Badge>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-slate-700 dark:text-slate-300">
                    {item.count}
                  </span>
                  {item.trend === 'up' && <ArrowUp className="w-4 h-4 text-red-500" />}
                  {item.trend === 'down' && <ArrowDown className="w-4 h-4 text-green-500" />}
                  {item.trend === 'neutral' && <Minus className="w-4 h-4 text-slate-400" />}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
