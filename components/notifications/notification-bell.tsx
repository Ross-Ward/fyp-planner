'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, BellRing } from 'lucide-react';
import { NotificationCenter } from './notification-center';
import { useSocket } from '@/hooks/use-socket';
import { cn } from '@/lib/utils';

interface NotificationBellProps {
  className?: string;
}

export function NotificationBell({ className }: NotificationBellProps) {
  const { socket, connected } = useSocket();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasNewNotification, setHasNewNotification] = useState(false);

  // Load initial unread count
  const loadUnreadCount = async () => {
    try {
      const response = await fetch('/api/notifications/stats');
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.unread);
      }
    } catch (error) {
      console.error('Error loading unread count:', error);
    }
  };

  // Listen for new notifications via socket
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification: any) => {
      setUnreadCount(prev => prev + 1);
      setHasNewNotification(true);
      
      // Show browser notification if permission granted
      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.content,
          icon: '/icons/notification-icon.png',
          badge: '/icons/badge-icon.png'
        });
      }

      // Clear the "new" indicator after 3 seconds
      setTimeout(() => {
        setHasNewNotification(false);
      }, 3000);
    };

    socket.on('new_notification', handleNewNotification);

    return () => {
      socket.off('new_notification', handleNewNotification);
    };
  }, [socket]);

  // Load unread count on mount
  useEffect(() => {
    if (connected) {
      loadUnreadCount();
    }
  }, [connected]);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Handle opening notification center
  const handleOpenNotifications = () => {
    setIsOpen(true);
    setHasNewNotification(false);
  };

  // Handle closing notification center
  const handleCloseNotifications = () => {
    setIsOpen(false);
    // Reload unread count when closing
    loadUnreadCount();
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleOpenNotifications}
        className={cn("relative", className)}
      >
        {hasNewNotification ? (
          <BellRing className="h-5 w-5 animate-pulse" />
        ) : (
          <Bell className="h-5 w-5" />
        )}
        
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className={cn(
              "absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs",
              hasNewNotification && "animate-bounce"
            )}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Button>

      <NotificationCenter
        isOpen={isOpen}
        onClose={handleCloseNotifications}
      />
    </>
  );
}

// Hook for programmatic notification management
export function useNotifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadNotifications = async (options: {
    unreadOnly?: boolean;
    type?: string;
    limit?: number;
  } = {}) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: (options.limit || 20).toString(),
        ...(options.unreadOnly && { unreadOnly: 'true' }),
        ...(options.type && { type: options.type })
      });

      const response = await fetch(`/api/notifications?${params}`);
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
        return data;
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'PATCH'
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => 
            n.id === notificationId 
              ? { ...n, read: true, readAt: new Date().toISOString() }
              : n
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
        return true;
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
    return false;
  };

  const markAllAsRead = async () => {
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH'
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => ({ ...n, read: true, readAt: new Date().toISOString() }))
        );
        setUnreadCount(0);
        return true;
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
    return false;
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        const wasUnread = notifications.find(n => n.id === notificationId)?.read === false;
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        if (wasUnread) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
        return true;
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
    return false;
  };

  return {
    notifications,
    unreadCount,
    loading,
    loadNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
  };
}