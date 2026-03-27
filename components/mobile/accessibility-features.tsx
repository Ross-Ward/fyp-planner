"use client"

import * as React from "react"
import { Volume2, VolumeX, Eye, EyeOff, Type, Contrast, MousePointer } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"

// Screen reader announcements
export function announceToScreenReader(message: string, priority: 'polite' | 'assertive' = 'polite') {
  const announcement = document.createElement('div')
  announcement.setAttribute('aria-live', priority)
  announcement.setAttribute('aria-atomic', 'true')
  announcement.className = 'sr-only'
  announcement.textContent = message
  
  document.body.appendChild(announcement)
  
  // Remove after announcement
  setTimeout(() => {
    document.body.removeChild(announcement)
  }, 1000)
}

// Focus management hook
export function useFocusManagement() {
  const focusableElementsSelector = [
    'a[href]',
    'button:not([disabled])',
    'textarea:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ')

  const trapFocus = React.useCallback((container: HTMLElement) => {
    const focusableElements = container.querySelectorAll(focusableElementsSelector)
    const firstElement = focusableElements[0] as HTMLElement
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault()
            lastElement.focus()
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault()
            firstElement.focus()
          }
        }
      }
    }

    container.addEventListener('keydown', handleKeyDown)
    firstElement?.focus()

    return () => {
      container.removeEventListener('keydown', handleKeyDown)
    }
  }, [focusableElementsSelector])

  const restoreFocus = React.useCallback((element: HTMLElement) => {
    element.focus()
  }, [])

  return { trapFocus, restoreFocus }
}

// High contrast mode
interface HighContrastProps {
  children: React.ReactNode
  className?: string
}

