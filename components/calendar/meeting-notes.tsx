'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Save, 
  Users, 
  Clock, 
  CheckSquare, 
  Plus, 
  Edit3, 
  Trash2,
  User,
  Calendar,
  Download,
  Share,
  History
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ActionItem {
  id: string;
  description: string;
  assignedTo: string;
  assignedToName: string;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  createdBy: string;
  createdAt: string;
}

interface MeetingNote {
  id: string;
  content: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
  };
  timestamp: string;
  isEditing?: boolean;
}

interface Meeting {
  id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  status: string;
  participants: Array<{
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
  organizer: {
    id: string;
    firstName: string;
    lastName: string;
  };
  agenda?: string[];
  notes?: string;
}

interface MeetingNotesProps {
  meeting: Meeting;
  currentUser: any;
  onSave: (notesData: any) => Promise<void>;
  onCreateActionItem: (actionItem: Omit<ActionItem, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateActionItem: (id: string, updates: Partial<ActionItem>) => Promise<void>;
  onDeleteActionItem: (id: string) => Promise<void>;
  actionItems: ActionItem[];
  isLive?: boolean; // Whether this is during a live meeting
}

export function MeetingNotes({
  meeting,
  currentUser,
  onSave,
  onCreateActionItem,
  onUpdateActionItem,
  onDeleteActionItem,
  actionItems,
  isLive = false
}: MeetingNotesProps) {
  const [notes, setNotes] = useState<MeetingNote[]>([]);
  const [currentNote, setCurrentNote] = useState('');
  const [summary, setSummary] = useState('');
  const [newActionItem, setNewActionItem] = useState({
    description: '',
    assignedTo: '',
    dueDate: ''
  });
  const [editingActionItem, setEditingActionItem] = useState<string | null>(null);
  const [autoSave, setAutoSave] = useState(true);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isTyping, setIsTyping] = useState<string[]>([]);
  
