'use client';

import { useState } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  RefreshCw, 
  Plus, 
  MessageCircle,
  Users,
  Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Conversation {
  conversationId: string;
  participant: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    role: string;
  };
  lastMessage: {
    content: string;
    sentAt: string;
    senderId: string;
    type: string;
  };
  unreadCount: number;
}

interface ConversationSidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onConversationSelect: (conversationId: string, participant: any) => void;
  loading?: boolean;
  onRefresh?: () => void;
  onNewConversation?: () => void;
}

export function ConversationSidebar({
  conversations,
  activeConversationId,
  onConversationSelect,
  loading = false,
  onRefresh,
  onNewConversation
}: ConversationSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conversation => {
    const participant = conversation.participant;
    const fullName = `${participant.firstName} ${participant.lastName}`.toLowerCase();
    const lastMessage = conversation.lastMessage.content.toLowerCase();
    const query = searchQuery.toLowerCase();
    
    return fullName.includes(query) || lastMessage.includes(query);
  });

  // Get user initials
  const getUserInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  // Format last message time
  const formatLastMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM d');
    }
  };

  // Truncate message content
  const truncateMessage = (content: string, maxLength: number = 50) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  // Get role badge color
  const getRoleBadgeVariant = (role: string) => {
    switch (role.toLowerCase()) {
      case 'lecturer':
        return 'default';
      case 'student':
        return 'secondary';
      case 'admin':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            Conversations
          </h3>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
            {onNewConversation && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onNewConversation}
              >
                <Plus className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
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
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery ? (
                <div>
                  <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No conversations found</p>
                  <p className="text-sm">Try a different search term</p>
                </div>
              ) : (
                <div>
                  <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No conversations yet</p>
                  <p className="text-sm">Start a new conversation</p>
                </div>
              )}
            </div>
          ) : (
            filteredConversations.map((conversation) => (
              <Card
                key={conversation.conversationId}
                className={cn(
                  "p-3 cursor-pointer transition-colors hover:bg-muted/50",
                  activeConversationId === conversation.conversationId && "bg-muted border-primary"
                )}
                onClick={() => onConversationSelect(
                  conversation.conversationId, 
                  conversation.participant
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Avatar */}
                  <div className="relative">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={conversation.participant.avatar} />
                      <AvatarFallback className="text-sm">
                        {getUserInitials(
                          conversation.participant.firstName,
                          conversation.participant.lastName
                        )}
                      </AvatarFallback>
                    </Avatar>
                    {/* Online indicator could go here */}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm truncate">
                          {conversation.participant.firstName} {conversation.participant.lastName}
                        </h4>
                        <Badge 
                          variant={getRoleBadgeVariant(conversation.participant.role)}
                          className="text-xs"
                        >
                          {conversation.participant.role}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">
                          {formatLastMessageTime(conversation.lastMessage.sentAt)}
                        </span>
                        {conversation.unreadCount > 0 && (
                          <Badge variant="destructive" className="text-xs min-w-[20px] h-5">
                            {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {conversation.lastMessage.type === 'FILE' && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span className="text-xs">File</span>
                        </div>
                      )}
                      {conversation.lastMessage.type === 'IMAGE' && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span className="text-xs">Image</span>
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground truncate">
                        {truncateMessage(conversation.lastMessage.content)}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{filteredConversations.length} conversations</span>
          {conversations.some(c => c.unreadCount > 0) && (
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-destructive rounded-full" />
              <span>
                {conversations.reduce((sum, c) => sum + c.unreadCount, 0)} unread
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}