export function HighContrast({ children, className }: HighContrastProps) {
  const [isHighContrast, setIsHighContrast] = React.useState(false)

  React.useEffect(() => {
    // Check system preference
    const mediaQuery = window.matchMedia('(prefers-contrast: high)')
    setIsHighContrast(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => {
      setIsHighContrast(e.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  React.useEffect(() => {
    if (isHighContrast) {
      document.documentElement.classList.add('high-contrast')
    } else {
      document.documentElement.classList.remove('high-contrast')
    }
  }, [isHighContrast])

  return (
    <div className={cn(isHighContrast && 'high-contrast', className)}>
      {children}
    </div>
  )
}

// Font size adjustment
export function useFontSize() {
  const [fontSize, setFontSize] = React.useState(16)

  React.useEffect(() => {
    const savedFontSize = localStorage.getItem('fontSize')
    if (savedFontSize) {
      setFontSize(parseInt(savedFontSize))
    }
  }, [])

  React.useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}px`
    localStorage.setItem('fontSize', fontSize.toString())
  }, [fontSize])

  const increaseFontSize = () => {
    setFontSize(prev => Math.min(prev + 2, 24))
  }

  const decreaseFontSize = () => {
    setFontSize(prev => Math.max(prev - 2, 12))
  }

  const resetFontSize = () => {
    setFontSize(16)
  }

  return {
    fontSize,
    increaseFontSize,
    decreaseFontSize,
    resetFontSize,
    setFontSize
  }
}

// Voice control interface
interface VoiceControlProps {
  onCommand?: (command: string) => void
  className?: string
}

export function VoiceControl({ onCommand, className }: VoiceControlProps) {
  const [isListening, setIsListening] = React.useState(false)
  const [isSupported, setIsSupported] = React.useState(false)
  const [transcript, setTranscript] = React.useState('')
  const recognitionRef = React.useRef<SpeechRecognition | null>(null)

  React.useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setIsSupported(true)
      
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      const recognition = new SpeechRecognition()
      
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'

      recognition.onstart = () => {
        setIsListening(true)
        announceToScreenReader('Voice control activated')
      }

      recognition.onend = () => {
        setIsListening(false)
        announceToScreenReader('Voice control deactivated')
      }

      recognition.onresult = (event) => {
        let finalTranscript = ''
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript
          }
        }

        if (finalTranscript) {
          setTranscript(finalTranscript)
          onCommand?.(finalTranscript.toLowerCase().trim())
        }
      }

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        setIsListening(false)
      }

      recognitionRef.current = recognition
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [onCommand])

  const toggleListening = () => {
    if (!recognitionRef.current) return

    if (isListening) {
      recognitionRef.current.stop()
    } else {
      recognitionRef.current.start()
    }
  }

  if (!isSupported) {
    return null
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-sm flex items-center space-x-2">
          {isListening ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          <span>Voice Control</span>
        </CardTitle>
        <CardDescription className="text-xs">
          Use voice commands to navigate
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <Button
          onClick={toggleListening}
          variant={isListening ? "destructive" : "default"}
          size="sm"
          className="w-full"
        >
          {isListening ? (
            <>
              <VolumeX className="h-3 w-3 mr-1" />
              Stop Listening
            </>
          ) : (
            <>
              <Volume2 className="h-3 w-3 mr-1" />
              Start Listening
            </>
          )}
        </Button>

        {transcript && (
          <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
            Last command: "{transcript}"
          </div>
        )}

        <div className="text-xs text-muted-foreground">
          <p className="font-medium mb-1">Available commands:</p>
          <ul className="space-y-0.5">
            <li>• "Go to dashboard"</li>
            <li>• "Open messages"</li>
            <li>• "Show calendar"</li>
            <li>• "Submit work"</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}

// Accessibility settings panel
interface AccessibilitySettingsProps {
  className?: string
}

export function AccessibilitySettings({ className }: AccessibilitySettingsProps) {
  const [settings, setSettings] = React.useState({
    highContrast: false,
    reducedMotion: false,
    largeText: false,
    screenReader: false,
    voiceControl: false
  })
  
  const { fontSize, setFontSize } = useFontSize()

  React.useEffect(() => {
    // Load saved settings
    const savedSettings = localStorage.getItem('accessibilitySettings')
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings))
    }

    // Check system preferences
    const highContrastQuery = window.matchMedia('(prefers-contrast: high)')
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    
    setSettings(prev => ({
      ...prev,
      highContrast: highContrastQuery.matches,
      reducedMotion: reducedMotionQuery.matches
    }))
  }, [])

  React.useEffect(() => {
    localStorage.setItem('accessibilitySettings', JSON.stringify(settings))
    
    // Apply settings
    document.documentElement.classList.toggle('high-contrast', settings.highContrast)
    document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion)
    document.documentElement.classList.toggle('large-text', settings.largeText)
  }, [settings])

  const updateSetting = (key: string, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }))
    announceToScreenReader(`${key} ${value ? 'enabled' : 'disabled'}`)
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-sm flex items-center space-x-2">
          <Eye className="h-4 w-4" />
          <span>Accessibility Settings</span>
        </CardTitle>
        <CardDescription className="text-xs">
          Customize the interface for your needs
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* High Contrast */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">High Contrast</Label>
            <p className="text-xs text-muted-foreground">
              Increase color contrast for better visibility
            </p>
          </div>
          <Switch
            checked={settings.highContrast}
            onCheckedChange={(value) => updateSetting('highContrast', value)}
          />
        </div>

        {/* Reduced Motion */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">Reduced Motion</Label>
            <p className="text-xs text-muted-foreground">
              Minimize animations and transitions
            </p>
          </div>
          <Switch
            checked={settings.reducedMotion}
            onCheckedChange={(value) => updateSetting('reducedMotion', value)}
          />
        </div>

        {/* Font Size */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Font Size</Label>
          <div className="flex items-center space-x-2">
            <Type className="h-3 w-3" />
            <Slider
              value={[fontSize]}
              onValueChange={([value]) => setFontSize(value)}
              min={12}
              max={24}
              step={2}
              className="flex-1"
            />
            <span className="text-xs text-muted-foreground w-8">
              {fontSize}px
            </span>
          </div>
        </div>

        {/* Large Text Toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">Large Text</Label>
            <p className="text-xs text-muted-foreground">
              Use larger text throughout the app
            </p>
          </div>
          <Switch
            checked={settings.largeText}
            onCheckedChange={(value) => updateSetting('largeText', value)}
          />
        </div>

        {/* Screen Reader Optimizations */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">Screen Reader</Label>
            <p className="text-xs text-muted-foreground">
              Optimize for screen reader usage
            </p>
          </div>
          <Switch
            checked={settings.screenReader}
            onCheckedChange={(value) => updateSetting('screenReader', value)}
          />
        </div>

        {/* Voice Control */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">Voice Control</Label>
            <p className="text-xs text-muted-foreground">
              Enable voice navigation commands
            </p>
          </div>
          <Switch
            checked={settings.voiceControl}
            onCheckedChange={(value) => updateSetting('voiceControl', value)}
          />
        </div>

        {/* Reset Button */}
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => {
            setSettings({
              highContrast: false,
              reducedMotion: false,
              largeText: false,
              screenReader: false,
              voiceControl: false
            })
            setFontSize(16)
            announceToScreenReader('Accessibility settings reset to defaults')
          }}
        >
          Reset to Defaults
        </Button>
      </CardContent>
    </Card>
  )
}

// Skip navigation links
export function SkipNavigation() {
  return (
    <div className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 z-50">
      <a
        href="#main-content"
        className="bg-primary text-primary-foreground px-4 py-2 rounded-br-lg focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Skip to main content
      </a>
      <a
        href="#navigation"
        className="bg-primary text-primary-foreground px-4 py-2 rounded-br-lg focus:outline-none focus:ring-2 focus:ring-ring ml-2"
      >
        Skip to navigation
      </a>
    </div>
  )
}

// Keyboard navigation helper
export function useKeyboardNavigation() {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Add visual focus indicators when using keyboard
      if (e.key === 'Tab') {
        document.body.classList.add('keyboard-navigation')
      }
    }

    const handleMouseDown = () => {
      // Remove visual focus indicators when using mouse
      document.body.classList.remove('keyboard-navigation')
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleMouseDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleMouseDown)
    }
  }, [])
}

// ARIA live region for dynamic content
interface LiveRegionProps {
  children: React.ReactNode
  priority?: 'polite' | 'assertive'
  atomic?: boolean
  className?: string
}

export function LiveRegion({ 
  children, 
  priority = 'polite', 
  atomic = true, 
  className 
}: LiveRegionProps) {
  return (
    <div
      aria-live={priority}
      aria-atomic={atomic}
      className={cn("sr-only", className)}
    >
      {children}
    </div>
  )
}