"use client"

import * as React from "react"
import { ChevronDown, RefreshCw, Loader2, X, Check } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { usePullToRefresh, useInfiniteScroll } from "@/hooks/use-touch-gestures"

// Pull to Refresh Component
interface PullToRefreshProps {
  children: React.ReactNode
  onRefresh: () => Promise<void> | void
  className?: string
}

export function PullToRefresh({ children, onRefresh, className }: PullToRefreshProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const { isRefreshing, pullDistance, shouldShowRefreshIndicator } = usePullToRefresh(
    containerRef,
    onRefresh
  )

  return (
    <div ref={containerRef} className={cn("relative overflow-auto", className)}>
      {/* Pull to refresh indicator */}
      {shouldShowRefreshIndicator && (
        <div 
          className="absolute top-0 left-0 right-0 flex items-center justify-center bg-background/90 backdrop-blur z-10 transition-all duration-200"
          style={{ 
            height: `${Math.min(pullDistance, 80)}px`,
            transform: `translateY(-${80 - Math.min(pullDistance, 80)}px)`
          }}
        >
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            {isRefreshing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Refreshing...</span>
              </>
            ) : pullDistance >= 80 ? (
              <>
                <RefreshCw className="h-4 w-4" />
                <span>Release to refresh</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                <span>Pull to refresh</span>
              </>
            )}
          </div>
        </div>
      )}
      
      {children}
    </div>
  )
}

// Infinite Scroll Component
interface InfiniteScrollProps {
  children: React.ReactNode
  onLoadMore: () => Promise<void> | void
  hasMore?: boolean
  loading?: boolean
  className?: string
}

export function InfiniteScroll({ 
  children, 
  onLoadMore, 
  hasMore = true, 
  loading = false,
  className 
}: InfiniteScrollProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const { isLoading, setHasMore } = useInfiniteScroll(containerRef, onLoadMore)

  React.useEffect(() => {
    setHasMore(hasMore)
  }, [hasMore, setHasMore])

  return (
    <div ref={containerRef} className={cn("overflow-auto", className)}>
      {children}
      
      {/* Loading indicator */}
      {(isLoading || loading) && hasMore && (
        <div className="flex items-center justify-center py-4">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading more...</span>
          </div>
        </div>
      )}
      
      {/* End of list indicator */}
      {!hasMore && (
        <div className="flex items-center justify-center py-4">
          <div className="text-sm text-muted-foreground">
            No more items to load
          </div>
        </div>
      )}
    </div>
  )
}

// Swipeable Card Component
interface SwipeableCardProps {
  children: React.ReactNode
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  leftAction?: {
    icon: React.ComponentType<{ className?: string }>
    label: string
    color: string
  }
  rightAction?: {
    icon: React.ComponentType<{ className?: string }>
    label: string
    color: string
  }
  className?: string
}

