'use client';

import { useState, useEffect } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bell, 
  BellOff, 
  Check, 
  CheckCheck, 
  Trash2, 
  Settings,
  Filter,
  RefreshCw,
  X
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface Notification {
  id: string;
  title: string;
  content: string;
  type: string;
  data?: any;
  read: boolean;
  readAt?: string;
  createdAt: string;
  expiresAt?: string;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export function NotificationCenter({ isOpen, onClose, className }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [stats, setStats] = useState({ total: 0, unread: 0, byType: {} });

  // Load notifications
  const loadNotifications = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: '50',
        ...(filter === 'unread' && { unreadOnly: 'true' }),
        ...(typeFilter !== 'all' && { type: typeFilter })
      });

      const response = await fetch(`/api/notifications?${params}`);
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications);
        setStats(prev => ({ ...prev, unread: data.unreadCount }));
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load notification stats
  const loadStats = async () => {
    try {
      const response = await fetch('/api/notifications/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error loading notification stats:', error);
    }
  };

  // Mark notification as read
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
        setStats(prev => ({ ...prev, unread: Math.max(0, prev.unread - 1) }));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH'
      });

      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => ({ ...n, read: true, readAt: new Date().toISOString() }))
        );
        setStats(prev => ({ ...prev, unread: 0 }));
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  // Delete notification
  const deleteNotification = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        setStats(prev => ({ 
          ...prev, 
          total: prev.total - 1,
          unread: prev.unread - (notifications.find(n => n.id === notificationId)?.read ? 0 : 1)
        }));
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  // Load data on mount and filter change
  useEffect(() => {
    if (isOpen) {
      loadNotifications();
      loadStats();
    }
  }, [isOpen, filter, typeFilter]);

  // Group notifications by date
  const groupedNotifications = notifications.reduce((groups: { [key: string]: Notification[] }, notification) => {
    const date = format(new Date(notification.createdAt), 'yyyy-MM-dd');
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(notification);
    return groups;
  }, {});

  // Format date for display
  const formatDateHeader = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  };

  // Format notification time
  const formatNotificationTime = (dateString: string) => {
    return format(new Date(dateString), 'HH:mm');
  };

  // Get notification type icon and color
  const getNotificationStyle = (type: string) => {
    switch (type) {
      case 'TASK_ASSIGNED':
        return { icon: '📋', color: 'bg-blue-500' };
      case 'TASK_COMPLETED':
        return { icon: '✅', color: 'bg-green-500' };
      case 'SUBMISSION_RECEIVED':
        return { icon: '📄', color: 'bg-purple-500' };
      case 'FEEDBACK_PROVIDED':
        return { icon: '💬', color: 'bg-orange-500' };
      case 'MEETING_SCHEDULED':
        return { icon: '📅', color: 'bg-indigo-500' };
      case 'MEETING_REMINDER':
        return { icon: '⏰', color: 'bg-yellow-500' };
      case 'DEADLINE_APPROACHING':
        return { icon: '⚠️', color: 'bg-red-500' };
      case 'SYSTEM_ANNOUNCEMENT':
        return { icon: '📢', color: 'bg-gray-500' };
      default:
        return { icon: '🔔', color: 'bg-gray-500' };
    }
  };

  if (!isOpen) return null;

  return (
    <div className={cn(
      "fixed inset-0 z-50 bg-black/50 flex items-start justify-end p-4",
      className
    )}>
      <Card className="w-full max-w-md h-[80vh] flex flex-col animate-in slide-in-from-right">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Notifications</h2>
            {stats.unread > 0 && (
              <Badge variant="destructive" className="text-xs">
                {stats.unread}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={loadNotifications}
              disabled={loading}
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
            <Button size="sm" variant="ghost" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between p-4 border-b">
          <Tabs value={filter} onValueChange={(value) => setFilter(value as any)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="unread">Unread</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost">
                  <Filter className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setTypeFilter('all')}>
                  All Types
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTypeFilter('TASK_ASSIGNED')}>
                  Tasks
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTypeFilter('SUBMISSION_RECEIVED')}>
                  Submissions
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTypeFilter('MEETING_SCHEDULED')}>
                  Meetings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTypeFilter('DEADLINE_APPROACHING')}>
                  Deadlines
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {stats.unread > 0 && (
              <Button size="sm" variant="ghost" onClick={markAllAsRead}>
                <CheckCheck className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-4">
            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Card key={i} className="p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-muted rounded-full animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded animate-pulse" />
                        <div className="h-3 bg-muted rounded w-3/4 animate-pulse" />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : Object.keys(groupedNotifications).length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <BellOff className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No notifications</p>
                <p className="text-sm">You're all caught up!</p>
              </div>
            ) : (
              Object.entries(groupedNotifications)
                .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
                .map(([date, dateNotifications]) => (
                  <div key={date}>
                    {/* Date Header */}
                    <div className="flex items-center justify-center my-4">
                      <Badge variant="outline" className="text-xs">
                        {formatDateHeader(date)}
                      </Badge>
                    </div>

                    {/* Notifications for this date */}
                    <div className="space-y-2">
                      {dateNotifications.map((notification) => {
                        const style = getNotificationStyle(notification.type);
                        
                        return (
                          <Card
                            key={notification.id}
                            className={cn(
                              "p-3 cursor-pointer transition-colors hover:bg-muted/50",
                              !notification.read && "border-l-4 border-l-primary bg-muted/20"
                            )}
                            onClick={() => !notification.read && markAsRead(notification.id)}
                          >
                            <div className="flex items-start gap-3">
                              {/* Type Icon */}
                              <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center text-white text-sm",
                                style.color
                              )}>
                                {style.icon}
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                  <h4 className={cn(
                                    "font-medium text-sm truncate",
                                    !notification.read && "font-semibold"
                                  )}>
                                    {notification.title}
                                  </h4>
                                  <div className="flex items-center gap-1">
                                    <span className="text-xs text-muted-foreground">
                                      {formatNotificationTime(notification.createdAt)}
                                    </span>
                                    {!notification.read && (
                                      <div className="w-2 h-2 bg-primary rounded-full" />
                                    )}
                                  </div>
                                </div>

                                <p className="text-sm text-muted-foreground line-clamp-2">
                                  {notification.content}
                                </p>

                                {notification.data?.actionUrl && (
                                  <Button
                                    size="sm"
                                    variant="link"
                                    className="h-auto p-0 mt-2 text-xs"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      window.open(notification.data.actionUrl, '_blank');
                                    }}
                                  >
                                    View Details →
                                  </Button>
                                )}
                              </div>

                              {/* Actions */}
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {!notification.read && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      markAsRead(notification.id);
                                    }}
                                  >
                                    <Check className="h-3 w-3" />
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteNotification(notification.id);
                                  }}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                ))
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-4 border-t">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{stats.total} total notifications</span>
            <Button size="sm" variant="ghost" className="h-auto p-0">
              <Settings className="h-3 w-3 mr-1" />
              Settings
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}