'use client';

import React, { useState, useEffect } from 'react';
import { Bell, Clock, Calendar, X, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

interface Meeting {
  id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  location?: string;
  meetingUrl?: string;
  participants: Array<{
    user: {
      firstName: string;
      lastName: string;
    };
  }>;
}

interface ReminderSettings {
  enabled: boolean;
  emailReminders: boolean;
  pushReminders: boolean;
  reminderTimes: number[]; // minutes before meeting
  autoJoin: boolean;
}

interface MeetingRemindersProps {
  meetings: Meeting[];
  onUpdateSettings: (settings: ReminderSettings) => Promise<void>;
  currentSettings: ReminderSettings;
}

export function MeetingReminders({
  meetings,
  onUpdateSettings,
  currentSettings
}: MeetingRemindersProps) {
  const [upcomingMeetings, setUpcomingMeetings] = useState<Meeting[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<ReminderSettings>(currentSettings);
  const [dismissedReminders, setDismissedReminders] = useState<Set<string>>(new Set());

  useEffect(() => {
    const now = new Date();
    const nextHour = new Date(now.getTime() + 60 * 60 * 1000); // Next hour
    
    const upcoming = meetings.filter(meeting => {
      const meetingTime = new Date(meeting.scheduledAt);
      return meetingTime > now && meetingTime <= nextHour;
    }).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

    setUpcomingMeetings(upcoming);
  }, [meetings]);

  useEffect(() => {
    // Set up reminder notifications
    if (!settings.enabled) return;

    const checkReminders = () => {
      const now = new Date();
      
      meetings.forEach(meeting => {
        const meetingTime = new Date(meeting.scheduledAt);
        const timeDiff = meetingTime.getTime() - now.getTime();
        const minutesUntil = Math.floor(timeDiff / (1000 * 60));

        settings.reminderTimes.forEach(reminderMinutes => {
          if (minutesUntil === reminderMinutes && !dismissedReminders.has(`${meeting.id}-${reminderMinutes}`)) {
            showReminderNotification(meeting, reminderMinutes);
          }
        });

        // Auto-join reminder (1 minute before)
        if (settings.autoJoin && minutesUntil === 1 && meeting.meetingUrl) {
          showAutoJoinNotification(meeting);
        }
      });
    };

    const interval = setInterval(checkReminders, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [meetings, settings, dismissedReminders]);

  const showReminderNotification = (meeting: Meeting, minutesUntil: number) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(`Meeting in ${minutesUntil} minutes`, {
        body: `${meeting.title} starts at ${new Date(meeting.scheduledAt).toLocaleTimeString()}`,
        icon: '/favicon.ico',
        tag: `meeting-${meeting.id}-${minutesUntil}`
      });

      notification.onclick = () => {
        window.focus();
        // Navigate to meeting or calendar
        notification.close();
      };
    }

    // Also show in-app notification
    toast.info(`Meeting "${meeting.title}" starts in ${minutesUntil} minutes`, {
      duration: 10000,
      action: meeting.meetingUrl ? {
        label: 'Join Now',
        onClick: () => window.open(meeting.meetingUrl, '_blank')
      } : undefined
    });
  };

  const showAutoJoinNotification = (meeting: Meeting) => {
    toast.info(`Meeting "${meeting.title}" starts in 1 minute`, {
      duration: 15000,
      action: {
        label: 'Join Meeting',
        onClick: () => window.open(meeting.meetingUrl!, '_blank')
      }
    });
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        toast.success('Notifications enabled');
      } else {
        toast.error('Notifications permission denied');
      }
    }
  };

  const handleSettingsUpdate = async () => {
    try {
      await onUpdateSettings(settings);
      toast.success('Reminder settings updated');
      setShowSettings(false);
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  const dismissReminder = (meetingId: string, reminderTime: number) => {
    setDismissedReminders(prev => new Set(prev).add(`${meetingId}-${reminderTime}`));
  };

  const formatTimeUntil = (scheduledAt: string) => {
    const now = new Date();
    const meetingTime = new Date(scheduledAt);
    const diffMs = meetingTime.getTime() - now.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));

    if (diffMinutes < 1) {
      return 'Starting now';
    } else if (diffMinutes < 60) {
      return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''}`;
    } else {
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;
      return `${hours}h ${minutes}m`;
    }
  };

  return (
    <>
      {/* Upcoming Meetings Alert */}
      {upcomingMeetings.length > 0 && settings.enabled && (
        <Card className="border-blue-200 bg-blue-50 mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center text-blue-800">
              <Bell className="h-5 w-5 mr-2" />
              Upcoming Meetings
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings(true)}
                className="ml-auto"
              >
                <Settings className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingMeetings.map(meeting => (
                <div
                  key={meeting.id}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border"
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{meeting.title}</h4>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit'
                        })}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        In {formatTimeUntil(meeting.scheduledAt)}
                      </div>
                    </div>
                    {meeting.location && (
                      <div className="text-xs text-gray-500 mt-1">
                        📍 {meeting.location}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline">
                      {meeting.participants.length} participant{meeting.participants.length !== 1 ? 's' : ''}
                    </Badge>
                    {meeting.meetingUrl && (
                      <Button
                        size="sm"
                        onClick={() => window.open(meeting.meetingUrl, '_blank')}
                      >
                        Join
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => dismissReminder(meeting.id, 0)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Meeting Reminder Settings</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Enable/Disable Reminders */}
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">Enable Reminders</h4>
                <p className="text-sm text-gray-600">Get notified before meetings start</p>
              </div>
              <Switch
                checked={settings.enabled}
                onCheckedChange={(checked) => 
                  setSettings(prev => ({ ...prev, enabled: checked }))
                }
              />
            </div>

            {settings.enabled && (
              <>
                {/* Notification Types */}
                <div className="space-y-3">
                  <h4 className="font-medium">Notification Types</h4>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Browser notifications</span>
                    <Switch
                      checked={settings.pushReminders}
                      onCheckedChange={(checked) => {
                        setSettings(prev => ({ ...prev, pushReminders: checked }));
                        if (checked) {
                          requestNotificationPermission();
                        }
                      }}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Email reminders</span>
                    <Switch
                      checked={settings.emailReminders}
                      onCheckedChange={(checked) => 
                        setSettings(prev => ({ ...prev, emailReminders: checked }))
                      }
                    />
                  </div>
                </div>

                {/* Reminder Times */}
                <div>
                  <h4 className="font-medium mb-2">Reminder Times</h4>
                  <div className="space-y-2">
                    {[5, 15, 30, 60].map(minutes => (
                      <div key={minutes} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={`reminder-${minutes}`}
                          checked={settings.reminderTimes.includes(minutes)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSettings(prev => ({
                                ...prev,
                                reminderTimes: [...prev.reminderTimes, minutes].sort((a, b) => a - b)
                              }));
                            } else {
                              setSettings(prev => ({
                                ...prev,
                                reminderTimes: prev.reminderTimes.filter(t => t !== minutes)
                              }));
                            }
                          }}
                          className="rounded"
                        />
                        <label htmlFor={`reminder-${minutes}`} className="text-sm">
                          {minutes < 60 ? `${minutes} minutes` : `${minutes / 60} hour`} before
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Auto-join */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium">Auto-join prompt</span>
                    <p className="text-xs text-gray-600">Show join button 1 minute before online meetings</p>
                  </div>
                  <Switch
                    checked={settings.autoJoin}
                    onCheckedChange={(checked) => 
                      setSettings(prev => ({ ...prev, autoJoin: checked }))
                    }
                  />
                </div>
              </>
            )}

            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setShowSettings(false)}>
                Cancel
              </Button>
              <Button onClick={handleSettingsUpdate}>
                Save Settings
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}