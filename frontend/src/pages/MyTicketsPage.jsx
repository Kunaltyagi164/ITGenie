import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, RefreshCw, Ticket as TicketIcon, ArrowLeft,
  AlertCircle, Clock, CheckCircle, XCircle,
  MessageSquare, User, Calendar, Tag, FileText, Send, ChevronRight
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Separator } from '../components/ui/separator';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function MyTicketsPage({ userId, userName, onBack, token }) {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);

  useEffect(() => {
    if (userId) {
      fetchMyTickets();
    }
  }, [userId]);

  const fetchMyTickets = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/tickets/my-tickets?user_id=${userId}`);
      if (response.ok) {
        const data = await response.json();
        setTickets(data);
      }
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
      toast.error('Failed to load your tickets');
    } finally {
      setIsLoading(false);
    }
  };

  const addNote = async () => {
    if (!noteContent.trim() || !selectedTicket) return;
    
    setIsAddingNote(true);
    try {
      const response = await fetch(
        `${API_URL}/api/tickets/${selectedTicket.id}/notes?author_id=${userId}&author_name=${encodeURIComponent(userName || 'User')}&author_role=employee`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
          },
          body: JSON.stringify({
            content: noteContent,
            is_internal: false
          })
        }
      );

      if (response.ok) {
        toast.success('Reply added successfully');
        setNoteContent('');
        // Refresh ticket
        const ticketResponse = await fetch(`${API_URL}/api/tickets/${selectedTicket.id}`);
        if (ticketResponse.ok) {
          const updatedTicket = await ticketResponse.json();
          // Filter out internal notes
          updatedTicket.notes = updatedTicket.notes?.filter(n => !n.is_internal) || [];
          setSelectedTicket(updatedTicket);
          setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
        }
      } else {
        throw new Error('Failed to add reply');
      }
    } catch (error) {
      console.error('Add reply error:', error);
      toast.error('Failed to add reply');
    } finally {
      setIsAddingNote(false);
    }
  };

  const getStatusConfig = (status) => {
    const configs = {
      open: { icon: AlertCircle, color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/30', label: 'Open', description: 'Your ticket is waiting to be reviewed' },
      in_progress: { icon: Clock, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30', label: 'In Progress', description: 'IT team is working on your issue' },
      pending: { icon: Clock, color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-900/30', label: 'Pending', description: 'Waiting for additional information' },
      resolved: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30', label: 'Resolved', description: 'Your issue has been resolved' },
      closed: { icon: XCircle, color: 'text-slate-500', bg: 'bg-slate-100 dark:bg-slate-800', label: 'Closed', description: 'This ticket is closed' }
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

  const filteredTickets = tickets.filter(ticket => {
    const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus;
    const matchesSearch = !searchQuery || 
      ticket.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.ticket_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Stats
  const openCount = tickets.filter(t => t.status === 'open' || t.status === 'in_progress' || t.status === 'pending').length;
  const resolvedCount = tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950" data-testid="my-tickets-page">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          {onBack && (
            <Button variant="ghost" size="icon" onClick={onBack} data-testid="back-btn">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              My Support Tickets
            </h1>
            <p className="text-sm text-slate-500">
              View and track your IT support requests
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchMyTickets}
            className="gap-2"
            data-testid="refresh-btn"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-3xl font-bold text-slate-900 dark:text-white">{tickets.length}</p>
              <p className="text-sm text-slate-500">Total Tickets</p>
            </CardContent>
          </Card>
          <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
            <CardContent className="pt-4 text-center">
              <p className="text-3xl font-bold text-amber-600">{openCount}</p>
              <p className="text-sm text-amber-600/70">Active</p>
            </CardContent>
          </Card>
          <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <CardContent className="pt-4 text-center">
              <p className="text-3xl font-bold text-green-600">{resolvedCount}</p>
              <p className="text-sm text-green-600/70">Resolved</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="search-input"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[150px]" data-testid="status-filter">
              <SelectValue placeholder="Filter by status" />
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
        </div>

        {/* Tickets List */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-pulse flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-indigo-500/20" />
              <span className="text-slate-500">Loading your tickets...</span>
            </div>
          </div>
        ) : filteredTickets.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <TicketIcon className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <h3 className="font-medium text-slate-900 dark:text-white mb-2">No tickets found</h3>
              <p className="text-slate-500">
                {searchQuery || filterStatus !== 'all' 
                  ? 'Try adjusting your filters' 
                  : 'You haven\'t created any support tickets yet'}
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
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card 
                      className="cursor-pointer hover:shadow-md transition-all hover:border-indigo-300 dark:hover:border-indigo-700"
                      onClick={() => setSelectedTicket(ticket)}
                      data-testid={`ticket-${ticket.id}`}
                    >
                      <CardContent className="py-4">
                        <div className="flex items-start gap-4">
                          <div className={`w-10 h-10 rounded-lg ${statusConfig.bg} flex items-center justify-center shrink-0`}>
                            <StatusIcon className={`w-5 h-5 ${statusConfig.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400">
                                {ticket.ticket_number || `#${ticket.id.slice(0, 8)}`}
                              </span>
                              <Badge className={`${priorityConfig.bg} ${priorityConfig.color} text-xs capitalize`}>
                                {ticket.priority}
                              </Badge>
                            </div>
                            <h3 className="font-medium text-slate-900 dark:text-white truncate">
                              {ticket.title}
                            </h3>
                            <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                              <span className={`flex items-center gap-1 ${statusConfig.color}`}>
                                <StatusIcon className="w-3.5 h-3.5" />
                                {statusConfig.label}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(ticket.created_at).toLocaleDateString()}
                              </span>
                              {ticket.notes?.length > 0 && (
                                <span className="flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  {ticket.notes.length} replies
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Ticket Detail Modal */}
      <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
        {selectedTicket && (
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col" data-testid="ticket-detail-modal">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${getStatusConfig(selectedTicket.status).bg} flex items-center justify-center`}>
                  {React.createElement(getStatusConfig(selectedTicket.status).icon, {
                    className: `w-5 h-5 ${getStatusConfig(selectedTicket.status).color}`
                  })}
                </div>
                <div>
                  <DialogTitle className="flex items-center gap-2">
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">
                      {selectedTicket.ticket_number || `#${selectedTicket.id.slice(0, 8)}`}
                    </span>
                  </DialogTitle>
                  <DialogDescription>
                    {getStatusConfig(selectedTicket.status).description}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-6 py-4">
                {/* Ticket Info */}
                <div>
                  <h3 className="font-semibold text-lg text-slate-900 dark:text-white mb-2">
                    {selectedTicket.title}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                    {selectedTicket.description}
                  </p>
                </div>
                
                {/* Meta Info */}
                <div className="flex flex-wrap gap-3">
                  <Badge variant="outline" className="gap-1">
                    <Tag className="w-3 h-3" />
                    {selectedTicket.category}
                  </Badge>
                  <Badge className={`${getPriorityConfig(selectedTicket.priority).bg} ${getPriorityConfig(selectedTicket.priority).color}`}>
                    {selectedTicket.priority} priority
                  </Badge>
                  <Badge className={`${getStatusConfig(selectedTicket.status).bg} ${getStatusConfig(selectedTicket.status).color}`}>
                    {getStatusConfig(selectedTicket.status).label}
                  </Badge>
                </div>
                
                {/* Timeline */}
                <div className="flex items-center gap-6 text-sm text-slate-500">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Created: {new Date(selectedTicket.created_at).toLocaleString()}
                  </div>
                  {selectedTicket.updated_at !== selectedTicket.created_at && (
                    <div className="flex items-center gap-1">
                      <RefreshCw className="w-4 h-4" />
                      Updated: {new Date(selectedTicket.updated_at).toLocaleString()}
                    </div>
                  )}
                </div>
                
                {/* Resolution */}
                {selectedTicket.resolution && (
                  <>
                    <Separator />
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <h4 className="font-medium text-green-800 dark:text-green-200 mb-2 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Resolution
                      </h4>
                      <p className="text-green-700 dark:text-green-300">
                        {selectedTicket.resolution}
                      </p>
                    </div>
                  </>
                )}
                
                {/* Conversation */}
                <Separator />
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Conversation ({selectedTicket.notes?.length || 0})
                  </h4>
                  
                  {selectedTicket.notes?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedTicket.notes.map((note, idx) => (
                        <div 
                          key={note.id || idx} 
                          className={`p-3 rounded-lg ${
                            note.author_role === 'admin' 
                              ? 'bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800' 
                              : 'bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                              note.author_role === 'admin' 
                                ? 'bg-indigo-200 dark:bg-indigo-800' 
                                : 'bg-slate-200 dark:bg-slate-700'
                            }`}>
                              <User className="w-3 h-3" />
                            </div>
                            <span className="font-medium text-sm">
                              {note.author_name}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {note.author_role === 'admin' ? 'IT Support' : 'You'}
                            </Badge>
                            <span className="text-xs text-slate-400 ml-auto">
                              {new Date(note.created_at).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300 text-sm whitespace-pre-wrap">
                            {note.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 text-center py-4">
                      No conversation yet
                    </p>
                  )}
                  
                  {/* Add Reply */}
                  {selectedTicket.status !== 'closed' && (
                    <div className="mt-4">
                      <Textarea
                        placeholder="Add a reply..."
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        rows={3}
                        data-testid="reply-input"
                      />
                      <div className="flex justify-end mt-2">
                        <Button
                          onClick={addNote}
                          disabled={!noteContent.trim() || isAddingNote}
                          className="gap-2"
                          data-testid="send-reply-btn"
                        >
                          <Send className="w-4 h-4" />
                          {isAddingNote ? 'Sending...' : 'Send Reply'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* History */}
                {selectedTicket.history?.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-medium text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Activity History
                      </h4>
                      <div className="space-y-2">
                        {selectedTicket.history.map((entry, idx) => (
                          <div key={entry.id || idx} className="flex items-start gap-3 text-sm">
                            <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                            <div>
                              <p className="text-slate-700 dark:text-slate-300">{entry.details}</p>
                              <p className="text-xs text-slate-400">
                                {new Date(entry.performed_at).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </ScrollArea>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedTicket(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
