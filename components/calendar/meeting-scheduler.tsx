'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Users, MapPin, Repeat, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'STUDENT' | 'LECTURER' | 'ADMIN';
  avatar?: string;
}

interface Project {
  id: string;
  title: string;
  student: {
    user: User;
  };
  lecturer: {
    user: User;
  };
}

interface MeetingSchedulerProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (meetingData: any) => Promise<void>;
  selectedDate?: Date;
  projects: Project[];
  currentUser: User;
  existingMeeting?: any;
}

interface RecurrenceRule {
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  interval: number;
  endDate?: Date;
  count?: number;
}

export function MeetingScheduler({
  isOpen,
  onClose,
  onSchedule,
  selectedDate,
  projects,
  currentUser,
  existingMeeting
}: MeetingSchedulerProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    scheduledAt: '',
    duration: 60,
    projectId: '',
    location: '',
    meetingUrl: '',
    agenda: [] as string[],
    participants: [] as string[],
    isRecurring: false,
    recurrence: null as RecurrenceRule | null,
    reminders: [15] as number[], // minutes before meeting
  });

  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [availabilityConflicts, setAvailabilityConflicts] = useState<string[]>([]);
  const [newAgendaItem, setNewAgendaItem] = useState('');

  useEffect(() => {
    if (selectedDate) {
      const dateTime = new Date(selectedDate);
      // Round to next 15-minute interval
      const minutes = dateTime.getMinutes();
      const roundedMinutes = Math.ceil(minutes / 15) * 15;
      dateTime.setMinutes(roundedMinutes, 0, 0);
      
      setFormData(prev => ({
        ...prev,
        scheduledAt: dateTime.toISOString().slice(0, 16)
      }));
    }
  }, [selectedDate]);

  useEffect(() => {
    if (existingMeeting) {
      setFormData({
        title: existingMeeting.title,
        description: existingMeeting.description || '',
        scheduledAt: new Date(existingMeeting.scheduledAt).toISOString().slice(0, 16),
        duration: existingMeeting.duration,
        projectId: existingMeeting.projectId || '',
        location: existingMeeting.location || '',
        meetingUrl: existingMeeting.meetingUrl || '',
        agenda: existingMeeting.agenda || [],
        participants: existingMeeting.participants?.map((p: any) => p.userId) || [],
        isRecurring: false,
        recurrence: null,
        reminders: [15],
      });
    }
  }, [existingMeeting]);

  useEffect(() => {
    // Load available users based on selected project
    if (formData.projectId) {
      const project = projects.find(p => p.id === formData.projectId);
      if (project) {
        const users = [project.student.user, project.lecturer.user];
        setAvailableUsers(users);
        setFormData(prev => ({
          ...prev,
          participants: users.map(u => u.id)
        }));
      }
    } else {
      // Load all users for general meetings
      setAvailableUsers([]);
    }
  }, [formData.projectId, projects]);

  const checkAvailability = async () => {
    if (!formData.scheduledAt || formData.participants.length === 0) return;

    setIsCheckingAvailability(true);
    try {
      const response = await fetch('/api/meetings/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participants: formData.participants,
          scheduledAt: formData.scheduledAt,
          duration: formData.duration,
          excludeMeetingId: existingMeeting?.id
        })
      });

      const data = await response.json();
      setAvailabilityConflicts(data.conflicts || []);
    } catch (error) {
      console.error('Error checking availability:', error);
    } finally {
      setIsCheckingAvailability(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(checkAvailability, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.scheduledAt, formData.duration, formData.participants]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await onSchedule({
        ...formData,
        scheduledAt: new Date(formData.scheduledAt).toISOString(),
        id: existingMeeting?.id
      });
      onClose();
      resetForm();
    } catch (error) {
      console.error('Error scheduling meeting:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      scheduledAt: '',
      duration: 60,
      projectId: '',
      location: '',
      meetingUrl: '',
      agenda: [],
      participants: [],
      isRecurring: false,
      recurrence: null,
      reminders: [15],
    });
    setNewAgendaItem('');
    setAvailabilityConflicts([]);
  };

  const addAgendaItem = () => {
    if (newAgendaItem.trim()) {
      setFormData(prev => ({
        ...prev,
        agenda: [...prev.agenda, newAgendaItem.trim()]
      }));
      setNewAgendaItem('');
    }
  };

  const removeAgendaItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      agenda: prev.agenda.filter((_, i) => i !== index)
    }));
  };

  const toggleParticipant = (userId: string) => {
    setFormData(prev => ({
      ...prev,
      participants: prev.participants.includes(userId)
        ? prev.participants.filter(id => id !== userId)
        : [...prev.participants, userId]
    }));
  };

  const generateMeetingUrl = () => {
    // Generate a unique meeting URL (in real app, integrate with Zoom/Teams)
    const meetingId = Math.random().toString(36).substring(2, 15);
    setFormData(prev => ({
      ...prev,
      meetingUrl: `https://meet.fypplanner.com/room/${meetingId}`
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingMeeting ? 'Edit Meeting' : 'Schedule New Meeting'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Meeting Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter meeting title"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Meeting description or objectives"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="project">Related Project</Label>
              <Select
                value={formData.projectId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, projectId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a project (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No specific project</SelectItem>
                  {projects.map(project => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.title} - {project.student.user.firstName} {project.student.user.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="scheduledAt">Date & Time *</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={formData.scheduledAt}
                onChange={(e) => setFormData(prev => ({ ...prev, scheduledAt: e.target.value }))}
                required
              />
            </div>

            <div>
              <Label htmlFor="duration">Duration (minutes) *</Label>
              <Select
                value={formData.duration.toString()}
                onValueChange={(value) => setFormData(prev => ({ ...prev, duration: parseInt(value) }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">1 hour</SelectItem>
                  <SelectItem value="90">1.5 hours</SelectItem>
                  <SelectItem value="120">2 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Location and Meeting URL */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                placeholder="Physical location or 'Online'"
              />
            </div>

            <div>
              <Label htmlFor="meetingUrl">Meeting URL</Label>
              <div className="flex space-x-2">
                <Input
                  id="meetingUrl"
                  value={formData.meetingUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, meetingUrl: e.target.value }))}
                  placeholder="Video call link"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={generateMeetingUrl}
                >
                  Generate
                </Button>
              </div>
            </div>
          </div>

          {/* Participants */}
          <div>
            <Label>Participants</Label>
            <div className="mt-2 space-y-2">
              {availableUsers.map(user => (
                <div key={user.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`participant-${user.id}`}
                    checked={formData.participants.includes(user.id)}
                    onCheckedChange={() => toggleParticipant(user.id)}
                  />
                  <Label htmlFor={`participant-${user.id}`} className="flex items-center space-x-2">
                    <span>{user.firstName} {user.lastName}</span>
                    <Badge variant="outline">{user.role.toLowerCase()}</Badge>
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Availability Check */}
          {availabilityConflicts.length > 0 && (
            <Card className="border-orange-200 bg-orange-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-orange-800">Scheduling Conflicts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-orange-700">
                  The following participants have conflicts:
                  <ul className="list-disc list-inside mt-1">
                    {availabilityConflicts.map((conflict, index) => (
                      <li key={index}>{conflict}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Agenda */}
          <div>
            <Label>Agenda</Label>
            <div className="mt-2 space-y-2">
              {formData.agenda.map((item, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <span className="flex-1 text-sm">{index + 1}. {item}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeAgendaItem(index)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <div className="flex space-x-2">
                <Input
                  value={newAgendaItem}
                  onChange={(e) => setNewAgendaItem(e.target.value)}
                  placeholder="Add agenda item"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAgendaItem())}
                />
                <Button type="button" onClick={addAgendaItem}>
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Recurring Meeting */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isRecurring"
                checked={formData.isRecurring}
                onCheckedChange={(checked) => setFormData(prev => ({ 
                  ...prev, 
                  isRecurring: checked as boolean,
                  recurrence: checked ? { frequency: 'WEEKLY', interval: 1 } : null
                }))}
              />
              <Label htmlFor="isRecurring">Recurring Meeting</Label>
            </div>

            {formData.isRecurring && (
              <div className="grid grid-cols-2 gap-4 pl-6">
                <div>
                  <Label>Frequency</Label>
                  <Select
                    value={formData.recurrence?.frequency || 'WEEKLY'}
                    onValueChange={(value) => setFormData(prev => ({
                      ...prev,
                      recurrence: prev.recurrence ? { ...prev.recurrence, frequency: value as any } : null
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DAILY">Daily</SelectItem>
                      <SelectItem value="WEEKLY">Weekly</SelectItem>
                      <SelectItem value="MONTHLY">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Interval</Label>
                  <Input
                    type="number"
                    min="1"
                    value={formData.recurrence?.interval || 1}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      recurrence: prev.recurrence ? { 
                        ...prev.recurrence, 
                        interval: parseInt(e.target.value) 
                      } : null
                    }))}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Reminders */}
          <div>
            <Label>Reminders</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {[5, 15, 30, 60, 1440].map(minutes => (
                <div key={minutes} className="flex items-center space-x-2">
                  <Checkbox
                    id={`reminder-${minutes}`}
                    checked={formData.reminders.includes(minutes)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setFormData(prev => ({
                          ...prev,
                          reminders: [...prev.reminders, minutes]
                        }));
                      } else {
                        setFormData(prev => ({
                          ...prev,
                          reminders: prev.reminders.filter(r => r !== minutes)
                        }));
                      }
                    }}
                  />
                  <Label htmlFor={`reminder-${minutes}`} className="text-sm">
                    {minutes < 60 ? `${minutes}m` : minutes === 60 ? '1h' : '1d'} before
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={!formData.title || !formData.scheduledAt || isCheckingAvailability}
            >
              {existingMeeting ? 'Update Meeting' : 'Schedule Meeting'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}