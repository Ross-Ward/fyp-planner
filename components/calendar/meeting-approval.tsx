'use client';

import React, { useState } from 'react';
import { 
  Check, 
  X, 
  Clock, 
  Calendar, 
  User, 
  MapPin, 
  FileText, 
  AlertCircle,
  MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface MeetingRequest {
  id: string;
  title: string;
  description?: string;
  requester: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
  project?: {
    id: string;
    title: string;
  };
  preferredDates: string[];
  duration: number;
  location?: string;
  meetingType: string;
  priority: string;
  agenda: string[];
  additionalNotes?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  createdAt: string;
}

interface MeetingApprovalProps {
  isOpen: boolean;
  onClose: () => void;
  request: MeetingRequest;
  onApprove: (approvalData: any) => Promise<void>;
  onReject: (rejectionData: any) => Promise<void>;
  currentUser: any;
}

export function MeetingApproval({
  isOpen,
  onClose,
  request,
  onApprove,
  onReject,
  currentUser
}: MeetingApprovalProps) {
  const [selectedDate, setSelectedDate] = useState('');
  const [customDate, setCustomDate] = useState('');
  const [location, setLocation] = useState(request.location || '');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [responseMessage, setResponseMessage] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);

  const handleApprove = async () => {
    if (!selectedDate && !customDate) {
      toast.error('Please select a meeting time');
      return;
    }

    setIsProcessing(true);
    try {
      const finalDate = selectedDate || customDate;
      await onApprove({
        requestId: request.id,
        scheduledAt: finalDate,
        location,
        meetingUrl,
        responseMessage,
        duration: request.duration,
        title: request.title,
        description: request.description,
        agenda: request.agenda,
        projectId: request.project?.id
      });
      
      toast.success('Meeting request approved');
      onClose();
    } catch (error) {
      console.error('Error approving meeting:', error);
      toast.error('Failed to approve meeting request');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    setIsProcessing(true);
    try {
      await onReject({
        requestId: request.id,
        reason: rejectionReason,
        responseMessage
      });
      
      toast.success('Meeting request rejected');
      onClose();
    } catch (error) {
      console.error('Error rejecting meeting:', error);
      toast.error('Failed to reject meeting request');
    } finally {
      setIsProcessing(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'low':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const generateMeetingUrl = () => {
    const meetingId = Math.random().toString(36).substring(2, 15);
    setMeetingUrl(`https://meet.fypplanner.com/room/${meetingId}`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertCircle className="h-5 w-5 text-blue-600" />
            <span>Meeting Request</span>
            <Badge className={cn('ml-2', getPriorityColor(request.priority))}>
              {request.priority} priority
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Request Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center">
                <User className="h-4 w-4 mr-2" />
                Request Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-4">
                <Avatar className="h-10 w-10">
                  <AvatarFallback>
                    {request.requester.firstName[0]}{request.requester.lastName[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-semibold">{request.title}</h3>
                    {request.project && (
                      <Badge variant="outline" className="text-xs">
                        {request.project.title}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    Requested by {request.requester.firstName} {request.requester.lastName} ({request.requester.role.toLowerCase()})
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(request.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {request.description && (
                <div>
                  <Label className="text-sm font-medium">Description</Label>
                  <p className="text-sm text-gray-600 mt-1">{request.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Duration</Label>
                  <p className="text-sm text-gray-600">{request.duration} minutes</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Meeting Type</Label>
                  <p className="text-sm text-gray-600 capitalize">
                    {request.meetingType.replace('-', ' ')}
                  </p>
                </div>
              </div>

              {request.location && (
                <div>
                  <Label className="text-sm font-medium">Preferred Location</Label>
                  <p className="text-sm text-gray-600">{request.location}</p>
                </div>
              )}

              {request.agenda.length > 0 && (
                <div>
                  <Label className="text-sm font-medium">Proposed Agenda</Label>
                  <ol className="list-decimal list-inside text-sm text-gray-600 mt-1 space-y-1">
                    {request.agenda.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                </div>
              )}

              {request.additionalNotes && (
                <div>
                  <Label className="text-sm font-medium">Additional Notes</Label>
                  <p className="text-sm text-gray-600 mt-1">{request.additionalNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Preferred Times */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                Preferred Meeting Times
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {request.preferredDates.map((date, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <input
                      type="radio"
                      id={`date-${index}`}
                      name="selectedDate"
                      value={date}
                      checked={selectedDate === date}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setCustomDate('');
                      }}
                      className="h-4 w-4 text-blue-600"
                    />
                    <Label htmlFor={`date-${index}`} className="flex-1 cursor-pointer">
                      <div className="flex items-center justify-between">
                        <span>Option {index + 1}: {formatDateTime(date)}</span>
                        <Clock className="h-4 w-4 text-gray-400" />
                      </div>
                    </Label>
                  </div>
                ))}
                
                {/* Custom date option */}
                <div className="flex items-center space-x-3">
                  <input
                    type="radio"
                    id="custom-date"
                    name="selectedDate"
                    checked={!!customDate}
                    onChange={() => {
                      setSelectedDate('');
                      // Focus on custom date input
                    }}
                    className="h-4 w-4 text-blue-600"
                  />
                  <div className="flex-1">
                    <Label htmlFor="custom-date" className="cursor-pointer">
                      Suggest alternative time:
                    </Label>
                    <Input
                      type="datetime-local"
                      value={customDate}
                      onChange={(e) => {
                        setCustomDate(e.target.value);
                        setSelectedDate('');
                      }}
                      className="mt-1"
                      placeholder="Select alternative time"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Response Actions */}
          {!action && (
            <div className="flex justify-center space-x-4">
              <Button
                onClick={() => setAction('approve')}
                className="bg-green-600 hover:bg-green-700"
              >
                <Check className="h-4 w-4 mr-2" />
                Approve Request
              </Button>
              <Button
                onClick={() => setAction('reject')}
                variant="destructive"
              >
                <X className="h-4 w-4 mr-2" />
                Reject Request
              </Button>
            </div>
          )}

          {/* Approval Form */}
          {action === 'approve' && (
            <Card className="border-green-200 bg-green-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-green-800">
                  Approve Meeting Request
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="location">Meeting Location</Label>
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Office location, room number, or 'Online'"
                  />
                </div>

                {(request.meetingType === 'online' || request.meetingType === 'hybrid') && (
                  <div>
                    <Label htmlFor="meetingUrl">Meeting URL</Label>
                    <div className="flex space-x-2">
                      <Input
                        id="meetingUrl"
                        value={meetingUrl}
                        onChange={(e) => setMeetingUrl(e.target.value)}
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
                )}

                <div>
                  <Label htmlFor="responseMessage">Message to Requester (Optional)</Label>
                  <Textarea
                    id="responseMessage"
                    value={responseMessage}
                    onChange={(e) => setResponseMessage(e.target.value)}
                    placeholder="Any additional information or instructions"
                    rows={3}
                  />
                </div>

                <div className="flex space-x-2">
                  <Button
                    onClick={handleApprove}
                    disabled={isProcessing}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isProcessing ? 'Processing...' : 'Confirm Approval'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setAction(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Rejection Form */}
          {action === 'reject' && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-red-800">
                  Reject Meeting Request
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="rejectionReason">Reason for Rejection *</Label>
                  <Select
                    value={rejectionReason}
                    onValueChange={setRejectionReason}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a reason" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="scheduling_conflict">Scheduling conflict</SelectItem>
                      <SelectItem value="insufficient_notice">Insufficient notice</SelectItem>
                      <SelectItem value="unclear_purpose">Unclear meeting purpose</SelectItem>
                      <SelectItem value="prefer_alternative">Prefer alternative communication</SelectItem>
                      <SelectItem value="unavailable">Currently unavailable</SelectItem>
                      <SelectItem value="other">Other (specify in message)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="responseMessage">Message to Requester</Label>
                  <Textarea
                    id="responseMessage"
                    value={responseMessage}
                    onChange={(e) => setResponseMessage(e.target.value)}
                    placeholder="Explain the rejection and suggest alternatives if possible"
                    rows={4}
                  />
                </div>

                <div className="flex space-x-2">
                  <Button
                    onClick={handleReject}
                    disabled={isProcessing}
                    variant="destructive"
                  >
                    {isProcessing ? 'Processing...' : 'Confirm Rejection'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setAction(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {!action && (
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}