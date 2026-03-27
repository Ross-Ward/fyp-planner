import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useSession } from 'next-auth/react';
import logger from '@/lib/logger';

interface UseSocketOptions {
  autoConnect?: boolean;
}

interface SocketState {
  connected: boolean;
  connecting: boolean;
  error: string | null;
}

export function useSocket(options: UseSocketOptions = {}) {
  const { data: session } = useSession();
  const { autoConnect = true } = options;
  
  const socketRef = useRef<Socket | null>(null);
  const [state, setState] = useState<SocketState>({
    connected: false,
    connecting: false,
    error: null
  });

  const connect = () => {
    if (!session?.user?.id || socketRef.current?.connected) {
      return;
    }

    setState(prev => ({ ...prev, connecting: true, error: null }));

    try {
      const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || '', {
        path: '/api/socket',
        auth: {
          token: session.accessToken
        },
        transports: ['websocket', 'polling'],
        timeout: 20000,
        retries: 3
      });

      socket.on('connect', () => {
        logger.info('Socket connected');
        setState({ connected: true, connecting: false, error: null });
      });

      socket.on('disconnect', (reason) => {
        logger.info('Socket disconnected:', reason);
        setState({ connected: false, connecting: false, error: null });
      });

      socket.on('connect_error', (error) => {
        logger.error('Socket connection error:', error);
        setState({ 
          connected: false, 
          connecting: false, 
          error: error.message || 'Connection failed' 
        });
      });

      socketRef.current = socket;
    } catch (error) {
      logger.error('Error creating socket:', error);
      setState({ 
        connected: false, 
        connecting: false, 
        error: 'Failed to create socket connection' 
      });
    }
  };

  const disconnect = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setState({ connected: false, connecting: false, error: null });
    }
  };

  // Auto-connect when session is available
  useEffect(() => {
    if (autoConnect && session?.user?.id && !socketRef.current) {
      connect();
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [session?.user?.id, autoConnect]);

  return {
    socket: socketRef.current,
    ...state,
    connect,
    disconnect
  };
}

// Hook for chat functionality
export function useChat() {
  const { socket, connected } = useSocket();
  const [messages, setMessages] = useState<any[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  // Send message
  const sendMessage = (data: {
    recipientId: string;
    content: string;
    conversationId: string;
    type?: string;
    attachments?: any[];
  }) => {
    if (socket && connected) {
      socket.emit('send_message', data);
    }
  };

  // Join conversation
  const joinConversation = (conversationId: string) => {
    if (socket && connected) {
      socket.emit('join_conversation', { conversationId });
    }
  };

  // Leave conversation
  const leaveConversation = (conversationId: string) => {
    if (socket && connected) {
      socket.emit('leave_conversation', { conversationId });
    }
  };

  // Start typing
  const startTyping = (recipientId: string, conversationId: string) => {
    if (socket && connected) {
      socket.emit('typing_start', { recipientId, conversationId });
    }
  };

  // Stop typing
  const stopTyping = (recipientId: string, conversationId: string) => {
    if (socket && connected) {
      socket.emit('typing_stop', { recipientId, conversationId });
    }
  };

  // Mark messages as read
  const markMessagesRead = (conversationId: string) => {
    if (socket && connected) {
      socket.emit('mark_messages_read', { conversationId });
    }
  };

  // Listen for events
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: any) => {
      setMessages(prev => [...prev, message]);
    };

    const handleMessageSent = (data: any) => {
      // Message was successfully sent
      logger.info('Message sent:', data);
    };

    const handleUserTyping = (data: { userId: string; conversationId: string; isTyping: boolean }) => {
      setTypingUsers(prev => {
        if (data.isTyping) {
          return prev.includes(data.userId) ? prev : [...prev, data.userId];
        } else {
          return prev.filter(id => id !== data.userId);
        }
      });
    };

    const handleMessagesRead = (data: { conversationId: string; readBy: string; readAt: string }) => {
      // Update message read status
      logger.info('Messages read:', data);
    };

    socket.on('new_message', handleNewMessage);
    socket.on('message_sent', handleMessageSent);
    socket.on('user_typing', handleUserTyping);
    socket.on('messages_read', handleMessagesRead);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('message_sent', handleMessageSent);
      socket.off('user_typing', handleUserTyping);
      socket.off('messages_read', handleMessagesRead);
    };
  }, [socket]);

  return {
    socket,
    connected,
    messages,
    typingUsers,
    sendMessage,
    joinConversation,
    leaveConversation,
    startTyping,
    stopTyping,
    markMessagesRead,
    setMessages
  };
}