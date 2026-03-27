'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface LiveRegionProps {
  children?: React.ReactNode;
  priority?: 'polite' | 'assertive' | 'off';
  atomic?: boolean;
  relevant?: 'additions' | 'removals' | 'text' | 'all';
  className?: string;
  id?: string;
}

export function LiveRegion({
  children,
  priority = 'polite',
  atomic = true,
  relevant = 'all',
  className,
  id
}: LiveRegionProps) {
  const regionRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={regionRef}
      id={id}
      aria-live={priority}
      aria-atomic={atomic}
      aria-relevant={relevant}
      className={cn(
        'sr-only',
        // Ensure the live region is accessible but not visible
        'absolute w-[1px] h-[1px] p-0 -m-[1px] overflow-hidden',
        'clip-[rect(0,0,0,0)] whitespace-nowrap border-0',
        className
      )}
    >
      {children}
    </div>
  );
}

// Hook for managing live region announcements
export function useLiveRegion(priority: 'polite' | 'assertive' = 'polite') {
  const regionRef = useRef<HTMLDivElement>(null);

  const announce = (message: string) => {
    if (regionRef.current) {
      regionRef.current.textContent = message;
      
      // Clear the message after a delay to allow for re-announcements
      setTimeout(() => {
        if (regionRef.current) {
          regionRef.current.textContent = '';
        }
      }, 1000);
    }
  };

  const LiveRegionComponent = () => (
    <LiveRegion ref={regionRef} priority={priority} />
  );

  return { announce, LiveRegionComponent };
}

// Status message component for form validation, loading states, etc.
interface StatusMessageProps {
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  visible?: boolean;
  className?: string;
}

export function StatusMessage({
  message,
  type = 'info',
  visible = true,
  className
}: StatusMessageProps) {
  const priority = type === 'error' ? 'assertive' : 'polite';

  if (!visible || !message) return null;

  return (
    <LiveRegion
      priority={priority}
      className={cn(
        'status-message',
        {
          'text-blue-600': type === 'info',
          'text-green-600': type === 'success',
          'text-yellow-600': type === 'warning',
          'text-red-600': type === 'error',
        },
        className
      )}
    >
      {message}
    </LiveRegion>
  );
}

// Loading announcement component
interface LoadingAnnouncementProps {
  isLoading: boolean;
  message?: string;
  completedMessage?: string;
}

export function LoadingAnnouncement({
  isLoading,
  message = 'Loading...',
  completedMessage = 'Loading complete'
}: LoadingAnnouncementProps) {
  const prevLoadingRef = useRef(isLoading);

  useEffect(() => {
    // Announce when loading completes
    if (prevLoadingRef.current && !isLoading && completedMessage) {
      // Small delay to ensure the announcement is heard
      setTimeout(() => {
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.className = 'sr-only';
        announcement.textContent = completedMessage;
        document.body.appendChild(announcement);
        
        setTimeout(() => {
          document.body.removeChild(announcement);
        }, 1000);
      }, 100);
    }
    
    prevLoadingRef.current = isLoading;
  }, [isLoading, completedMessage]);

  if (!isLoading) return null;

  return (
    <LiveRegion priority="polite">
      {message}
    </LiveRegion>
  );
}