  const notesEndRef = useRef<HTMLDivElement>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    // Load existing notes
    loadMeetingNotes();
  }, [meeting.id]);

  useEffect(() => {
    // Auto-save functionality
    if (autoSave && (currentNote || summary)) {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      
      autoSaveTimeoutRef.current = setTimeout(() => {
        handleAutoSave();
      }, 2000); // Auto-save after 2 seconds of inactivity
    }

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [currentNote, summary, autoSave]);

  useEffect(() => {
    // Scroll to bottom when new notes are added
    notesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [notes]);

  const loadMeetingNotes = async () => {
    try {
      const response = await fetch(`/api/meetings/${meeting.id}/notes`);
      if (response.ok) {
        const data = await response.json();
        setNotes(data.notes || []);
        setSummary(data.summary || '');
      }
    } catch (error) {
      console.error('Error loading meeting notes:', error);
    }
  };

  const handleAutoSave = async () => {
    try {
      await onSave({
        meetingId: meeting.id,
        notes,
        summary,
        currentNote: currentNote.trim() ? {
          content: currentNote,
          author: currentUser,
          timestamp: new Date().toISOString()
        } : null
      });
      setLastSaved(new Date());
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  };

  const handleAddNote = () => {
    if (!currentNote.trim()) return;

    const newNote: MeetingNote = {
      id: Date.now().toString(),
      content: currentNote.trim(),
      author: {
        id: currentUser.id,
        firstName: currentUser.firstName,
        lastName: currentUser.lastName
      },
      timestamp: new Date().toISOString()
    };

    setNotes(prev => [...prev, newNote]);
    setCurrentNote('');
    
    // Broadcast to other participants if live
    if (isLive) {
      broadcastNote(newNote);
    }
  };

  const broadcastNote = async (note: MeetingNote) => {
    // In a real implementation, this would use WebSocket to broadcast to other participants
    try {
      await fetch(`/api/meetings/${meeting.id}/notes/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note })
      });
    } catch (error) {
      console.error('Error broadcasting note:', error);
    }
  };

  const handleCreateActionItem = async () => {
    if (!newActionItem.description.trim() || !newActionItem.assignedTo) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const assignedUser = meeting.participants.find(p => p.user.id === newActionItem.assignedTo);
      
      await onCreateActionItem({
        description: newActionItem.description,
        assignedTo: newActionItem.assignedTo,
        assignedToName: assignedUser ? `${assignedUser.user.firstName} ${assignedUser.user.lastName}` : '',
        dueDate: newActionItem.dueDate,
        status: 'pending',
        createdBy: currentUser.id
      });

      setNewActionItem({ description: '', assignedTo: '', dueDate: '' });
      toast.success('Action item created');
    } catch (error) {
      toast.error('Failed to create action item');
    }
  };

  const handleUpdateActionItemStatus = async (id: string, status: ActionItem['status']) => {
    try {
      await onUpdateActionItem(id, { status });
      toast.success('Action item updated');
    } catch (error) {
      toast.error('Failed to update action item');
    }
  };

  const handleExportNotes = () => {
    const exportData = {
      meeting: {
        title: meeting.title,
        date: new Date(meeting.scheduledAt).toLocaleDateString(),
        time: new Date(meeting.scheduledAt).toLocaleTimeString(),
        participants: meeting.participants.map(p => `${p.user.firstName} ${p.user.lastName}`)
      },
      summary,
      notes: notes.map(note => ({
        timestamp: new Date(note.timestamp).toLocaleTimeString(),
        author: `${note.author.firstName} ${note.author.lastName}`,
        content: note.content
      })),
      actionItems: actionItems.map(item => ({
        description: item.description,
        assignedTo: item.assignedToName,
        dueDate: item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'No due date',
        status: item.status
      }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-notes-${meeting.title.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: ActionItem['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="space-y-6">
      {/* Meeting Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                {meeting.title} - Meeting Notes
              </CardTitle>
              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-2">
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  {new Date(meeting.scheduledAt).toLocaleDateString()}
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit' 
                  })}
                </div>
                <div className="flex items-center">
                  <Users className="h-4 w-4 mr-1" />
                  {meeting.participants.length} participants
                </div>
              </div>
            </div>
            
            <div className="flex space-x-2">
              {lastSaved && (
                <span className="text-xs text-gray-500">
                  Last saved: {lastSaved.toLocaleTimeString()}
                </span>
              )}
              <Button variant="outline" size="sm" onClick={handleExportNotes}>
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
              <Button variant="outline" size="sm">
                <Share className="h-4 w-4 mr-1" />
                Share
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notes Section */}
        <div className="lg:col-span-2 space-y-4">
          {/* Live Notes */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">
                Meeting Notes
                {isLive && (
                  <Badge variant="secondary" className="ml-2">
                    Live
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Existing Notes */}
              <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
                {notes.map(note => (
                  <div key={note.id} className="flex space-x-3 p-3 bg-gray-50 rounded-lg">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">
                        {note.author.firstName[0]}{note.author.lastName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm font-medium">
                          {note.author.firstName} {note.author.lastName}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatTimestamp(note.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {note.content}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={notesEndRef} />
              </div>

              {/* Add New Note */}
              <div className="space-y-3">
                <Textarea
                  value={currentNote}
                  onChange={(e) => setCurrentNote(e.target.value)}
                  placeholder="Add a note..."
                  rows={3}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && e.ctrlKey) {
                      handleAddNote();
                    }
                  }}
                />
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">
                    Press Ctrl+Enter to add note
                  </span>
                  <Button onClick={handleAddNote} disabled={!currentNote.trim()}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add Note
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Meeting Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Meeting Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summarize the key points and decisions from this meeting..."
                rows={6}
              />
              <div className="flex justify-between items-center mt-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="auto-save"
                    checked={autoSave}
                    onChange={(e) => setAutoSave(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="auto-save" className="text-sm">
                    Auto-save
                  </Label>
                </div>
                <Button onClick={() => handleAutoSave()}>
                  <Save className="h-4 w-4 mr-1" />
                  Save Summary
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Items Sidebar */}
        <div className="space-y-4">
          {/* Create Action Item */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center">
                <CheckSquare className="h-5 w-5 mr-2" />
                Action Items
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <Label htmlFor="action-description">Description</Label>
                  <Textarea
                    id="action-description"
                    value={newActionItem.description}
                    onChange={(e) => setNewActionItem(prev => ({ 
                      ...prev, 
                      description: e.target.value 
                    }))}
                    placeholder="What needs to be done?"
                    rows={2}
                  />
                </div>

                <div>
                  <Label htmlFor="assigned-to">Assign to</Label>
                  <Select
                    value={newActionItem.assignedTo}
                    onValueChange={(value) => setNewActionItem(prev => ({ 
                      ...prev, 
                      assignedTo: value 
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select person" />
                    </SelectTrigger>
                    <SelectContent>
                      {meeting.participants.map(participant => (
                        <SelectItem key={participant.user.id} value={participant.user.id}>
                          {participant.user.firstName} {participant.user.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="due-date">Due Date</Label>
                  <Input
                    id="due-date"
                    type="date"
                    value={newActionItem.dueDate}
                    onChange={(e) => setNewActionItem(prev => ({ 
                      ...prev, 
                      dueDate: e.target.value 
                    }))}
                  />
                </div>

                <Button onClick={handleCreateActionItem} className="w-full">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Action Item
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Existing Action Items */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">
                Current Action Items ({actionItems.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {actionItems.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No action items yet</p>
              ) : (
                <div className="space-y-3">
                  {actionItems.map(item => (
                    <div key={item.id} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <p className="text-sm font-medium flex-1">
                          {item.description}
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDeleteActionItem(item.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
                        <span>Assigned to: {item.assignedToName}</span>
                        {item.dueDate && (
                          <span>Due: {new Date(item.dueDate).toLocaleDateString()}</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <Badge className={cn('text-xs', getStatusColor(item.status))}>
                          {item.status.replace('_', ' ')}
                        </Badge>
                        
                        <Select
                          value={item.status}
                          onValueChange={(value) => 
                            handleUpdateActionItemStatus(item.id, value as ActionItem['status'])
                          }
                        >
                          <SelectTrigger className="w-32 h-6 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Meeting Agenda (if available) */}
          {meeting.agenda && meeting.agenda.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Agenda</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="list-decimal list-inside space-y-1">
                  {meeting.agenda.map((item, index) => (
                    <li key={index} className="text-sm text-gray-700">
                      {item}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}