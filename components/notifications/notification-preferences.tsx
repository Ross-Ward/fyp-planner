'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  Bell, 
  Mail, 
  Smartphone, 
  MessageSquare,
  Save,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NotificationPreferences {
  inApp: boolean;
  email: boolean;
  push: boolean;
  sms: boolean;
  types: {
    [key: string]: {
      inApp: boolean;
      email: boolean;
      push: boolean;
      sms: boolean;
    };
  };
}

interface NotificationPreferencesProps {
  className?: string;
}

const NOTIFICATION_TYPES = [
  {
    key: 'TASK_ASSIGNED',
    label: 'Task Assigned',
    description: 'When a new task is assigned to you'
  },
  {
    key: 'TASK_COMPLETED',
    label: 'Task Completed',
    description: 'When a task is marked as completed'
  },
  {
    key: 'SUBMISSION_RECEIVED',
    label: 'Submission Received',
    description: 'When a student submits work for review'
  },
  {
    key: 'FEEDBACK_PROVIDED',
    label: 'Feedback Provided',
    description: 'When feedback is provided on your submission'
  },
  {
    key: 'MEETING_SCHEDULED',
    label: 'Meeting Scheduled',
    description: 'When a meeting is scheduled with you'
  },
  {
    key: 'MEETING_REMINDER',
    label: 'Meeting Reminder',
    description: 'Reminders before scheduled meetings'
  },
  {
    key: 'DEADLINE_APPROACHING',
    label: 'Deadline Approaching',
    description: 'When deadlines are approaching'
  },
  {
    key: 'SYSTEM_ANNOUNCEMENT',
    label: 'System Announcements',
    description: 'Important system updates and announcements'
  }
];

export function NotificationPreferences({ className }: NotificationPreferencesProps) {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load preferences
  const loadPreferences = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/notifications/preferences');
      if (response.ok) {
        const data = await response.json();
        setPreferences(data.notifications);
      }
    } catch (error) {
      console.error('Error loading notification preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  // Save preferences
  const savePreferences = async () => {
    if (!preferences) return;

    setSaving(true);
    try {
      const response = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ notifications: preferences })
      });

      if (response.ok) {
        // Show success message
        console.log('Preferences saved successfully');
      }
    } catch (error) {
      console.error('Error saving notification preferences:', error);
    } finally {
      setSaving(false);
    }
  };

  // Update global preference
  const updateGlobalPreference = (channel: keyof Omit<NotificationPreferences, 'types'>, value: boolean) => {
    if (!preferences) return;

    setPreferences(prev => ({
      ...prev!,
      [channel]: value,
      // Also update all type-specific preferences
      types: Object.keys(prev!.types).reduce((acc, type) => {
        acc[type] = {
          ...prev!.types[type],
          [channel]: value
        };
        return acc;
      }, {} as any)
    }));
  };

  // Update type-specific preference
  const updateTypePreference = (
    type: string, 
    channel: keyof NotificationPreferences['types'][string], 
    value: boolean
  ) => {
    if (!preferences) return;

    setPreferences(prev => ({
      ...prev!,
      types: {
        ...prev!.types,
        [type]: {
          ...prev!.types[type],
          [channel]: value
        }
      }
    }));
  };

  // Load preferences on mount
  useEffect(() => {
    loadPreferences();
  }, []);

  if (loading || !preferences) {
    return (
      <Card className={cn("p-6", className)}>
        <div className="space-y-4">
          <div className="h-6 bg-muted rounded animate-pulse" />
          <div className="h-4 bg-muted rounded w-3/4 animate-pulse" />
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-muted rounded animate-pulse" />
            ))}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("p-6", className)}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Notification Preferences</h3>
            <p className="text-sm text-muted-foreground">
              Choose how you want to receive notifications
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={loadPreferences}
            disabled={loading}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>

        {/* Global Settings */}
        <div className="space-y-4">
          <h4 className="font-medium">Global Settings</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                <Label htmlFor="global-inapp">In-App</Label>
              </div>
              <Switch
                id="global-inapp"
                checked={preferences.inApp}
                onCheckedChange={(value) => updateGlobalPreference('inApp', value)}
              />
            </div>
            
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <Label htmlFor="global-email">Email</Label>
              </div>
              <Switch
                id="global-email"
                checked={preferences.email}
                onCheckedChange={(value) => updateGlobalPreference('email', value)}
              />
            </div>
            
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                <Label htmlFor="global-push">Push</Label>
              </div>
              <Switch
                id="global-push"
                checked={preferences.push}
                onCheckedChange={(value) => updateGlobalPreference('push', value)}
              />
            </div>
            
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <Label htmlFor="global-sms">SMS</Label>
              </div>
              <Switch
                id="global-sms"
                checked={preferences.sms}
                onCheckedChange={(value) => updateGlobalPreference('sms', value)}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Type-Specific Settings */}
        <div className="space-y-4">
          <h4 className="font-medium">Notification Types</h4>
          <div className="space-y-4">
            {NOTIFICATION_TYPES.map((type) => (
              <Card key={type.key} className="p-4">
                <div className="space-y-3">
                  <div>
                    <h5 className="font-medium">{type.label}</h5>
                    <p className="text-sm text-muted-foreground">{type.description}</p>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`${type.key}-inapp`} className="text-xs">In-App</Label>
                      <Switch
                        id={`${type.key}-inapp`}
                        size="sm"
                        checked={preferences.types[type.key]?.inApp ?? true}
                        onCheckedChange={(value) => updateTypePreference(type.key, 'inApp', value)}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`${type.key}-email`} className="text-xs">Email</Label>
                      <Switch
                        id={`${type.key}-email`}
                        size="sm"
                        checked={preferences.types[type.key]?.email ?? true}
                        onCheckedChange={(value) => updateTypePreference(type.key, 'email', value)}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`${type.key}-push`} className="text-xs">Push</Label>
                      <Switch
                        id={`${type.key}-push`}
                        size="sm"
                        checked={preferences.types[type.key]?.push ?? true}
                        onCheckedChange={(value) => updateTypePreference(type.key, 'push', value)}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`${type.key}-sms`} className="text-xs">SMS</Label>
                      <Switch
                        id={`${type.key}-sms`}
                        size="sm"
                        checked={preferences.types[type.key]?.sms ?? false}
                        onCheckedChange={(value) => updateTypePreference(type.key, 'sms', value)}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button onClick={savePreferences} disabled={saving}>
            {saving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Preferences
          </Button>
        </div>
      </div>
    </Card>
  );
}