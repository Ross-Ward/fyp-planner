'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { CalendarView } from '@/components/calendar/calendar-view';
import { MeetingScheduler } from '@/components/calendar/meeting-scheduler';
import { MeetingDetails } from '@/components/calendar/meeting-details';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Users, MapPin } from 'lucide-react';
import { toast } from 'sonner';

interface Meeting {
  id: string;
  title: string;
  description?: string;
  scheduledAt: string;
  duration: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  location?: string;
  meetingUrl?: string;
  agenda?: string[];
  notes?: string;
  organizer: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  project?: {
    id: string;
    title: string;
    student: {
      user: {
        id: string;
        firstName: string;
        lastName: string;
      };
    };
    lecturer: {
      user: {
        id: string;
        firstName: string;
        lastName: string;
      };
    };
  };
  participants: Array<{
    id: string;
    userId: string;
    status: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      role: string;
    };
  }>;
}

interface Project {
  id: string;
  title: string;
  student: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      role: 'STUDENT' | 'LECTURER' | 'ADMIN';
    };
  };
  lecturer: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      role: 'STUDENT' | 'LECTURER' | 'ADMIN';
    };
  };
}

export default function CalendarPage() {
  const { data: session } = useSession();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [isSchedulerOpen, setIsSchedulerOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [schedulerDate, setSchedulerDate] = useState<Date | null>(null);

  useEffect(() => {
    if (session?.user) {
      loadMeetings();
      loadProjects();
    }
  }, [session]);

  const loadMeetings = async () => {
    try {
      const response = await fetch('/api/meetings');
      if (response.ok) {
        const data = await response.json();
        setMeetings(data);
      } else {
        toast.error('Failed to load meetings');
      }
    } catch (error) {
      console.error('Error loading meetings:', error);
      toast.error('Failed to load meetings');
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await fetch('/api/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
  };

  const handleMeetingClick = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setIsDetailsOpen(true);
  };

  const handleNewMeeting = (date: Date) => {
    setSchedulerDate(date);
    setSelectedMeeting(null);
    setIsSchedulerOpen(true);
  };

  const handleEditMeeting = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setIsSchedulerOpen(true);
    setIsDetailsOpen(false);
  };

  const handleScheduleMeeting = async (meetingData: any) => {
    try {
      const url = meetingData.id ? `/api/meetings/${meetingData.id}` : '/api/meetings';
      const method = meetingData.id ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meetingData),
      });

      if (response.ok) {
        toast.success(meetingData.id ? 'Meeting updated successfully' : 'Meeting scheduled successfully');
        await loadMeetings();
        setIsSchedulerOpen(false);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to schedule meeting');
      }
    } catch (error) {
      console.error('Error scheduling meeting:', error);
      toast.error('Failed to schedule meeting');
    }
  };

  const handleDeleteMeeting = async (meetingId: string) => {
    try {
      const response = await fetch(`/api/meetings/${meetingId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Meeting deleted successfully');
        await loadMeetings();
        setIsDetailsOpen(false);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete meeting');
      }
    } catch (error) {
      console.error('Error deleting meeting:', error);
      toast.error('Failed to delete meeting');
    }
  };

  const getUpcomingMeetings = () => {
    const now = new Date();
    return meetings
      .filter(meeting => 
        new Date(meeting.scheduledAt) > now && 
        meeting.status === 'SCHEDULED'
      )
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
      .slice(0, 5);
  };

  const getTodaysMeetings = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return meetings.filter(meeting => {
      const meetingDate = new Date(meeting.scheduledAt);
      return meetingDate >= today && meetingDate < tomorrow;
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Calendar</h1>
          <p className="text-gray-600">Manage your meetings and schedule</p>
        </div>
        <Button onClick={() => handleNewMeeting(new Date())}>
          <Calendar className="h-4 w-4 mr-2" />
          New Meeting
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Calendar */}
        <div className="lg:col-span-3">
          <CalendarView
            meetings={meetings}
            onDateSelect={handleDateSelect}
            onMeetingClick={handleMeetingClick}
            onNewMeeting={handleNewMeeting}
            view={view}
            onViewChange={setView}
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Today's Meetings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                Today's Meetings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {getTodaysMeetings().length === 0 ? (
                <p className="text-gray-500 text-center py-4">No meetings today</p>
              ) : (
                <div className="space-y-3">
                  {getTodaysMeetings().map(meeting => (
                    <div
                      key={meeting.id}
                      className="p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                      onClick={() => handleMeetingClick(meeting)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-sm">{meeting.title}</h4>
                        <Badge
                          variant={
                            meeting.status === 'SCHEDULED' ? 'default' :
                            meeting.status === 'IN_PROGRESS' ? 'secondary' :
                            meeting.status === 'COMPLETED' ? 'outline' : 'destructive'
                          }
                          className="text-xs"
                        >
                          {meeting.status.toLowerCase().replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="text-xs text-gray-600">
                        {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', { 
                          hour: 'numeric', 
                          minute: '2-digit' 
                        })} ({meeting.duration}m)
                      </div>
                      {meeting.location && (
                        <div className="text-xs text-gray-500 flex items-center mt-1">
                          <MapPin className="h-3 w-3 mr-1" />
                          {meeting.location}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Meetings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Upcoming Meetings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {getUpcomingMeetings().length === 0 ? (
                <p className="text-gray-500 text-center py-4">No upcoming meetings</p>
              ) : (
                <div className="space-y-3">
                  {getUpcomingMeetings().map(meeting => (
                    <div
                      key={meeting.id}
                      className="p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                      onClick={() => handleMeetingClick(meeting)}
                    >
                      <h4 className="font-medium text-sm mb-1">{meeting.title}</h4>
                      <div className="text-xs text-gray-600">
                        {new Date(meeting.scheduledAt).toLocaleDateString('en-US', { 
                          weekday: 'short',
                          month: 'short', 
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit'
                        })}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {meeting.participants.length} participant{meeting.participants.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Meetings</span>
                  <span className="font-medium">{meetings.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">This Week</span>
                  <span className="font-medium">
                    {meetings.filter(m => {
                      const meetingDate = new Date(m.scheduledAt);
                      const now = new Date();
                      const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
                      const weekEnd = new Date(weekStart);
                      weekEnd.setDate(weekEnd.getDate() + 7);
                      return meetingDate >= weekStart && meetingDate < weekEnd;
                    }).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Completed</span>
                  <span className="font-medium">
                    {meetings.filter(m => m.status === 'COMPLETED').length}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Meeting Scheduler Modal */}
      <MeetingScheduler
        isOpen={isSchedulerOpen}
        onClose={() => setIsSchedulerOpen(false)}
        onSchedule={handleScheduleMeeting}
        selectedDate={schedulerDate}
        projects={projects}
        currentUser={session?.user as any}
        existingMeeting={selectedMeeting}
      />

      {/* Meeting Details Modal */}
      {selectedMeeting && (
        <MeetingDetails
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          meeting={selectedMeeting}
          onEdit={handleEditMeeting}
          onDelete={handleDeleteMeeting}
          currentUser={session?.user as any}
        />
      )}
    </div>
  );
}