"use client"

import * as React from "react"
import { Wifi, WifiOff, RefreshCw, AlertCircle } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useOffline, useServiceWorker } from "@/lib/pwa"

interface OfflineIndicatorProps {
  className?: string
}

export function OfflineIndicator({ className }: OfflineIndicatorProps) {
  const isOffline = useOffline()
  const { updateAvailable, updateServiceWorker } = useServiceWorker()
  const [showOfflineMessage, setShowOfflineMessage] = React.useState(false)

  React.useEffect(() => {
    if (isOffline) {
      setShowOfflineMessage(true)
      // Auto-hide after 5 seconds
      const timer = setTimeout(() => {
        setShowOfflineMessage(false)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [isOffline])

  return (
    <>
      {/* Connection Status Badge */}
      <div className={cn("fixed top-4 right-4 z-50", className)}>
        {isOffline && (
          <Badge variant="destructive" className="animate-pulse">
            <WifiOff className="h-3 w-3 mr-1" />
            Offline
          </Badge>
        )}
        
        {updateAvailable && (
          <Badge 
            variant="secondary" 
            className="cursor-pointer hover:bg-secondary/80 ml-2"
            onClick={updateServiceWorker}
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Update Available
          </Badge>
        )}
      </div>

      {/* Offline Message */}
      {showOfflineMessage && (
        <div className="fixed top-16 left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-sm animate-slide-down">
          <div className="bg-background border rounded-lg shadow-lg p-4">
            <div className="flex items-start space-x-3">
              <WifiOff className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-medium">You're offline</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Some features may be limited. Your changes will sync when you're back online.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 -mt-1 -mr-1"
                onClick={() => setShowOfflineMessage(false)}
              >
                ×
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// Offline fallback component for when content can't be loaded
interface OfflineFallbackProps {
  title?: string
  message?: string
  onRetry?: () => void
  className?: string
}

export function OfflineFallback({ 
  title = "Content unavailable offline",
  message = "This content requires an internet connection. Please check your connection and try again.",
  onRetry,
  className 
}: OfflineFallbackProps) {
  return (
    <div className={cn(
      "flex flex-col items-center justify-center p-8 text-center space-y-4",
      className
    )}>
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
        <WifiOff className="h-8 w-8 text-muted-foreground" />
      </div>
      
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground max-w-md">
          {message}
        </p>
      </div>
      
      {onRetry && (
        <Button onClick={onRetry} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      )}
    </div>
  )
}

// Component to show sync status for offline actions
interface SyncStatusProps {
  pendingCount: number
  className?: string
}

export function SyncStatus({ pendingCount, className }: SyncStatusProps) {
  const isOffline = useOffline()

  if (pendingCount === 0) return null

  return (
    <div className={cn(
      "fixed bottom-20 left-4 right-4 z-40 md:bottom-6 md:left-auto md:right-6 md:max-w-sm",
      className
    )}>
      <div className="bg-background border rounded-lg shadow-lg p-3">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            {isOffline ? (
              <AlertCircle className="h-4 w-4 text-yellow-500" />
            ) : (
              <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">
              {isOffline ? 'Pending sync' : 'Syncing...'}
            </p>
            <p className="text-xs text-muted-foreground">
              {pendingCount} {pendingCount === 1 ? 'item' : 'items'} waiting to sync
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}