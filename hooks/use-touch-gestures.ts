"use client"

import * as React from "react"

interface TouchGestureOptions {
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
  onTap?: () => void
  onDoubleTap?: () => void
  onLongPress?: () => void
  onPinch?: (scale: number) => void
  threshold?: number
  longPressDelay?: number
}

interface TouchPoint {
  x: number
  y: number
  timestamp: number
}

export function useTouchGestures(
  ref: React.RefObject<HTMLElement>,
  options: TouchGestureOptions = {}
) {
  const {
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    onTap,
    onDoubleTap,
    onLongPress,
    onPinch,
    threshold = 50,
    longPressDelay = 500
  } = options

  const touchStart = React.useRef<TouchPoint | null>(null)
  const touchEnd = React.useRef<TouchPoint | null>(null)
  const lastTap = React.useRef<number>(0)
  const longPressTimer = React.useRef<NodeJS.Timeout>()
  const initialDistance = React.useRef<number>(0)

  const handleTouchStart = React.useCallback((e: TouchEvent) => {
    const touch = e.touches[0]
    touchStart.current = {
      x: touch.clientX,
      y: touch.clientY,
      timestamp: Date.now()
    }

    // Handle long press
    if (onLongPress) {
      longPressTimer.current = setTimeout(() => {
        onLongPress()
      }, longPressDelay)
    }

    // Handle pinch gesture
    if (e.touches.length === 2 && onPinch) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      initialDistance.current = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      )
    }
  }, [onLongPress, onPinch, longPressDelay])

  const handleTouchMove = React.useCallback((e: TouchEvent) => {
    // Clear long press timer on move
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
    }

    // Handle pinch gesture
    if (e.touches.length === 2 && onPinch && initialDistance.current > 0) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const currentDistance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      )
      const scale = currentDistance / initialDistance.current
      onPinch(scale)
    }
  }, [onPinch])

  const handleTouchEnd = React.useCallback((e: TouchEvent) => {
    // Clear long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
    }

    if (!touchStart.current) return

    const touch = e.changedTouches[0]
    touchEnd.current = {
      x: touch.clientX,
      y: touch.clientY,
      timestamp: Date.now()
    }

    const deltaX = touchEnd.current.x - touchStart.current.x
    const deltaY = touchEnd.current.y - touchStart.current.y
    const deltaTime = touchEnd.current.timestamp - touchStart.current.timestamp

    // Check for swipe gestures
    if (Math.abs(deltaX) > threshold || Math.abs(deltaY) > threshold) {
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal swipe
        if (deltaX > 0 && onSwipeRight) {
          onSwipeRight()
        } else if (deltaX < 0 && onSwipeLeft) {
          onSwipeLeft()
        }
      } else {
        // Vertical swipe
        if (deltaY > 0 && onSwipeDown) {
          onSwipeDown()
        } else if (deltaY < 0 && onSwipeUp) {
          onSwipeUp()
        }
      }
    } else if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
      // Tap gesture
      const now = Date.now()
      const timeSinceLastTap = now - lastTap.current

      if (timeSinceLastTap < 300 && onDoubleTap) {
        // Double tap
        onDoubleTap()
        lastTap.current = 0 // Reset to prevent triple tap
      } else if (onTap) {
        // Single tap
        setTimeout(() => {
          if (Date.now() - lastTap.current > 300) {
            onTap()
          }
        }, 300)
        lastTap.current = now
      }
    }

    // Reset
    touchStart.current = null
    touchEnd.current = null
    initialDistance.current = 0
  }, [onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, onTap, onDoubleTap, threshold])

  React.useEffect(() => {
    const element = ref.current
    if (!element) return

    element.addEventListener('touchstart', handleTouchStart, { passive: false })
    element.addEventListener('touchmove', handleTouchMove, { passive: false })
    element.addEventListener('touchend', handleTouchEnd, { passive: false })

    return () => {
      element.removeEventListener('touchstart', handleTouchStart)
      element.removeEventListener('touchmove', handleTouchMove)
      element.removeEventListener('touchend', handleTouchEnd)
    }
  }, [handleTouchStart, handleTouchMove, handleTouchEnd])
}

// Hook for pull-to-refresh functionality
export function usePullToRefresh(
  ref: React.RefObject<HTMLElement>,
  onRefresh: () => Promise<void> | void,
  threshold: number = 80
) {
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [pullDistance, setPullDistance] = React.useState(0)
  const startY = React.useRef<number>(0)
  const currentY = React.useRef<number>(0)

  const handleTouchStart = React.useCallback((e: TouchEvent) => {
    if (ref.current?.scrollTop === 0) {
      startY.current = e.touches[0].clientY
    }
  }, [ref])

  const handleTouchMove = React.useCallback((e: TouchEvent) => {
    if (startY.current === 0 || isRefreshing) return

    currentY.current = e.touches[0].clientY
    const diff = currentY.current - startY.current

    if (diff > 0 && ref.current?.scrollTop === 0) {
      e.preventDefault()
      setPullDistance(Math.min(diff, threshold * 1.5))
    }
  }, [threshold, isRefreshing, ref])

  const handleTouchEnd = React.useCallback(async () => {
    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true)
      try {
        await onRefresh()
      } finally {
        setIsRefreshing(false)
      }
    }
    
    setPullDistance(0)
    startY.current = 0
    currentY.current = 0
  }, [pullDistance, threshold, isRefreshing, onRefresh])

  React.useEffect(() => {
    const element = ref.current
    if (!element) return

    element.addEventListener('touchstart', handleTouchStart, { passive: false })
    element.addEventListener('touchmove', handleTouchMove, { passive: false })
    element.addEventListener('touchend', handleTouchEnd, { passive: false })

    return () => {
      element.removeEventListener('touchstart', handleTouchStart)
      element.removeEventListener('touchmove', handleTouchMove)
      element.removeEventListener('touchend', handleTouchEnd)
    }
  }, [handleTouchStart, handleTouchMove, handleTouchEnd])

  return {
    isRefreshing,
    pullDistance,
    shouldShowRefreshIndicator: pullDistance > 0
  }
}

// Hook for infinite scroll
export function useInfiniteScroll(
  ref: React.RefObject<HTMLElement>,
  onLoadMore: () => Promise<void> | void,
  threshold: number = 100
) {
  const [isLoading, setIsLoading] = React.useState(false)
  const [hasMore, setHasMore] = React.useState(true)

  const handleScroll = React.useCallback(async () => {
    const element = ref.current
    if (!element || isLoading || !hasMore) return

    const { scrollTop, scrollHeight, clientHeight } = element
    
    if (scrollHeight - scrollTop - clientHeight < threshold) {
      setIsLoading(true)
      try {
        await onLoadMore()
      } finally {
        setIsLoading(false)
      }
    }
  }, [isLoading, hasMore, threshold, onLoadMore])

  React.useEffect(() => {
    const element = ref.current
    if (!element) return

    element.addEventListener('scroll', handleScroll, { passive: true })
    return () => element.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  return {
    isLoading,
    hasMore,
    setHasMore
  }
}