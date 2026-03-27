'use client';

import { useEffect, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface TypingIndicatorProps {
  typingUsers: string[];
  currentUserId?: string;
  className?: string;
}

interface TypingUser {
  id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
}

export function TypingIndicator({ 
  typingUsers, 
  currentUserId,
  className 
}: TypingIndicatorProps) {
  const [users, setUsers] = useState<TypingUser[]>([]);
  const [loading, setLoading] = useState(false);

  // Filter out current user and fetch user details
  useEffect(() => {
    const filteredUserIds = typingUsers.filter(id => id !== currentUserId);
    
    if (filteredUserIds.length === 0) {
      setUsers([]);
      return;
    }

    const fetchUsers = async () => {
      setLoading(true);
      try {
        // In a real app, you'd fetch user details from an API
        // For now, we'll use placeholder data
        const userDetails = filteredUserIds.map(id => ({
          id,
          firstName: 'User',
          lastName: id.slice(-4),
          avatar: undefined
        }));
        setUsers(userDetails);
      } catch (error) {
        console.error('Error fetching typing users:', error);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [typingUsers, currentUserId]);

  if (users.length === 0 && !loading) {
    return null;
  }

  // Get user initials
  const getUserInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  // Generate typing text
  const getTypingText = () => {
    if (users.length === 0) return '';
    
    if (users.length === 1) {
      return `${users[0].firstName} is typing...`;
    } else if (users.length === 2) {
      return `${users[0].firstName} and ${users[1].firstName} are typing...`;
    } else {
      return `${users[0].firstName} and ${users.length - 1} others are typing...`;
    }
  };

  return (
    <div className={cn("flex items-center gap-2 py-2", className)}>
      {/* User Avatars */}
      <div className="flex -space-x-2">
        {users.slice(0, 3).map((user) => (
          <Avatar key={user.id} className="h-6 w-6 border-2 border-background">
            <AvatarImage src={user.avatar} />
            <AvatarFallback className="text-xs">
              {getUserInitials(user.firstName, user.lastName)}
            </AvatarFallback>
          </Avatar>
        ))}
      </div>

      {/* Typing Text and Animation */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {loading ? 'Loading...' : getTypingText()}
        </span>
        
        {/* Animated Dots */}
        {!loading && users.length > 0 && (
          <div className="flex items-center gap-1">
            <div className="flex space-x-1">
              <div className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
              <div className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
              <div className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Alternative minimal typing indicator
export function MinimalTypingIndicator({ 
  typingUsers, 
  currentUserId,
  className 
}: TypingIndicatorProps) {
  const filteredUsers = typingUsers.filter(id => id !== currentUserId);
  
  if (filteredUsers.length === 0) {
    return null;
  }

  return (
    <div className={cn("flex items-center gap-2 px-3 py-2", className)}>
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
        <div className="w-2 h-2 bg-primary rounded-full animate-pulse [animation-delay:0.2s]" />
        <div className="w-2 h-2 bg-primary rounded-full animate-pulse [animation-delay:0.4s]" />
      </div>
      <span className="text-xs text-muted-foreground">
        {filteredUsers.length === 1 ? 'Someone is typing...' : 'Multiple people are typing...'}
      </span>
    </div>
  );
}