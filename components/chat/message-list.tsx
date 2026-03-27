'use client';

import { useState, useRef, useEffect } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  MoreVertical, 
  Reply, 
  Edit, 
  Trash2, 
  Download,
  Eye,
  Heart,
  Smile
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  conversationId: string;
  content: string;
  type: 'TEXT' | 'FILE' | 'IMAGE' | 'SYSTEM';
  attachments?: any[];
  sentAt: string;
  readAt?: string;
  editedAt?: string;
  sender: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    role: string;
  };
}

interface MessageListProps {
  messages: Message[];
  currentUserId?: string;
  participant?: any;
  onReply?: (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (messageId: string) => void;
  onReaction?: (messageId: string, reaction: string) => void;
}

export function MessageList({
  messages,
  currentUserId,
  participant,
  onReply,
  onEdit,
  onDelete,
  onReaction
}: MessageListProps) {
  const [selectedMessage, setSelectedMessage] = useState<string | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Group messages by date
  const groupedMessages = messages.reduce((groups: { [key: string]: Message[] }, message) => {
    const date = format(new Date(message.sentAt), 'yyyy-MM-dd');
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(message);
    return groups;
  }, {});

  // Format date for display
  const formatDateHeader = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  };

  // Format message time
  const formatMessageTime = (dateString: string) => {
    return format(new Date(dateString), 'HH:mm');
  };

  // Get user initials
  const getUserInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  // Check if message is from current user
  const isOwnMessage = (message: Message) => {
    return message.senderId === currentUserId;
  };

  // Render message content based on type
  const renderMessageContent = (message: Message) => {
    switch (message.type) {
      case 'TEXT':
        return (
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
        );
      
      case 'FILE':
        return (
          <div className="space-y-2">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
            {message.attachments?.map((file, index) => (
              <Card key={index} className="p-3 bg-muted/50">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {file.size ? `${(file.size / 1024).toFixed(1)} KB` : 'Unknown size'}
                    </p>
                  </div>
                  <Button size="sm" variant="ghost">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        );
      
      case 'IMAGE':
        return (
          <div className="space-y-2">
            {message.content && (
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            )}
            {message.attachments?.map((image, index) => (
              <div key={index} className="relative">
                <img
                  src={image.url}
                  alt={image.name}
                  className="max-w-sm rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => {
                    // Open image in modal
                  }}
                />
              </div>
            ))}
          </div>
        );
      
      case 'SYSTEM':
        return (
          <div className="text-center">
            <Badge variant="secondary" className="text-xs">
              {message.content}
            </Badge>
          </div>
        );
      
      default:
        return <p>{message.content}</p>;
    }
  };

  // Render message actions
  const renderMessageActions = (message: Message) => {
    if (message.type === 'SYSTEM') return null;

    return (
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          size="sm"
          variant="ghost"
          className="h-6 w-6 p-0"
          onClick={() => onReaction?.(message.id, '👍')}
        >
          <Heart className="h-3 w-3" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-6 w-6 p-0"
          onClick={() => onReply?.(message)}
        >
          <Reply className="h-3 w-3" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
              <MoreVertical className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {isOwnMessage(message) && (
              <>
                <DropdownMenuItem onClick={() => onEdit?.(message)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => onDelete?.(message.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem>
              <Eye className="h-4 w-4 mr-2" />
              Mark as unread
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <p>No messages yet</p>
          <p className="text-sm">Start the conversation!</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={messagesContainerRef} className="space-y-4">
      {Object.entries(groupedMessages).map(([date, dateMessages]) => (
        <div key={date}>
          {/* Date Header */}
          <div className="flex items-center justify-center my-4">
            <Badge variant="outline" className="text-xs">
              {formatDateHeader(date)}
            </Badge>
          </div>

          {/* Messages for this date */}
          <div className="space-y-2">
            {dateMessages.map((message, index) => {
              const isOwn = isOwnMessage(message);
              const showAvatar = !isOwn && (
                index === 0 || 
                dateMessages[index - 1]?.senderId !== message.senderId
              );

              if (message.type === 'SYSTEM') {
                return (
                  <div key={message.id} className="flex justify-center my-2">
                    {renderMessageContent(message)}
                  </div>
                );
              }

              return (
                <div
                  key={message.id}
                  className={cn(
                    "group flex gap-3 px-2 py-1 rounded-lg hover:bg-muted/50 transition-colors",
                    isOwn ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    {showAvatar ? (
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={message.sender.avatar} />
                        <AvatarFallback className="text-xs">
                          {getUserInitials(message.sender.firstName, message.sender.lastName)}
                        </AvatarFallback>
                      </Avatar>
                    ) : (
                      <div className="h-8 w-8" />
                    )}
                  </div>

                  {/* Message Content */}
                  <div className={cn(
                    "flex-1 max-w-[70%]",
                    isOwn ? "text-right" : "text-left"
                  )}>
                    {/* Sender name and time */}
                    {showAvatar && (
                      <div className={cn(
                        "flex items-center gap-2 mb-1",
                        isOwn ? "justify-end" : "justify-start"
                      )}>
                        <span className="text-sm font-medium">
                          {isOwn ? 'You' : `${message.sender.firstName} ${message.sender.lastName}`}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatMessageTime(message.sentAt)}
                        </span>
                        {message.editedAt && (
                          <Badge variant="outline" className="text-xs">
                            edited
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Message bubble */}
                    <div className={cn(
                      "inline-block max-w-full rounded-lg px-3 py-2",
                      isOwn 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-muted"
                    )}>
                      {renderMessageContent(message)}
                    </div>

                    {/* Read receipt */}
                    {isOwn && message.readAt && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Read {formatMessageTime(message.readAt)}
                      </div>
                    )}
                  </div>

                  {/* Message Actions */}
                  <div className="flex-shrink-0 flex items-center">
                    {renderMessageActions(message)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}