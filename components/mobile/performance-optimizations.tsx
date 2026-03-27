"use client"

import * as React from "react"
import { Loader2, Wifi, WifiOff, Zap } from "lucide-react"

import { cn } from "@/lib/utils"

// Lazy loading component with intersection observer
interface LazyLoadProps {
  children: React.ReactNode
  className?: string
  rootMargin?: string
  threshold?: number
  fallback?: React.ReactNode
}

export function LazyLoad({ 
  children, 
  className, 
  rootMargin = "50px", 
  threshold = 0.1,
  fallback = <div className="animate-pulse bg-muted h-20 rounded" />
}: LazyLoadProps) {
  const [isVisible, setIsVisible] = React.useState(false)
  const [hasLoaded, setHasLoaded] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasLoaded) {
          setIsVisible(true)
          setHasLoaded(true)
          observer.disconnect()
        }
      },
      {
        rootMargin,
        threshold
      }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [rootMargin, threshold, hasLoaded])

  return (
    <div ref={ref} className={className}>
      {isVisible ? children : fallback}
    </div>
  )
}

// Virtual scrolling for large lists
interface VirtualScrollProps {
  items: any[]
  itemHeight: number
  containerHeight: number
  renderItem: (item: any, index: number) => React.ReactNode
  className?: string
  overscan?: number
}

export function VirtualScroll({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  className,
  overscan = 5
}: VirtualScrollProps) {
  const [scrollTop, setScrollTop] = React.useState(0)
  const scrollElementRef = React.useRef<HTMLDivElement>(null)

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
  const endIndex = Math.min(
    items.length - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  )

  const visibleItems = items.slice(startIndex, endIndex + 1)

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop)
  }

  return (
    <div
      ref={scrollElementRef}
      className={cn("overflow-auto", className)}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${startIndex * itemHeight}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0
          }}
        >
          {visibleItems.map((item, index) => (
            <div key={startIndex + index} style={{ height: itemHeight }}>
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Image optimization with lazy loading and WebP support
interface OptimizedImageProps {
  src: string
  alt: string
  width?: number
  height?: number
  className?: string
  priority?: boolean
  placeholder?: string
}

export function OptimizedImage({
  src,
  alt,
  width,
  height,
  className,
  priority = false,
  placeholder = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PC9zdmc+"
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = React.useState(false)
  const [hasError, setHasError] = React.useState(false)
  const [currentSrc, setCurrentSrc] = React.useState(placeholder)
  const imgRef = React.useRef<HTMLImageElement>(null)

  React.useEffect(() => {
    if (priority) {
      loadImage()
    }
  }, [priority, src])

  const loadImage = React.useCallback(() => {
    const img = new Image()
    
    img.onload = () => {
      setCurrentSrc(src)
      setIsLoaded(true)
      setHasError(false)
    }
    
    img.onerror = () => {
      setHasError(true)
      setIsLoaded(false)
    }

    // Try WebP first if supported
    if (supportsWebP()) {
      const webpSrc = src.replace(/\.(jpg|jpeg|png)$/i, '.webp')
      img.src = webpSrc
      
      img.onerror = () => {
        // Fallback to original format
        img.src = src
      }
    } else {
      img.src = src
    }
  }, [src])

  React.useEffect(() => {
    if (!priority && imgRef.current) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            loadImage()
            observer.disconnect()
          }
        },
        { rootMargin: '50px' }
      )

      observer.observe(imgRef.current)
      return () => observer.disconnect()
    }
  }, [priority, loadImage])

  const supportsWebP = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0
  }

  return (
    <img
      ref={imgRef}
      src={currentSrc}
      alt={alt}
      width={width}
      height={height}
      className={cn(
        "transition-opacity duration-300",
        isLoaded ? "opacity-100" : "opacity-0",
        hasError && "opacity-50",
        className
      )}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
    />
  )
}

// Performance monitoring hook
export function usePerformanceMonitor() {
  const [metrics, setMetrics] = React.useState({
    loadTime: 0,
    renderTime: 0,
    memoryUsage: 0,
    connectionType: 'unknown'
  })

  React.useEffect(() => {
    // Measure page load time
    if (performance.timing) {
      const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart
      setMetrics(prev => ({ ...prev, loadTime }))
    }

    // Monitor memory usage (if available)
    if ('memory' in performance) {
      const memory = (performance as any).memory
      setMetrics(prev => ({ 
        ...prev, 
        memoryUsage: memory.usedJSHeapSize / 1024 / 1024 // MB
      }))
    }

    // Detect connection type
    if ('connection' in navigator) {
      const connection = (navigator as any).connection
      setMetrics(prev => ({ 
        ...prev, 
        connectionType: connection.effectiveType || 'unknown'
      }))
    }

    // Measure render time using Performance Observer
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        entries.forEach((entry) => {
          if (entry.entryType === 'measure') {
            setMetrics(prev => ({ 
              ...prev, 
              renderTime: entry.duration 
            }))
          }
        })
      })
      
      observer.observe({ entryTypes: ['measure'] })
      
      return () => observer.disconnect()
    }
  }, [])

  return metrics
}

