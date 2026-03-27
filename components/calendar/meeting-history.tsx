'use client';

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Calendar, 
  Clock, 
  Users, 
  FileText, 
  CheckSquare,
  Download,
  Eye,
  MoreHorizontal
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Meeting {
  id: string;
  title: string;
  description?: string;
  scheduledAt: string;
  duration: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  location?: string;
  meetingUrl?: string;
  organizer: {
    id: string;
    firstName: string;
    lastName: string;
  };
  project?: {
    id: string;
    title: string;
  };
  participants: Array<{
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
  }>;
  notes?: string;
  hasActionItems?: boolean;
  actionItemsCount?: number;
}

interface MeetingHistoryProps {
  currentUser: any;
  onViewMeeting: (meeting: Meeting) => void;
  onViewNotes: (meeting: Meeting) => void;
}

export function MeetingHistory({
  currentUser,
  onViewMeeting,
  onViewNotes
}: MeetingHistoryProps) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [filteredMeetings, setFilteredMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [projects, setProjects] = useState<Array<{ id: string; title: string }>>([]);

  useEffect(() => {
    loadMeetingHistory();
    loadProjects();
  }, []);

  useEffect(() => {
    filterMeetings();
  }, [meetings, searchQuery, statusFilter, dateFilter, projectFilter]);

  const loadMeetingHistory = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/meetings?history=true');
      if (response.ok) {
        const data = await response.json();
        setMeetings(data);
      } else {
        toast.error('Failed to load meeting history');
      }
    } catch (error) {
      console.error('Error loading meeting history:', error);
      toast.error('Failed to load meeting history');
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await fetch('/api/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data.map((p: any) => ({ id: p.id, title: p.title })));
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const filterMeetings = () => {
    let filtered = [...meetings];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(meeting =>
        meeting.title.toLowerCase().includes(query) ||
        meeting.description?.toLowerCase().includes(query) ||
        meeting.organizer.firstName.toLowerCase().includes(query) ||
        meeting.organizer.lastName.toLowerCase().includes(query) ||
        meeting.participants.some(p => 
          p.user.firstName.toLowerCase().includes(query) ||
          p.user.lastName.toLowerCase().includes(query)
        )
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(meeting => meeting.status === statusFilter);
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          filtered = filtered.filter(meeting => {
            const meetingDate = new Date(meeting.scheduledAt);
            meetingDate.setHours(0, 0, 0, 0);
            return meetingDate.getTime() === filterDate.getTime();
          });
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          filtered = filtered.filter(meeting => 
            new Date(meeting.scheduledAt) >= filterDate
          );
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          filtered = filtered.filter(meeting => 
            new Date(meeting.scheduledAt) >= filterDate
          );
          break;
        case 'quarter':
          filterDate.setMonth(now.getMonth() - 3);
          filtered = filtered.filter(meeting => 
            new Date(meeting.scheduledAt) >= filterDate
          );
          break;
      }
    }

    // Project filter
    if (projectFilter !== 'all') {
      filtered = filtered.filter(meeting => meeting.project?.id === projectFilter);
    }

    // Sort by date (most recent first)
    filtered.sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

    setFilteredMeetings(filtered);
  };

  const exportMeetingData = async (meeting: Meeting) => {
    try {
      const response = await fetch(`/api/meetings/${meeting.id}/export`);
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `meeting-${meeting.title.replace(/\s+/g, '-')}-${new Date(meeting.scheduledAt).toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('Meeting data exported');
      } else {
        toast.error('Failed to export meeting data');
      }
    } catch (error) {
      console.error('Error exporting meeting:', error);
      toast.error('Failed to export meeting data');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'RESCHEDULED':
        return 'bg-yellow-100 text-yellow-800';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Meeting History</h2>
          <p className="text-gray-600">
            {filteredMeetings.length} of {meetings.length} meetings
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search meetings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
                <SelectItem value="RESCHEDULED">Rescheduled</SelectItem>
                <SelectItem value="SCHEDULED">Scheduled</SelectItem>
              </SelectContent>
            </Select>

            {/* Date Filter */}
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All dates" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">Past week</SelectItem>
                <SelectItem value="month">Past month</SelectItem>
                <SelectItem value="quarter">Past quarter</SelectItem>
              </SelectContent>
            </Select>

            {/* Project Filter */}
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map(project => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Meeting List */}
      <div className="space-y-4">
        {filteredMeetings.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
              <p className="text-gray-600">
                {searchQuery || statusFilter !== 'all' || dateFilter !== 'all' || projectFilter !== 'all'
                  ? 'Try adjusting your filters to see more results.'
                  : 'You haven\'t had any meetings yet.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredMeetings.map(meeting => (
            <Card key={meeting.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold">{meeting.title}</h3>
                      <Badge className={cn('text-xs', getStatusColor(meeting.status))}>
                        {meeting.status.toLowerCase().replace('_', ' ')}
                      </Badge>
                      {meeting.project && (
                        <Badge variant="outline" className="text-xs">
                          {meeting.project.title}
                        </Badge>
                      )}
                    </div>

                    {meeting.description && (
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {meeting.description}
                      </p>
                    )}

                    <div className="flex items-center space-x-6 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(meeting.scheduledAt)}
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {formatTime(meeting.scheduledAt)} ({meeting.duration}m)
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        {meeting.participants.length} participants
                      </div>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {meeting.organizer.firstName} {meeting.organizer.lastName}
                      </div>
                    </div>

                    {meeting.location && (
                      <div className="text-sm text-gray-600 mt-2">
                        📍 {meeting.location}
                      </div>
                    )}

                    <div className="flex items-center space-x-4 mt-3">
                      {meeting.notes && (
                        <div className="flex items-center text-xs text-gray-500">
                          <FileText className="h-3 w-3 mr-1" />
                          Has notes
                        </div>
                      )}
                      {meeting.hasActionItems && (
                        <div className="flex items-center text-xs text-gray-500">
                          <CheckSquare className="h-3 w-3 mr-1" />
                          {meeting.actionItemsCount} action items
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedMeeting(meeting);
                        setShowDetails(true);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onViewMeeting(meeting)}>
                          <Calendar className="h-4 w-4 mr-2" />
                          View in Calendar
                        </DropdownMenuItem>
                        {meeting.notes && (
                          <DropdownMenuItem onClick={() => onViewNotes(meeting)}>
                            <FileText className="h-4 w-4 mr-2" />
                            View Notes
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => exportMeetingData(meeting)}>
                          <Download className="h-4 w-4 mr-2" />
                          Export Data
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Meeting Details Modal */}
      {selectedMeeting && (
        <Dialog open={showDetails} onOpenChange={setShowDetails}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedMeeting.title}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-sm text-gray-700">Date & Time</h4>
                  <p className="text-sm">
                    {formatDate(selectedMeeting.scheduledAt)} at {formatTime(selectedMeeting.scheduledAt)}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-700">Duration</h4>
                  <p className="text-sm">{selectedMeeting.duration} minutes</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-700">Status</h4>
                  <Badge className={cn('text-xs', getStatusColor(selectedMeeting.status))}>
                    {selectedMeeting.status.toLowerCase().replace('_', ' ')}
                  </Badge>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-700">Organizer</h4>
                  <p className="text-sm">
                    {selectedMeeting.organizer.firstName} {selectedMeeting.organizer.lastName}
                  </p>
                </div>
              </div>

              {selectedMeeting.description && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Description</h4>
                  <p className="text-sm text-gray-600">{selectedMeeting.description}</p>
                </div>
              )}

              {selectedMeeting.location && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Location</h4>
                  <p className="text-sm text-gray-600">{selectedMeeting.location}</p>
                </div>
              )}

              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2">
                  Participants ({selectedMeeting.participants.length})
                </h4>
                <div className="space-y-1">
                  {selectedMeeting.participants.map(participant => (
                    <div key={participant.user.id} className="text-sm text-gray-600">
                      {participant.user.firstName} {participant.user.lastName}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowDetails(false)}>
                  Close
                </Button>
                <Button onClick={() => onViewMeeting(selectedMeeting)}>
                  View in Calendar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}