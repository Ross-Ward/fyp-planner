'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Users, MapPin, FileText, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'STUDENT' | 'LECTURER' | 'ADMIN';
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

interface MeetingRequestFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (requestData: any) => Promise<void>;
  currentUser: User;
  projects: Project[];
  recipientId?: string; // If requesting meeting with specific person
}

export function MeetingRequestForm({
  isOpen,
  onClose,
  onSubmit,
  currentUser,
  projects,
  recipientId
}: MeetingRequestFormProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    projectId: '',
    preferredDates: ['', '', ''], // Up to 3 preferred time slots
    duration: 60,
    location: '',
    meetingType: 'in-person', // 'in-person', 'online', 'hybrid'
    priority: 'medium', // 'low', 'medium', 'high', 'urgent'
    agenda: [] as string[],
    additionalNotes: '',
    recipientId: recipientId || ''
  });

  const [newAgendaItem, setNewAgendaItem] = useState('');
  const [availableRecipients, setAvailableRecipients] = useState<User[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Load available recipients based on user role and projects
    const recipients: User[] = [];
    
    if (currentUser.role === 'STUDENT') {
      // Students can request meetings with their supervisors
      projects.forEach(project => {
        if (project.student.user.id === currentUser.id) {
          recipients.push(project.lecturer.user);
        }
      });
    } else if (currentUser.role === 'LECTURER') {
      // Lecturers can request meetings with their students
      projects.forEach(project => {
        if (project.lecturer.user.id === currentUser.id) {
          recipients.push(project.student.user);
        }
      });
    }

    // Remove duplicates
    const uniqueRecipients = recipients.filter((recipient, index, self) =>
      index === self.findIndex(r => r.id === recipient.id)
    );

    setAvailableRecipients(uniqueRecipients);

    // Set default recipient if provided
    if (recipientId) {
      setFormData(prev => ({ ...prev, recipientId }));
    }
  }, [currentUser, projects, recipientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.recipientId || !formData.preferredDates[0]) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        ...formData,
        preferredDates: formData.preferredDates.filter(date => date !== ''),
        requesterId: currentUser.id
      });
      
      resetForm();
      onClose();
      toast.success('Meeting request sent successfully');
    } catch (error) {
      console.error('Error submitting meeting request:', error);
      toast.error('Failed to send meeting request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      projectId: '',
      preferredDates: ['', '', ''],
      duration: 60,
      location: '',
      meetingType: 'in-person',
      priority: 'medium',
      agenda: [],
      additionalNotes: '',
      recipientId: recipientId || ''
    });
    setNewAgendaItem('');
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

  const updatePreferredDate = (index: number, value: string) => {
    const newDates = [...formData.preferredDates];
    newDates[index] = value;
    setFormData(prev => ({ ...prev, preferredDates: newDates }));
  };

  const getRecipientName = (recipientId: string) => {
    const recipient = availableRecipients.find(r => r.id === recipientId);
    return recipient ? `${recipient.firstName} ${recipient.lastName}` : '';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'medium':
        return 'bg-blue-100 text-blue-800';
      case 'low':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Request Meeting</DialogTitle>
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
                placeholder="Brief description of the meeting purpose"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="recipient">Request Meeting With *</Label>
                <Select
                  value={formData.recipientId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, recipientId: value }))}
                  disabled={!!recipientId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select recipient" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableRecipients.map(recipient => (
                      <SelectItem key={recipient.id} value={recipient.id}>
                        {recipient.firstName} {recipient.lastName} ({recipient.role.toLowerCase()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="project">Related Project</Label>
                <Select
                  value={formData.projectId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, projectId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No specific project</SelectItem>
                    {projects.map(project => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Preferred Times */}
          <div>
            <Label>Preferred Meeting Times *</Label>
            <p className="text-sm text-gray-600 mb-3">
              Provide up to 3 preferred time slots. The recipient will choose one.
            </p>
            <div className="space-y-2">
              {formData.preferredDates.map((date, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <span className="text-sm font-medium w-16">
                    Option {index + 1}:
                  </span>
                  <Input
                    type="datetime-local"
                    value={date}
                    onChange={(e) => updatePreferredDate(index, e.target.value)}
                    required={index === 0}
                    className="flex-1"
                  />
                  {index === 0 && <span className="text-red-500 text-sm">*</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Meeting Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="duration">Duration (minutes)</Label>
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

            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}
              >
                <SelectTrigger>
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="meetingType">Meeting Type</Label>
              <Select
                value={formData.meetingType}
                onValueChange={(value) => setFormData(prev => ({ ...prev, meetingType: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in-person">In-Person</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="location">Preferred Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                placeholder="Office, room number, or online"
              />
            </div>
          </div>

          {/* Agenda */}
          <div>
            <Label>Meeting Agenda</Label>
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

          {/* Additional Notes */}
          <div>
            <Label htmlFor="additionalNotes">Additional Notes</Label>
            <Textarea
              id="additionalNotes"
              value={formData.additionalNotes}
              onChange={(e) => setFormData(prev => ({ ...prev, additionalNotes: e.target.value }))}
              placeholder="Any additional information or special requirements"
              rows={3}
            />
          </div>

          {/* Request Summary */}
          <Card className="bg-gray-50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Request Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Requesting meeting with:</span>
                  <span className="font-medium">{getRecipientName(formData.recipientId)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration:</span>
                  <span className="font-medium">{formData.duration} minutes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Priority:</span>
                  <Badge className={getPriorityColor(formData.priority)}>
                    {formData.priority}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Meeting type:</span>
                  <span className="font-medium capitalize">{formData.meetingType.replace('-', ' ')}</span>
                </div>
                {formData.preferredDates[0] && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">First preference:</span>
                    <span className="font-medium">
                      {new Date(formData.preferredDates[0]).toLocaleString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              <Send className="h-4 w-4 mr-2" />
              {isSubmitting ? 'Sending...' : 'Send Request'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}