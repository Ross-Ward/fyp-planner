'use client';

import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  Users, 
  MapPin, 
  Video, 
  Edit, 
  Trash2, 
  ExternalLink,
  CheckCircle,
  XCircle,
  AlertCircle,
  User
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

interface MeetingDetailsProps {
  isOpen: boolean;
  onClose: () => void;
  meeting: Meeting;
  onEdit: (meeting: Meeting) => void;
  onDelete: (meetingId: string) => void;
  currentUser: User;
}

export function MeetingDetails({
  isOpen,
  onClose,
  meeting,
  onEdit,
  onDelete,
  currentUser
}: MeetingDetailsProps) {
  const [rsvpStatus, setRsvpStatus] = useState<string>('');
  const [isUpdatingRsvp, setIsUpdatingRsvp] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isOrganizer = meeting.organizer.id === currentUser.id;
  const currentParticipant = meeting.participants.find(p => p.userId === currentUser.id);

  useEffect(() => {
    if (currentParticipant) {
      setRsvpStatus(currentParticipant.status);
    }
  }, [currentParticipant]);

  const handleRsvpUpdate = async (newStatus: string) => {
    if (!currentParticipant) return;

    setIsUpdatingRsvp(true);
    try {
      const response = await fetch(`/api/meetings/${meeting.id}/rsvp`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        setRsvpStatus(newStatus);
        toast.success('RSVP updated successfully');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to update RSVP');
      }
    } catch (error) {
      console.error('Error updating RSVP:', error);
      toast.error('Failed to update RSVP');
    } finally {
      setIsUpdatingRsvp(false);
    }
  };

  const handleDelete = () => {
    onDelete(meeting.id);
    setShowDeleteConfirm(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'accepted':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'declined':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'tentative':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return <User className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-gray-100 text-gray-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'RESCHEDULED':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit' 
      })
    };
  };

  const getEndTime = () => {
    const start = new Date(meeting.scheduledAt);
    const end = new Date(start.getTime() + meeting.duration * 60000);
    return end.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit' 
    });
  };

  const { date, time } = formatDateTime(meeting.scheduledAt);

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex justify-between items-start">
              <div>
                <DialogTitle className="text-xl">{meeting.title}</DialogTitle>
                <div className="flex items-center space-x-2 mt-2">
                  <Badge className={cn('text-xs', getStatusColor(meeting.status))}>
                    {meeting.status.toLowerCase().replace('_', ' ')}
                  </Badge>
                  {meeting.project && (
                    <Badge variant="outline" className="text-xs">
                      {meeting.project.title}
                    </Badge>
                  )}
                </div>
              </div>
              {isOrganizer && (
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(meeting)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>

          <div className="space-y-6">
            {/* Meeting Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">Date & Time</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    <div>{date}</div>
                    <div className="flex items-center space-x-1 mt-1">
                      <Clock className="h-3 w-3" />
                      <span>{time} - {getEndTime()}</span>
                      <span className="text-gray-400">({meeting.duration}m)</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <User className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">Organizer</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {meeting.organizer.firstName} {meeting.organizer.lastName}
                  </div>
                  <div className="text-xs text-gray-500">
                    {meeting.organizer.email}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Location and Meeting URL */}
            {(meeting.location || meeting.meetingUrl) && (
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {meeting.location && (
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <MapPin className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">Location</span>
                        </div>
                        <div className="text-sm text-gray-600">{meeting.location}</div>
                      </div>
                    )}
                    
                    {meeting.meetingUrl && (
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <Video className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">Meeting Link</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(meeting.meetingUrl, '_blank')}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Join Meeting
                          <ExternalLink className="h-3 w-3 ml-1" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Description */}
            {meeting.description && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">
                    {meeting.description}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Agenda */}
            {meeting.agenda && meeting.agenda.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Agenda</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="list-decimal list-inside space-y-1">
                    {meeting.agenda.map((item, index) => (
                      <li key={index} className="text-sm text-gray-600">
                        {item}
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            )}

            {/* Participants */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center">
                  <Users className="h-4 w-4 mr-2" />
                  Participants ({meeting.participants.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {meeting.participants.map(participant => (
                    <div key={participant.id} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {participant.user.firstName[0]}{participant.user.lastName[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="text-sm font-medium">
                            {participant.user.firstName} {participant.user.lastName}
                          </div>
                          <div className="text-xs text-gray-500">
                            {participant.user.role.toLowerCase()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(participant.status)}
                        <span className="text-xs text-gray-600 capitalize">
                          {participant.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* RSVP Section for participants */}
            {currentParticipant && !isOrganizer && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Your Response</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-600">Status:</span>
                    <Select
                      value={rsvpStatus}
                      onValueChange={handleRsvpUpdate}
                      disabled={isUpdatingRsvp}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="accepted">Accept</SelectItem>
                        <SelectItem value="declined">Decline</SelectItem>
                        <SelectItem value="tentative">Tentative</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notes */}
            {meeting.notes && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">
                    {meeting.notes}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Project Information */}
            {meeting.project && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Related Project</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="font-medium">{meeting.project.title}</div>
                    <div className="text-sm text-gray-600">
                      <div>Student: {meeting.project.student.user.firstName} {meeting.project.student.user.lastName}</div>
                      <div>Lecturer: {meeting.project.lecturer.user.firstName} {meeting.project.lecturer.user.lastName}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Meeting</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600">
              Are you sure you want to delete this meeting? This action cannot be undone.
              All participants will be notified of the cancellation.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete Meeting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}