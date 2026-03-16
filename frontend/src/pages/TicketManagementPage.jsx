import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Filter, Plus, RefreshCw, ChevronDown, ChevronUp,
  AlertCircle, Clock, CheckCircle, XCircle, Ticket as TicketIcon,
  MessageSquare, User, Calendar, Tag, FileText, Send, Eye, EyeOff,
  ArrowUpDown, MoreVertical, Trash2, Edit2, UserPlus
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Separator } from '../components/ui/separator';
import { Switch } from '../components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function TicketManagementPage({ token }) {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  
  // Filters
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // Note form
  const [noteContent, setNoteContent] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);

  useEffect(() => {
    fetchTickets();
    fetchStats();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/`);
      if (response.ok) {
        const data = await response.json();
        setTickets(data);
      }
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
      toast.error('Failed to load tickets');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const updateTicket = async (ticketId, updates) => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        const updatedTicket = await response.json();
        setTickets(prev => prev.map(t => t.id === ticketId ? updatedTicket : t));
        if (selectedTicket?.id === ticketId) {
          setSelectedTicket(updatedTicket);
        }
        toast.success('Ticket updated successfully');
        fetchStats();
      } else {
        throw new Error('Failed to update');
      }
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Failed to update ticket');
    }
  };

  const addNote = async () => {
    if (!noteContent.trim() || !selectedTicket) return;
    
    setIsAddingNote(true);
    try {
      // Get current user info from token
      const tokenData = JSON.parse(atob(token.split('.')[1]));
      
      const response = await fetch(
        `${API_URL}/api/tickets/${selectedTicket.id}/notes?author_id=${tokenData.user_id}&author_name=${encodeURIComponent('Admin')}&author_role=admin`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            content: noteContent,
            is_internal: isInternalNote
          })
        }
      );

      if (response.ok) {
        toast.success('Note added successfully');
        setNoteContent('');
        setIsInternalNote(false);
        // Refresh ticket details
        const ticketResponse = await fetch(`${API_URL}/api/tickets/${selectedTicket.id}`);
        if (ticketResponse.ok) {
          const updatedTicket = await ticketResponse.json();
          setSelectedTicket(updatedTicket);
          setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
        }
      } else {
        throw new Error('Failed to add note');
      }
    } catch (error) {
      console.error('Add note error:', error);
      toast.error('Failed to add note');
    } finally {
      setIsAddingNote(false);
    }
  };

  const deleteTicket = async (ticketId) => {
    if (!window.confirm('Are you sure you want to delete this ticket?')) return;
    
    try {
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        toast.success('Ticket deleted');
        setTickets(prev => prev.filter(t => t.id !== ticketId));
        setShowDetailModal(false);
        setSelectedTicket(null);
        fetchStats();
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete ticket');
    }
  };

  // Filtered and sorted tickets
  const filteredTickets = useMemo(() => {
    let result = [...tickets];
    
    // Apply filters
    if (filterStatus !== 'all') {
      result = result.filter(t => t.status === filterStatus);
    }
    if (filterPriority !== 'all') {
      result = result.filter(t => t.priority === filterPriority);
    }
    if (filterCategory !== 'all') {
      result = result.filter(t => t.category === filterCategory);
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(t => 
        t.title?.toLowerCase().includes(query) ||
        t.ticket_number?.toLowerCase().includes(query) ||
        t.description?.toLowerCase().includes(query) ||
        t.user_email?.toLowerCase().includes(query) ||
        t.user_name?.toLowerCase().includes(query)
      );
    }
    
    // Apply sorting
    result.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      if (sortBy === 'created_at' || sortBy === 'updated_at') {
        aVal = new Date(aVal);
        bVal = new Date(bVal);
      }
      
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });
    
    return result;
  }, [tickets, filterStatus, filterPriority, filterCategory, searchQuery, sortBy, sortOrder]);

  const getStatusConfig = (status) => {
    const configs = {
      open: { icon: AlertCircle, color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/30', label: 'Open' },
      in_progress: { icon: Clock, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30', label: 'In Progress' },
      pending: { icon: Clock, color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-900/30', label: 'Pending' },
      resolved: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30', label: 'Resolved' },
      closed: { icon: XCircle, color: 'text-slate-500', bg: 'bg-slate-100 dark:bg-slate-800', label: 'Closed' }
    };
    return configs[status] || configs.open;
  };

  const getPriorityConfig = (priority) => {
    const configs = {
      low: { color: 'text-slate-600', bg: 'bg-slate-100 dark:bg-slate-800' },
      medium: { color: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-900/30' },
      high: { color: 'text-orange-600', bg: 'bg-orange-100 dark:bg-orange-900/30' },
      urgent: { color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-900/30' }
    };
    return configs[priority] || configs.medium;
  };

  const openTicketDetail = (ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };

  return (
    <div className="max-w-7xl mx-auto" data-testid="ticket-management-page">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Ticket Management
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Manage and track all IT support tickets
          </p>
        </div>
        <Button
          onClick={() => { fetchTickets(); fetchStats(); }}
          variant="outline"
          className="gap-2"
          data-testid="refresh-tickets-btn"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
          <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="text-2xl font-bold text-amber-700 dark:text-amber-400">{stats.open}</p>
                  <p className="text-xs text-amber-600/70">Open</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-400">{stats.in_progress}</p>
                  <p className="text-xs text-blue-600/70">In Progress</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-2xl font-bold text-purple-700 dark:text-purple-400">{stats.pending}</p>
                  <p className="text-xs text-purple-600/70">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-green-700 dark:text-green-400">{stats.resolved}</p>
                  <p className="text-xs text-green-600/70">Resolved</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <div>
                  <p className="text-2xl font-bold text-red-700 dark:text-red-400">{stats.high_priority}</p>
                  <p className="text-xs text-red-600/70">High Priority</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <TicketIcon className="w-5 h-5 text-slate-600" />
                <div>
                  <p className="text-2xl font-bold text-slate-700 dark:text-slate-300">{stats.total}</p>
                  <p className="text-xs text-slate-500">Total</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by ticket number, title, description, user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="ticket-search-input"
              />
            </div>
            
            {/* Status Filter */}
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[140px]" data-testid="filter-status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Priority Filter */}
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-[140px]" data-testid="filter-priority">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Category Filter */}
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-[140px]" data-testid="filter-category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="network">Network</SelectItem>
                <SelectItem value="hardware">Hardware</SelectItem>
                <SelectItem value="software">Software</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="vpn">VPN</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Sort */}
            <Select value={`${sortBy}-${sortOrder}`} onValueChange={(val) => {
              const [by, order] = val.split('-');
              setSortBy(by);
              setSortOrder(order);
            }}>
              <SelectTrigger className="w-[160px]" data-testid="sort-select">
                <ArrowUpDown className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created_at-desc">Newest First</SelectItem>
                <SelectItem value="created_at-asc">Oldest First</SelectItem>
                <SelectItem value="updated_at-desc">Recently Updated</SelectItem>
                <SelectItem value="priority-desc">Priority (High-Low)</SelectItem>
                <SelectItem value="priority-asc">Priority (Low-High)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tickets List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-indigo-500/20" />
            <span className="text-slate-500">Loading tickets...</span>
          </div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <TicketIcon className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <h3 className="font-medium text-slate-900 dark:text-white mb-2">No tickets found</h3>
            <p className="text-slate-500">
              {searchQuery || filterStatus !== 'all' || filterPriority !== 'all' || filterCategory !== 'all'
                ? 'Try adjusting your filters'
                : 'No support tickets have been created yet'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredTickets.map((ticket, index) => {
              const statusConfig = getStatusConfig(ticket.status);
              const priorityConfig = getPriorityConfig(ticket.priority);
              const StatusIcon = statusConfig.icon;
              
              return (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <Card 
                    className="cursor-pointer hover:shadow-md transition-all hover:border-indigo-300 dark:hover:border-indigo-700"
                    onClick={() => openTicketDetail(ticket)}
                    data-testid={`ticket-card-${ticket.id}`}
                  >
                    <CardContent className="py-4">
                      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                        {/* Ticket Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400 font-medium">
                              {ticket.ticket_number || `#${ticket.id.slice(0, 8)}`}
                            </span>
                            <Badge className={`${statusConfig.bg} ${statusConfig.color} text-xs`}>
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {statusConfig.label}
                            </Badge>
                            <Badge className={`${priorityConfig.bg} ${priorityConfig.color} text-xs capitalize`}>
                              {ticket.priority}
                            </Badge>
                          </div>
                          <h3 className="font-medium text-slate-900 dark:text-white truncate">
                            {ticket.title}
                          </h3>
                          <p className="text-sm text-slate-500 truncate mt-1">
                            {ticket.description}
                          </p>
                        </div>
                        
                        {/* Meta Info */}
                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                          <div className="flex items-center gap-1">
                            <Tag className="w-3.5 h-3.5" />
                            <span className="capitalize">{ticket.category}</span>
                          </div>
                          {ticket.user_name && (
                            <div className="flex items-center gap-1">
                              <User className="w-3.5 h-3.5" />
                              <span>{ticket.user_name}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                          </div>
                          {ticket.notes?.length > 0 && (
                            <div className="flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>{ticket.notes.length}</span>
                            </div>
                          )}
                        </div>
                        
                        {/* Actions */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" className="shrink-0">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openTicketDetail(ticket); }}>
                              <Eye className="w-4 h-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={(e) => { e.stopPropagation(); deleteTicket(ticket.id); }}
                              className="text-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Ticket Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        {selectedTicket && (
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col" data-testid="ticket-detail-modal">
            <DialogHeader>
              <div className="flex items-start justify-between">
                <div>
                  <DialogTitle className="flex items-center gap-2 text-xl">
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">
                      {selectedTicket.ticket_number || `#${selectedTicket.id.slice(0, 8)}`}
                    </span>
                  </DialogTitle>
                  <DialogDescription className="mt-1">
                    Created {new Date(selectedTicket.created_at).toLocaleString()}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            
            <Tabs defaultValue="details" className="flex-1 overflow-hidden flex flex-col">
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="notes">Notes ({selectedTicket.notes?.length || 0})</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
              </TabsList>
              
              <ScrollArea className="flex-1 pr-4">
                <TabsContent value="details" className="mt-4 space-y-6">
                  {/* Title & Description */}
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white mb-2">
                      {selectedTicket.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                      {selectedTicket.description}
                    </p>
                  </div>
                  
                  <Separator />
                  
                  {/* Status & Priority */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-500 text-sm">Status</Label>
                      <Select
                        value={selectedTicket.status}
                        onValueChange={(value) => updateTicket(selectedTicket.id, { status: value })}
                      >
                        <SelectTrigger className="mt-1" data-testid="detail-status-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-slate-500 text-sm">Priority</Label>
                      <Select
                        value={selectedTicket.priority}
                        onValueChange={(value) => updateTicket(selectedTicket.id, { priority: value })}
                      >
                        <SelectTrigger className="mt-1" data-testid="detail-priority-select">
                          <SelectValue />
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
                  
                  {/* Category & Assigned */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-500 text-sm">Category</Label>
                      <Select
                        value={selectedTicket.category}
                        onValueChange={(value) => updateTicket(selectedTicket.id, { category: value })}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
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
                    <div>
                      <Label className="text-slate-500 text-sm">Assigned To</Label>
                      <Input
                        className="mt-1"
                        value={selectedTicket.assigned_to_name || 'Unassigned'}
                        readOnly
                      />
                    </div>
                  </div>
                  
                  {/* User Info */}
                  {(selectedTicket.user_name || selectedTicket.user_email) && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-slate-500 text-sm mb-2 block">Submitted By</Label>
                        <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                          <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                            <User className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div>
                            {selectedTicket.user_name && (
                              <p className="font-medium text-slate-900 dark:text-white">
                                {selectedTicket.user_name}
                              </p>
                            )}
                            {selectedTicket.user_email && (
                              <p className="text-sm text-slate-500">{selectedTicket.user_email}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                  
                  {/* Resolution */}
                  {selectedTicket.resolution && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-slate-500 text-sm mb-2 block">Resolution</Label>
                        <p className="text-slate-700 dark:text-slate-300 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                          {selectedTicket.resolution}
                        </p>
                      </div>
                    </>
                  )}
                  
                  {/* Add Resolution */}
                  {(selectedTicket.status === 'resolved' || selectedTicket.status === 'closed') && !selectedTicket.resolution && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-slate-500 text-sm mb-2 block">Add Resolution</Label>
                        <Textarea
                          placeholder="Describe how the issue was resolved..."
                          className="mb-2"
                          onBlur={(e) => {
                            if (e.target.value) {
                              updateTicket(selectedTicket.id, { resolution: e.target.value });
                            }
                          }}
                        />
                      </div>
                    </>
                  )}
                </TabsContent>
                
                <TabsContent value="notes" className="mt-4 space-y-4">
                  {/* Add Note Form */}
                  <Card>
                    <CardContent className="pt-4">
                      <Textarea
                        placeholder="Add a note..."
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        rows={3}
                        data-testid="note-input"
                      />
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            id="internal-note"
                            checked={isInternalNote}
                            onCheckedChange={setIsInternalNote}
                          />
                          <Label htmlFor="internal-note" className="text-sm text-slate-500 flex items-center gap-1">
                            <EyeOff className="w-3.5 h-3.5" />
                            Internal note (hidden from user)
                          </Label>
                        </div>
                        <Button
                          onClick={addNote}
                          disabled={!noteContent.trim() || isAddingNote}
                          className="gap-2"
                          data-testid="add-note-btn"
                        >
                          <Send className="w-4 h-4" />
                          {isAddingNote ? 'Adding...' : 'Add Note'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* Notes List */}
                  {selectedTicket.notes?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedTicket.notes.map((note, idx) => (
                        <Card key={note.id || idx} className={note.is_internal ? 'border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/10' : ''}>
                          <CardContent className="pt-4">
                            <div className="flex items-start gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                note.author_role === 'admin' 
                                  ? 'bg-indigo-100 dark:bg-indigo-900/50' 
                                  : 'bg-slate-100 dark:bg-slate-800'
                              }`}>
                                <User className={`w-4 h-4 ${
                                  note.author_role === 'admin' ? 'text-indigo-600' : 'text-slate-600'
                                }`} />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium text-slate-900 dark:text-white text-sm">
                                    {note.author_name}
                                  </span>
                                  <Badge variant="outline" className="text-xs">
                                    {note.author_role}
                                  </Badge>
                                  {note.is_internal && (
                                    <Badge className="bg-amber-100 text-amber-700 text-xs gap-1">
                                      <EyeOff className="w-3 h-3" />
                                      Internal
                                    </Badge>
                                  )}
                                  <span className="text-xs text-slate-400">
                                    {new Date(note.created_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                                  {note.content}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No notes yet</p>
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="history" className="mt-4">
                  {selectedTicket.history?.length > 0 ? (
                    <div className="relative">
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-200 dark:bg-slate-700" />
                      <div className="space-y-4">
                        {selectedTicket.history.map((entry, idx) => (
                          <div key={entry.id || idx} className="relative pl-10">
                            <div className="absolute left-2.5 w-3 h-3 rounded-full bg-indigo-500 border-2 border-white dark:border-slate-900" />
                            <Card>
                              <CardContent className="py-3 px-4">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-medium text-slate-900 dark:text-white capitalize">
                                    {entry.action.replace('_', ' ')}
                                  </span>
                                  <span className="text-xs text-slate-400">
                                    {new Date(entry.performed_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                  {entry.details}
                                </p>
                                <p className="text-xs text-slate-400 mt-1">
                                  by {entry.performed_by}
                                </p>
                              </CardContent>
                            </Card>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No history available</p>
                    </div>
                  )}
                </TabsContent>
              </ScrollArea>
            </Tabs>
            
            <DialogFooter className="mt-4">
              <Button
                variant="destructive"
                onClick={() => deleteTicket(selectedTicket.id)}
                className="mr-auto"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Ticket
              </Button>
              <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
