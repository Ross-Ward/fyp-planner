'use client';

import { useState, useEffect } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { 
  Phone, 
  PhoneIncoming, 
  PhoneOutgoing, 
  PhoneMissed,
  Video,
  Clock,
  Search,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface CallRecord {
  id: string;
  participantId: string;
  participantName: string;
  participantAvatar?: string;
  type: 'incoming' | 'outgoing' | 'missed';
  duration: number; // in seconds
  startedAt: string;
  endedAt?: string;
  hasVideo: boolean;
  hasRecording?: boolean;
  notes?: string;
}

interface CallHistoryProps {
  onStartCall?: (participantId: string, participantName: string) => void;
  className?: string;
}

export function CallHistory({ onStartCall, className }: CallHistoryProps) {
  const [callHistory, setCallHistory] = useState<CallRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Load call history
  const loadCallHistory = async () => {
    setLoading(true);
    try {
      // In a real app, this would fetch from an API
      // For now, we'll use mock data
      const mockHistory: CallRecord[] = [
        {
          id: '1',
          participantId: 'user1',
          participantName: 'Dr. Sarah Johnson',
          participantAvatar: undefined,
          type: 'outgoing',
          duration: 1245, // 20 minutes 45 seconds
          startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          endedAt: new Date(Date.now() - 2 * 60 * 60 * 1000 + 1245 * 1000).toISOString(),
          hasVideo: true,
          hasRecording: true,
          notes: 'Discussed project progress and next steps'
        },
        {
          id: '2',
          participantId: 'user2',
          participantName: 'John Smith',
          type: 'incoming',
          duration: 0,
          startedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
          hasVideo: false
        },
        {
          id: '3',
          participantId: 'user3',
          participantName: 'Prof. Michael Brown',
          type: 'missed',
          duration: 0,
          startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          hasVideo: true
        }
      ];
      
      setCallHistory(mockHistory);
    } catch (error) {
      console.error('Error loading call history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCallHistory();
  }, []);

  // Filter call history based on search
  const filteredHistory = callHistory.filter(call =>
    call.participantName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group calls by date
  const groupedHistory = filteredHistory.reduce((groups: { [key: string]: CallRecord[] }, call) => {
    const date = format(new Date(call.startedAt), 'yyyy-MM-dd');
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(call);
    return groups;
  }, {});

  // Format date for display
  const formatDateHeader = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  };

  // Format call duration
  const formatDuration = (seconds: number) => {
    if (seconds === 0) return 'No answer';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs}s`;
  };

  // Format call time
  const formatCallTime = (dateString: string) => {
    return format(new Date(dateString), 'HH:mm');
  };

  // Get call type icon
  const getCallTypeIcon = (call: CallRecord) => {
    switch (call.type) {
      case 'incoming':
        return <PhoneIncoming className="h-4 w-4 text-green-500" />;
      case 'outgoing':
        return <PhoneOutgoing className="h-4 w-4 text-blue-500" />;
      case 'missed':
        return <PhoneMissed className="h-4 w-4 text-red-500" />;
      default:
        return <Phone className="h-4 w-4" />;
    }
  };

  // Get user initials
  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase();
  };

  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Header */}
      <div className="p-4 border-b space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Call History
          </h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={loadCallHistory}
            disabled={loading}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search call history..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Call History List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-4">
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Card key={i} className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-muted rounded-full animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded animate-pulse" />
                      <div className="h-3 bg-muted rounded w-3/4 animate-pulse" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : Object.keys(groupedHistory).length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery ? (
                <div>
                  <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No calls found</p>
                  <p className="text-sm">Try a different search term</p>
                </div>
              ) : (
                <div>
                  <Phone className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No call history</p>
                  <p className="text-sm">Your calls will appear here</p>
                </div>
              )}
            </div>
          ) : (
            Object.entries(groupedHistory)
              .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
              .map(([date, calls]) => (
                <div key={date}>
                  {/* Date Header */}
                  <div className="flex items-center justify-center my-4">
                    <Badge variant="outline" className="text-xs">
                      {formatDateHeader(date)}
                    </Badge>
                  </div>

                  {/* Calls for this date */}
                  <div className="space-y-1">
                    {calls.map((call) => (
                      <Card
                        key={call.id}
                        className="p-3 cursor-pointer transition-colors hover:bg-muted/50"
                        onClick={() => onStartCall?.(call.participantId, call.participantName)}
                      >
                        <div className="flex items-center gap-3">
                          {/* Avatar */}
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={call.participantAvatar} />
                            <AvatarFallback className="text-sm">
                              {getUserInitials(call.participantName)}
                            </AvatarFallback>
                          </Avatar>

                          {/* Call Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-sm truncate">
                                {call.participantName}
                              </h4>
                              {call.hasVideo && (
                                <Video className="h-3 w-3 text-muted-foreground" />
                              )}
                              {call.hasRecording && (
                                <Badge variant="outline" className="text-xs">
                                  Recorded
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              {getCallTypeIcon(call)}
                              <span>{formatCallTime(call.startedAt)}</span>
                              <span>•</span>
                              <span>{formatDuration(call.duration)}</span>
                            </div>

                            {call.notes && (
                              <p className="text-xs text-muted-foreground mt-1 truncate">
                                {call.notes}
                              </p>
                            )}
                          </div>

                          {/* Quick Actions */}
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                onStartCall?.(call.participantId, call.participantName);
                              }}
                            >
                              {call.hasVideo ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}