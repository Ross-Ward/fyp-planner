'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Meeting {
  id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  participants: Array<{
    user: {
      firstName: string;
      lastName: string;
    };
    status: string;
  }>;
}

interface CalendarViewProps {
  meetings: Meeting[];
  onDateSelect: (date: Date) => void;
  onMeetingClick: (meeting: Meeting) => void;
  onNewMeeting: (date: Date) => void;
  view: 'month' | 'week' | 'day';
  onViewChange: (view: 'month' | 'week' | 'day') => void;
}

export function CalendarView({
  meetings,
  onDateSelect,
  onMeetingClick,
  onNewMeeting,
  view,
  onViewChange
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const today = new Date();
  
  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    
    if (view === 'month') {
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    } else if (view === 'week') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    } else {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    }
    
    setCurrentDate(newDate);
  };

  const formatDateHeader = () => {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long'
    };
    
    if (view === 'week') {
      const weekStart = getWeekStart(currentDate);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      
      return `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    } else if (view === 'day') {
      return currentDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    }
    
    return currentDate.toLocaleDateString('en-US', options);
  };

  const getWeekStart = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
  };

  const getMeetingsForDate = (date: Date) => {
    return meetings.filter(meeting => {
      const meetingDate = new Date(meeting.scheduledAt);
      return meetingDate.toDateString() === date.toDateString();
    });
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    onDateSelect(date);
  };

  const renderMonthView = () => {
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const startDate = getWeekStart(firstDay);
    const days = [];
    
    // Generate calendar days
    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      days.push(date);
    }

    return (
      <div className="grid grid-cols-7 gap-1">
        {/* Day headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
            {day}
          </div>
        ))}
        
        {/* Calendar days */}
        {days.map((date, index) => {
          const isCurrentMonth = date.getMonth() === currentDate.getMonth();
          const isToday = date.toDateString() === today.toDateString();
          const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();
          const dayMeetings = getMeetingsForDate(date);
          
          return (
            <div
              key={index}
              className={cn(
                "min-h-[100px] p-1 border border-gray-200 cursor-pointer hover:bg-gray-50",
                !isCurrentMonth && "text-gray-400 bg-gray-50",
                isToday && "bg-blue-50 border-blue-200",
                isSelected && "bg-blue-100 border-blue-300"
              )}
              onClick={() => handleDateClick(date)}
            >
              <div className="flex justify-between items-start mb-1">
                <span className={cn(
                  "text-sm",
                  isToday && "font-bold text-blue-600"
                )}>
                  {date.getDate()}
                </span>
                {dayMeetings.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {dayMeetings.length}
                  </Badge>
                )}
              </div>
              
              <div className="space-y-1">
                {dayMeetings.slice(0, 2).map(meeting => (
                  <div
                    key={meeting.id}
                    className={cn(
                      "text-xs p-1 rounded truncate cursor-pointer",
                      meeting.status === 'SCHEDULED' && "bg-blue-100 text-blue-800",
                      meeting.status === 'IN_PROGRESS' && "bg-green-100 text-green-800",
                      meeting.status === 'COMPLETED' && "bg-gray-100 text-gray-800",
                      meeting.status === 'CANCELLED' && "bg-red-100 text-red-800"
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMeetingClick(meeting);
                    }}
                  >
                    {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', { 
                      hour: 'numeric', 
                      minute: '2-digit' 
                    })} {meeting.title}
                  </div>
                ))}
                {dayMeetings.length > 2 && (
                  <div className="text-xs text-gray-500">
                    +{dayMeetings.length - 2} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderWeekView = () => {
    const weekStart = getWeekStart(currentDate);
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      days.push(date);
    }

    return (
      <div className="grid grid-cols-8 gap-1">
        {/* Time column header */}
        <div className="p-2"></div>
        
        {/* Day headers */}
        {days.map(date => {
          const isToday = date.toDateString() === today.toDateString();
          return (
            <div
              key={date.toISOString()}
              className={cn(
                "p-2 text-center border-b cursor-pointer hover:bg-gray-50",
                isToday && "bg-blue-50 text-blue-600 font-semibold"
              )}
              onClick={() => handleDateClick(date)}
            >
              <div className="text-sm font-medium">
                {date.toLocaleDateString('en-US', { weekday: 'short' })}
              </div>
              <div className={cn(
                "text-lg",
                isToday && "bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center mx-auto"
              )}>
                {date.getDate()}
              </div>
            </div>
          );
        })}
        
        {/* Time slots */}
        {Array.from({ length: 24 }, (_, hour) => (
          <React.Fragment key={hour}>
            <div className="p-2 text-xs text-gray-500 border-r">
              {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
            </div>
            {days.map(date => {
              const dayMeetings = getMeetingsForDate(date).filter(meeting => {
                const meetingHour = new Date(meeting.scheduledAt).getHours();
                return meetingHour === hour;
              });
              
              return (
                <div
                  key={`${date.toISOString()}-${hour}`}
                  className="min-h-[60px] p-1 border-b border-r hover:bg-gray-50 cursor-pointer"
                  onClick={() => {
                    const newDate = new Date(date);
                    newDate.setHours(hour, 0, 0, 0);
                    onNewMeeting(newDate);
                  }}
                >
                  {dayMeetings.map(meeting => (
                    <div
                      key={meeting.id}
                      className={cn(
                        "text-xs p-1 rounded mb-1 cursor-pointer",
                        meeting.status === 'SCHEDULED' && "bg-blue-100 text-blue-800",
                        meeting.status === 'IN_PROGRESS' && "bg-green-100 text-green-800",
                        meeting.status === 'COMPLETED' && "bg-gray-100 text-gray-800",
                        meeting.status === 'CANCELLED' && "bg-red-100 text-red-800"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        onMeetingClick(meeting);
                      }}
                    >
                      <div className="font-medium truncate">{meeting.title}</div>
                      <div className="text-xs opacity-75">
                        {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', { 
                          hour: 'numeric', 
                          minute: '2-digit' 
                        })} ({meeting.duration}m)
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    );
  };

  const renderDayView = () => {
    const dayMeetings = getMeetingsForDate(currentDate);
    
    return (
      <div className="grid grid-cols-2 gap-4">
        {/* Time slots */}
        <div className="space-y-1">
          {Array.from({ length: 24 }, (_, hour) => {
            const hourMeetings = dayMeetings.filter(meeting => {
              const meetingHour = new Date(meeting.scheduledAt).getHours();
              return meetingHour === hour;
            });
            
            return (
              <div
                key={hour}
                className="flex items-start min-h-[60px] p-2 border-b hover:bg-gray-50 cursor-pointer"
                onClick={() => {
                  const newDate = new Date(currentDate);
                  newDate.setHours(hour, 0, 0, 0);
                  onNewMeeting(newDate);
                }}
              >
                <div className="w-16 text-xs text-gray-500 mr-4">
                  {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                </div>
                <div className="flex-1 space-y-1">
                  {hourMeetings.map(meeting => (
                    <div
                      key={meeting.id}
                      className={cn(
                        "p-2 rounded cursor-pointer",
                        meeting.status === 'SCHEDULED' && "bg-blue-100 text-blue-800",
                        meeting.status === 'IN_PROGRESS' && "bg-green-100 text-green-800",
                        meeting.status === 'COMPLETED' && "bg-gray-100 text-gray-800",
                        meeting.status === 'CANCELLED' && "bg-red-100 text-red-800"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        onMeetingClick(meeting);
                      }}
                    >
                      <div className="font-medium">{meeting.title}</div>
                      <div className="text-sm opacity-75">
                        {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', { 
                          hour: 'numeric', 
                          minute: '2-digit' 
                        })} - {new Date(new Date(meeting.scheduledAt).getTime() + meeting.duration * 60000).toLocaleTimeString('en-US', { 
                          hour: 'numeric', 
                          minute: '2-digit' 
                        })}
                      </div>
                      <div className="text-xs opacity-60">
                        {meeting.participants.length} participant{meeting.participants.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Meeting details sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Today's Meetings</CardTitle>
            </CardHeader>
            <CardContent>
              {dayMeetings.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No meetings scheduled</p>
              ) : (
                <div className="space-y-3">
                  {dayMeetings.map(meeting => (
                    <div
                      key={meeting.id}
                      className="p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                      onClick={() => onMeetingClick(meeting)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium">{meeting.title}</h4>
                        <Badge
                          variant={
                            meeting.status === 'SCHEDULED' ? 'default' :
                            meeting.status === 'IN_PROGRESS' ? 'secondary' :
                            meeting.status === 'COMPLETED' ? 'outline' : 'destructive'
                          }
                        >
                          {meeting.status.toLowerCase().replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                        {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', { 
                          hour: 'numeric', 
                          minute: '2-digit' 
                        })} ({meeting.duration} minutes)
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {meeting.participants.map(p => `${p.user.firstName} ${p.user.lastName}`).join(', ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateDate('prev')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentDate(new Date())}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateDate('next')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <h2 className="text-xl font-semibold">{formatDateHeader()}</h2>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="flex border rounded-lg">
              {(['month', 'week', 'day'] as const).map((viewType) => (
                <Button
                  key={viewType}
                  variant={view === viewType ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => onViewChange(viewType)}
                  className="rounded-none first:rounded-l-lg last:rounded-r-lg"
                >
                  {viewType.charAt(0).toUpperCase() + viewType.slice(1)}
                </Button>
              ))}
            </div>
            <Button
              onClick={() => onNewMeeting(selectedDate || new Date())}
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Meeting
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {view === 'month' && renderMonthView()}
        {view === 'week' && renderWeekView()}
        {view === 'day' && renderDayView()}
      </CardContent>
    </Card>
  );
}