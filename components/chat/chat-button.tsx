'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChatInterface } from './chat-interface';
import { MessageCircle } from 'lucide-react';
import { useSocket } from '@/hooks/use-socket';
import { cn } from '@/lib/utils';

interface ChatButtonProps {
  className?: string;
  variant?: 'default' | 'floating';
  initialConversationId?: string;
}

export function ChatButton({ 
  className, 
  variant = 'default',
  initialConversationId 
}: ChatButtonProps) {
  const { data: session } = useSession();
  const { socket, connected } = useSocket();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Listen for new messages to update unread count
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: any) => {
      // Only count if chat is closed and message is not from current user
      if (!isOpen && message.senderId !== session?.user?.id) {
        setUnreadCount(prev => prev + 1);
      }
    };

    socket.on('new_message', handleNewMessage);

    return () => {
      socket.off('new_message', handleNewMessage);
    };
  }, [socket, isOpen, session?.user?.id]);

  // Reset unread count when chat is opened
  const handleOpenChat = () => {
    setIsOpen(true);
    setUnreadCount(0);
  };

  // Load initial unread count
  useEffect(() => {
    const loadUnreadCount = async () => {
      try {
        const response = await fetch('/api/conversations');
        if (response.ok) {
          const data = await response.json();
          const totalUnread = data.conversations.reduce(
            (sum: number, conv: any) => sum + conv.unreadCount, 
            0
          );
          setUnreadCount(totalUnread);
        }
      } catch (error) {
        console.error('Error loading unread count:', error);
      }
    };

    if (session?.user?.id && connected) {
      loadUnreadCount();
    }
  }, [session?.user?.id, connected]);

  if (!session?.user?.id) {
    return null;
  }

  if (variant === 'floating') {
    return (
      <>
        <div className={cn(
          "fixed bottom-6 right-6 z-40",
          className
        )}>
          <Button
            size="lg"
            onClick={handleOpenChat}
            className="rounded-full h-14 w-14 shadow-lg hover:shadow-xl transition-shadow"
          >
            <div className="relative">
              <MessageCircle className="h-6 w-6" />
              {unreadCount > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
              )}
            </div>
          </Button>
        </div>

        <ChatInterface
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          initialConversationId={initialConversationId}
        />
      </>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleOpenChat}
        className={cn("relative", className)}
      >
        <MessageCircle className="h-4 w-4 mr-2" />
        Messages
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Button>

      <ChatInterface
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        initialConversationId={initialConversationId}
      />
    </>
  );
}

// Hook to programmatically open chat
export function useChatInterface() {
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();

  const openChat = (initialConversationId?: string) => {
    setConversationId(initialConversationId);
    setIsOpen(true);
  };

  const closeChat = () => {
    setIsOpen(false);
    setConversationId(undefined);
  };

  return {
    isOpen,
    conversationId,
    openChat,
    closeChat,
    ChatComponent: () => (
      <ChatInterface
        isOpen={isOpen}
        onClose={closeChat}
        initialConversationId={conversationId}
      />
    )
  };
}