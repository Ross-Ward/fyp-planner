"use client"

import * as React from "react"
import { Download, X, Smartphone, Monitor } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { usePWA } from "@/lib/pwa"

interface PWAInstallPromptProps {
  className?: string
}

export function PWAInstallPrompt({ className }: PWAInstallPromptProps) {
  const { isPWA, isInstallable, installPWA } = usePWA()
  const [isVisible, setIsVisible] = React.useState(false)
  const [isDismissed, setIsDismissed] = React.useState(false)

  React.useEffect(() => {
    // Check if user has previously dismissed the prompt
    const dismissed = localStorage.getItem('pwa-install-dismissed')
    if (dismissed) {
      setIsDismissed(true)
      return
    }

    // Show prompt if installable and not already PWA
    if (isInstallable && !isPWA) {
      // Delay showing the prompt to avoid being too aggressive
      const timer = setTimeout(() => {
        setIsVisible(true)
      }, 5000) // Show after 5 seconds

      return () => clearTimeout(timer)
    }
  }, [isInstallable, isPWA])

  const handleInstall = async () => {
    const success = await installPWA()
    if (success) {
      setIsVisible(false)
    }
  }

  const handleDismiss = () => {
    setIsVisible(false)
    setIsDismissed(true)
    localStorage.setItem('pwa-install-dismissed', 'true')
  }

  const handleDismissTemporary = () => {
    setIsVisible(false)
    // Show again in 24 hours
    setTimeout(() => {
      if (!isDismissed) {
        setIsVisible(true)
      }
    }, 24 * 60 * 60 * 1000)
  }

  if (!isVisible || isPWA || isDismissed) {
    return null
  }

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
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">FYP</span>
              </div>
              <div>
                <CardTitle className="text-sm">Install FYP Planner</CardTitle>
                <CardDescription className="text-xs">
                  Get the full app experience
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
            <div className="flex items-center space-x-3 text-xs text-muted-foreground">
              <div className="flex items-center space-x-1">
                <Smartphone className="h-3 w-3" />
                <span>Works offline</span>
              </div>
              <div className="flex items-center space-x-1">
                <Monitor className="h-3 w-3" />
                <span>Fast loading</span>
              </div>
            </div>

            <div className="flex space-x-2">
              <Button
                onClick={handleInstall}
                size="sm"
                className="flex-1 h-8 text-xs"
              >
                <Download className="h-3 w-3 mr-1" />
                Install
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDismissTemporary}
                className="h-8 text-xs"
              >
                Later
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// iOS-specific install instructions
export function IOSInstallInstructions() {
  const [isVisible, setIsVisible] = React.useState(false)

  React.useEffect(() => {
    // Check if iOS Safari and not already installed
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    const isInStandaloneMode = (window.navigator as any).standalone === true
    const isInstallDismissed = localStorage.getItem('ios-install-dismissed')

    if (isIOS && !isInStandaloneMode && !isInstallDismissed) {
      setIsVisible(true)
    }
  }, [])

  const handleDismiss = () => {
    setIsVisible(false)
    localStorage.setItem('ios-install-dismissed', 'true')
  }

  if (!isVisible) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 md:hidden">
      <Card className="shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <CardTitle className="text-sm">Install FYP Planner</CardTitle>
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
            <p className="text-xs text-muted-foreground">
              To install this app on your iPhone:
            </p>

            <ol className="text-xs space-y-1 text-muted-foreground">
              <li className="flex items-start space-x-2">
                <span className="font-medium text-foreground">1.</span>
                <span>Tap the Share button in Safari</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="font-medium text-foreground">2.</span>
                <span>Scroll down and tap "Add to Home Screen"</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="font-medium text-foreground">3.</span>
                <span>Tap "Add" to install the app</span>
              </li>
            </ol>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDismiss}
              className="w-full h-8 text-xs"
            >
              Got it
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}