"use client"

import * as React from "react"
import { Bell, BellOff, Settings, X, Check } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { usePushNotifications } from "@/lib/pwa"

interface PushNotificationSetupProps {
  className?: string
}

export function PushNotificationSetup({ className }: PushNotificationSetupProps) {
  const { 
    isSupported, 
    permission, 
    subscription, 
    requestPermission, 
    subscribeToPush, 
    unsubscribeFromPush 
  } = usePushNotifications()
  
  const [isLoading, setIsLoading] = React.useState(false)
  const [showSetup, setShowSetup] = React.useState(false)

  React.useEffect(() => {
    // Show setup if notifications are supported but not enabled
    if (isSupported && permission === 'default') {
      // Delay showing to avoid being too aggressive
      const timer = setTimeout(() => {
        setShowSetup(true)
      }, 10000) // Show after 10 seconds
      
      return () => clearTimeout(timer)
    }
  }, [isSupported, permission])

  const handleEnable = async () => {
    setIsLoading(true)
    try {
      const granted = await requestPermission()
      if (granted) {
        await subscribeToPush()
        setShowSetup(false)
      }
    } catch (error) {
      console.error('Failed to enable notifications:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDisable = async () => {
    setIsLoading(true)
    try {
      await unsubscribeFromPush()
    } catch (error) {
      console.error('Failed to disable notifications:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDismiss = () => {
    setShowSetup(false)
    localStorage.setItem('notification-setup-dismissed', 'true')
  }

  if (!isSupported) return null

  // Show setup prompt
  if (showSetup && permission === 'default') {
    return (
      <div className={cn(
        "fixed bottom-4 left-4 right-4 z-50 md:bottom-6 md:left-6 md:right-auto md:max-w-sm",
        "animate-slide-up",
        className
      )}>
        <Card className="shadow-lg border-primary/20">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2">
                <Bell className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-sm">Stay Updated</CardTitle>
                  <CardDescription className="text-xs">
                    Get notified about important updates
                  </CardDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 -mt-1 -mr-1"
                onClick={handleDismiss}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          
          <CardContent className="pt-0">
            <div className="space-y-3">
              <div className="text-xs text-muted-foreground">
                <ul className="space-y-1">
                  <li>• New messages from supervisors</li>
                  <li>• Upcoming deadlines and meetings</li>
                  <li>• Feedback on submissions</li>
                </ul>
              </div>
              
              <div className="flex space-x-2">
                <Button
                  onClick={handleEnable}
                  size="sm"
                  className="flex-1 h-8 text-xs"
                  disabled={isLoading}
                >
                  <Bell className="h-3 w-3 mr-1" />
                  {isLoading ? 'Enabling...' : 'Enable'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDismiss}
                  className="h-8 text-xs"
                >
                  Not now
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return null
}

// Notification settings component
interface NotificationSettingsProps {
  className?: string
}

export function NotificationSettings({ className }: NotificationSettingsProps) {
  const { 
    isSupported, 
    permission, 
    subscription, 
    subscribeToPush, 
    unsubscribeFromPush 
  } = usePushNotifications()
  
  const [settings, setSettings] = React.useState({
    messages: true,
    deadlines: true,
    feedback: true,
    meetings: true,
    system: false
  })
  const [isLoading, setIsLoading] = React.useState(false)

  const isEnabled = permission === 'granted' && subscription !== null

  const handleToggleNotifications = async () => {
    setIsLoading(true)
    try {
      if (isEnabled) {
        await unsubscribeFromPush()
      } else {
        await subscribeToPush()
      }
    } catch (error) {
      console.error('Failed to toggle notifications:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSettingChange = async (key: string, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }))
    
    // Save to server
    try {
      await fetch('/api/notifications/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value })
      })
    } catch (error) {
      console.error('Failed to save notification settings:', error)
    }
  }

  if (!isSupported) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-sm">Push Notifications</CardTitle>
          <CardDescription className="text-xs">
            Not supported in this browser
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm">Push Notifications</CardTitle>
            <CardDescription className="text-xs">
              Manage your notification preferences
            </CardDescription>
          </div>
          <Badge variant={isEnabled ? "default" : "secondary"}>
            {isEnabled ? "Enabled" : "Disabled"}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Master toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">
              Push Notifications
            </Label>
            <p className="text-xs text-muted-foreground">
              {permission === 'denied' 
                ? 'Blocked by browser settings' 
                : 'Receive notifications on this device'
              }
            </p>
          </div>
          <Switch
            checked={isEnabled}
            onCheckedChange={handleToggleNotifications}
            disabled={isLoading || permission === 'denied'}
          />
        </div>

        {/* Individual settings */}
        {isEnabled && (
          <div className="space-y-3 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-sm">New messages</Label>
              <Switch
                checked={settings.messages}
                onCheckedChange={(value) => handleSettingChange('messages', value)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label className="text-sm">Upcoming deadlines</Label>
              <Switch
                checked={settings.deadlines}
                onCheckedChange={(value) => handleSettingChange('deadlines', value)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label className="text-sm">Feedback received</Label>
              <Switch
                checked={settings.feedback}
                onCheckedChange={(value) => handleSettingChange('feedback', value)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label className="text-sm">Meeting reminders</Label>
              <Switch
                checked={settings.meetings}
                onCheckedChange={(value) => handleSettingChange('meetings', value)}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <Label className="text-sm">System updates</Label>
              <Switch
                checked={settings.system}
                onCheckedChange={(value) => handleSettingChange('system', value)}
              />
            </div>
          </div>
        )}

        {/* Help text for denied permission */}
        {permission === 'denied' && (
          <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
            <p className="font-medium mb-1">Notifications are blocked</p>
            <p>To enable notifications:</p>
            <ol className="list-decimal list-inside mt-1 space-y-0.5">
              <li>Click the lock icon in your browser's address bar</li>
              <li>Change notifications to "Allow"</li>
              <li>Refresh this page</li>
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// In-app notification component
interface InAppNotificationProps {
  title: string
  message: string
  type?: 'info' | 'success' | 'warning' | 'error'
  actions?: Array<{
    label: string
    action: () => void
    variant?: 'default' | 'outline'
  }>
  onDismiss: () => void
  className?: string
}

export function InAppNotification({
  title,
  message,
  type = 'info',
  actions = [],
  onDismiss,
  className
}: InAppNotificationProps) {
  const typeStyles = {
    info: 'border-blue-200 bg-blue-50 text-blue-900',
    success: 'border-green-200 bg-green-50 text-green-900',
    warning: 'border-yellow-200 bg-yellow-50 text-yellow-900',
    error: 'border-red-200 bg-red-50 text-red-900'
  }

  const typeIcons = {
    info: Bell,
    success: Check,
    warning: Bell,
    error: Bell
  }

  const Icon = typeIcons[type]

  return (
    <div className={cn(
      "fixed top-4 left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-sm",
      "animate-slide-down",
      className
    )}>
      <Card className={cn("shadow-lg", typeStyles[type])}>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2">
              <Icon className="h-4 w-4 flex-shrink-0" />
              <CardTitle className="text-sm">{title}</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 -mt-1 -mr-1 hover:bg-black/10"
              onClick={onDismiss}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          <p className="text-xs mb-3">{message}</p>
          
          {actions.length > 0 && (
            <div className="flex space-x-2">
              {actions.map((action, index) => (
                <Button
                  key={index}
                  variant={action.variant || 'default'}
                  size="sm"
                  className="h-7 text-xs"
                  onClick={action.action}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}