export function SwipeableCard({
  children,
  onSwipeLeft,
  onSwipeRight,
  leftAction,
  rightAction,
  className
}: SwipeableCardProps) {
  const [swipeOffset, setSwipeOffset] = React.useState(0)
  const [isDragging, setIsDragging] = React.useState(false)
  const startX = React.useRef<number>(0)
  const currentX = React.useRef<number>(0)

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    
    currentX.current = e.touches[0].clientX
    const diff = currentX.current - startX.current
    setSwipeOffset(Math.max(-120, Math.min(120, diff)))
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
    
    if (Math.abs(swipeOffset) > 60) {
      if (swipeOffset > 0 && onSwipeRight) {
        onSwipeRight()
      } else if (swipeOffset < 0 && onSwipeLeft) {
        onSwipeLeft()
      }
    }
    
    setSwipeOffset(0)
  }

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* Left action */}
      {leftAction && (
        <div 
          className={cn(
            "absolute left-0 top-0 bottom-0 flex items-center justify-center w-24 transition-opacity",
            leftAction.color,
            swipeOffset > 0 ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="flex flex-col items-center space-y-1">
            <leftAction.icon className="h-5 w-5 text-white" />
            <span className="text-xs text-white">{leftAction.label}</span>
          </div>
        </div>
      )}
      
      {/* Right action */}
      {rightAction && (
        <div 
          className={cn(
            "absolute right-0 top-0 bottom-0 flex items-center justify-center w-24 transition-opacity",
            rightAction.color,
            swipeOffset < 0 ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="flex flex-col items-center space-y-1">
            <rightAction.icon className="h-5 w-5 text-white" />
            <span className="text-xs text-white">{rightAction.label}</span>
          </div>
        </div>
      )}
      
      {/* Card content */}
      <div
        className="bg-background transition-transform duration-200 ease-out"
        style={{ 
          transform: `translateX(${swipeOffset}px)`,
          transition: isDragging ? 'none' : 'transform 0.2s ease-out'
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {children}
      </div>
    </div>
  )
}

// Bottom Sheet Component
interface BottomSheetProps {
  children: React.ReactNode
  isOpen: boolean
  onClose: () => void
  title?: string
  className?: string
}

export function BottomSheet({ children, isOpen, onClose, title, className }: BottomSheetProps) {
  const [startY, setStartY] = React.useState<number>(0)
  const [currentY, setCurrentY] = React.useState<number>(0)
  const [isDragging, setIsDragging] = React.useState(false)

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartY(e.touches[0].clientY)
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    setCurrentY(e.touches[0].clientY)
  }

  const handleTouchEnd = () => {
    if (isDragging && currentY - startY > 100) {
      onClose()
    }
    setIsDragging(false)
    setStartY(0)
    setCurrentY(0)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Sheet */}
      <div 
        className={cn(
          "absolute bottom-0 left-0 right-0 bg-background rounded-t-xl shadow-xl",
          "transform transition-transform duration-300 ease-out",
          isDragging && currentY > startY ? "transition-none" : "",
          className
        )}
        style={{
          transform: isDragging && currentY > startY 
            ? `translateY(${Math.max(0, currentY - startY)}px)` 
            : 'translateY(0)'
        }}
      >
        {/* Handle */}
        <div 
          className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="w-12 h-1 bg-muted-foreground/30 rounded-full" />
        </div>
        
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between px-4 pb-4 border-b">
            <h3 className="text-lg font-semibold">{title}</h3>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        
        {/* Content */}
        <div className="max-h-[80vh] overflow-auto">
          {children}
        </div>
        
        {/* Safe area for devices with home indicator */}
        <div className="h-safe-area-inset-bottom" />
      </div>
    </div>
  )
}

// Floating Action Button
interface FloatingActionButtonProps {
  onClick: () => void
  icon: React.ComponentType<{ className?: string }>
  label?: string
  className?: string
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center'
}

export function FloatingActionButton({
  onClick,
  icon: Icon,
  label,
  className,
  position = 'bottom-right'
}: FloatingActionButtonProps) {
  const positionClasses = {
    'bottom-right': 'bottom-20 right-4',
    'bottom-left': 'bottom-20 left-4',
    'bottom-center': 'bottom-20 left-1/2 transform -translate-x-1/2'
  }

  return (
    <Button
      onClick={onClick}
      className={cn(
        "fixed z-40 h-14 w-14 rounded-full shadow-lg md:hidden",
        "active:scale-95 transition-transform",
        positionClasses[position],
        className
      )}
      size="icon"
    >
      <Icon className="h-6 w-6" />
      {label && <span className="sr-only">{label}</span>}
    </Button>
  )
}

// Toast notification for mobile
interface MobileToastProps {
  message: string
  type?: 'success' | 'error' | 'info'
  isVisible: boolean
  onClose: () => void
  duration?: number
}

export function MobileToast({ 
  message, 
  type = 'info', 
  isVisible, 
  onClose, 
  duration = 3000 
}: MobileToastProps) {
  React.useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(onClose, duration)
      return () => clearTimeout(timer)
    }
  }, [isVisible, duration, onClose])

  if (!isVisible) return null

  const typeStyles = {
    success: 'bg-green-500 text-white',
    error: 'bg-red-500 text-white',
    info: 'bg-background border text-foreground'
  }

  const typeIcons = {
    success: Check,
    error: X,
    info: null
  }

  const Icon = typeIcons[type]

  return (
    <div className="fixed top-4 left-4 right-4 z-50 md:hidden animate-slide-down">
      <div className={cn(
        "flex items-center space-x-3 p-4 rounded-lg shadow-lg",
        typeStyles[type]
      )}>
        {Icon && <Icon className="h-5 w-5 flex-shrink-0" />}
        <p className="flex-1 text-sm font-medium">{message}</p>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 hover:bg-white/20"
          onClick={onClose}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  )
}