// Network-aware component loading
interface NetworkAwareProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  className?: string
}

export function NetworkAware({ children, fallback, className }: NetworkAwareProps) {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine)
  const [connectionType, setConnectionType] = React.useState<string>('unknown')

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Detect connection type
    if ('connection' in navigator) {
      const connection = (navigator as any).connection
      setConnectionType(connection.effectiveType || 'unknown')
      
      const handleConnectionChange = () => {
        setConnectionType(connection.effectiveType || 'unknown')
      }
      
      connection.addEventListener('change', handleConnectionChange)
      
      return () => {
        window.removeEventListener('online', handleOnline)
        window.removeEventListener('offline', handleOffline)
        connection.removeEventListener('change', handleConnectionChange)
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Show fallback for slow connections or offline
  const shouldShowFallback = !isOnline || connectionType === 'slow-2g' || connectionType === '2g'

  return (
    <div className={className}>
      {shouldShowFallback && fallback ? fallback : children}
      
      {/* Connection indicator */}
      <div className="fixed top-2 right-2 z-50">
        {isOnline ? (
          <div className="flex items-center space-x-1 text-xs text-green-600">
            <Wifi className="h-3 w-3" />
            <span className="hidden sm:inline">{connectionType}</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1 text-xs text-red-600">
            <WifiOff className="h-3 w-3" />
            <span className="hidden sm:inline">Offline</span>
          </div>
        )}
      </div>
    </div>
  )
}

// Battery-aware optimizations
export function useBatteryOptimization() {
  const [batteryLevel, setBatteryLevel] = React.useState<number>(1)
  const [isCharging, setIsCharging] = React.useState<boolean>(true)
  const [shouldOptimize, setShouldOptimize] = React.useState<boolean>(false)

  React.useEffect(() => {
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        setBatteryLevel(battery.level)
        setIsCharging(battery.charging)
        setShouldOptimize(battery.level < 0.2 && !battery.charging)

        const handleLevelChange = () => {
          setBatteryLevel(battery.level)
          setShouldOptimize(battery.level < 0.2 && !battery.charging)
        }
        
        const handleChargingChange = () => {
          setIsCharging(battery.charging)
          setShouldOptimize(battery.level < 0.2 && !battery.charging)
        }

        battery.addEventListener('levelchange', handleLevelChange)
        battery.addEventListener('chargingchange', handleChargingChange)

        return () => {
          battery.removeEventListener('levelchange', handleLevelChange)
          battery.removeEventListener('chargingchange', handleChargingChange)
        }
      })
    }
  }, [])

  return {
    batteryLevel,
    isCharging,
    shouldOptimize,
    optimizationLevel: batteryLevel < 0.1 ? 'aggressive' : batteryLevel < 0.2 ? 'moderate' : 'none'
  }
}

// Reduced motion component
interface ReducedMotionProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function ReducedMotion({ children, fallback }: ReducedMotionProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false)

  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  return prefersReducedMotion && fallback ? fallback : children
}

// Performance-aware component
interface PerformanceAwareProps {
  children: React.ReactNode
  lowPerformanceFallback?: React.ReactNode
  className?: string
}

export function PerformanceAware({ 
  children, 
  lowPerformanceFallback, 
  className 
}: PerformanceAwareProps) {
  const [isLowPerformance, setIsLowPerformance] = React.useState(false)
  const { shouldOptimize } = useBatteryOptimization()

  React.useEffect(() => {
    // Detect low-performance devices
    const checkPerformance = () => {
      const hardwareConcurrency = navigator.hardwareConcurrency || 1
      const memory = (navigator as any).deviceMemory || 1
      
      // Consider low performance if:
      // - Less than 2 CPU cores
      // - Less than 2GB RAM
      // - Battery optimization needed
      const isLowPerf = hardwareConcurrency < 2 || memory < 2 || shouldOptimize
      setIsLowPerformance(isLowPerf)
    }

    checkPerformance()
  }, [shouldOptimize])

  return (
    <div className={className}>
      {isLowPerformance && lowPerformanceFallback ? lowPerformanceFallback : children}
      
      {/* Performance indicator */}
      {isLowPerformance && (
        <div className="fixed bottom-2 right-2 z-50">
          <div className="flex items-center space-x-1 text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded">
            <Zap className="h-3 w-3" />
            <span>Power saving</span>
          </div>
        </div>
      )}
    </div>
  )
}