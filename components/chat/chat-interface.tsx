'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useChat } from '@/hooks/use-socket';
import { MessageList } from './message-list';
import { MessageInput } from './message-input';
import { ConversationSidebar } from './conversation-sidebar';
import { TypingIndicator } from './typing-indicator';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, MessageCircle, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
  initialConversationId?: string;
  className?: string;
}

export function ChatInterface({ 
  isOpen, 
  onClose, 
  initialConversationId,
  className 
}: ChatInterfaceProps) {
  const { data: session } = useSession();
  const {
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
  } = useChat();

  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialConversationId || null
  );
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [participant, setParticipant] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversations
  const loadConversations = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/conversations');
      if (response.ok) {
        const data = await response.json();
        setConversations(data.conversations);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load messages for active conversation
  const loadMessages = async (conversationId: string) => {
    try {
      const response = await fetch(`/api/messages?conversationId=${conversationId}`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages);
        
        // Mark messages as read
        markMessagesRead(conversationId);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  // Handle conversation selection
  const handleConversationSelect = async (conversationId: string, participantData: any) => {
    if (activeConversationId) {
      leaveConversation(activeConversationId);
    }
    
    setActiveConversationId(conversationId);
    setParticipant(participantData);
    joinConversation(conversationId);
    await loadMessages(conversationId);
  };

  // Handle sending message
  const handleSendMessage = (content: string, attachments?: any[]) => {
    if (!activeConversationId || !participant || !content.trim()) {
      return;
    }

    sendMessage({
      recipientId: participant.id,
      content: content.trim(),
      conversationId: activeConversationId,
      type: 'TEXT',
      attachments
    });
  };

  // Handle typing events
  const handleTypingStart = () => {
    if (!activeConversationId || !participant) return;
    
    startTyping(participant.id, activeConversationId);
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set timeout to stop typing after 3 seconds
    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 3000);
  };

  const handleTypingStop = () => {
    if (!activeConversationId || !participant) return;
    
    stopTyping(participant.id, activeConversationId);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  // Load conversations on mount
  useEffect(() => {
    if (isOpen && connected) {
      loadConversations();
    }
  }, [isOpen, connected]);

  // Join initial conversation
  useEffect(() => {
    if (initialConversationId && connected) {
      joinConversation(initialConversationId);
      setActiveConversationId(initialConversationId);
    }
  }, [initialConversationId, connected]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (activeConversationId) {
        leaveConversation(activeConversationId);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  return (
    <div className={cn(
      "fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4",
      className
    )}>
      <Card className="w-full max-w-6xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            <h2 className="text-lg font-semibold">
              {activeConversationId && participant 
                ? `Chat with ${participant.firstName} ${participant.lastName}`
                : 'Messages'
              }
            </h2>
            {!connected && (
              <span className="text-sm text-muted-foreground">(Connecting...)</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSidebar(!showSidebar)}
            >
              <Users className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          {showSidebar && (
            <div className="w-80 border-r">
              <ConversationSidebar
                conversations={conversations}
                activeConversationId={activeConversationId}
                onConversationSelect={handleConversationSelect}
                loading={loading}
                onRefresh={loadConversations}
              />
            </div>
          )}

          {/* Chat Area */}
          <div className="flex-1 flex flex-col">
            {activeConversationId ? (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4">
                  <MessageList
                    messages={messages}
                    currentUserId={session?.user?.id}
                    participant={participant}
                  />
                  <TypingIndicator
                    typingUsers={typingUsers}
                    currentUserId={session?.user?.id}
                  />
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="border-t p-4">
                  <MessageInput
                    onSendMessage={handleSendMessage}
                    onTypingStart={handleTypingStart}
                    onTypingStop={handleTypingStop}
                    disabled={!connected}
                    placeholder={`Message ${participant?.firstName || 'user'}...`}
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select a conversation to start chatting</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}