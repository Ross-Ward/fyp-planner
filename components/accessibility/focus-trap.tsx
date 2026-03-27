'use client';

import { useEffect, useRef } from 'react';
import { FocusManager } from '@/lib/accessibility/accessibility-utils';

interface FocusTrapProps {
  children: React.ReactNode;
  active?: boolean;
  restoreFocus?: boolean;
  initialFocus?: HTMLElement | null;
}

export function FocusTrap({ 
  children, 
  active = true, 
  restoreFocus = true,
  initialFocus 
}: FocusTrapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!active || !containerRef.current) return;

    // Store current focus if we should restore it later
    if (restoreFocus) {
      FocusManager.storeFocus();
    }

    // Set up focus trap
    cleanupRef.current = FocusManager.trapFocus(containerRef.current);

    // Focus initial element if specified
    if (initialFocus) {
      initialFocus.focus();
    }

    return () => {
      // Clean up focus trap
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }

      // Restore focus if requested
      if (restoreFocus) {
        FocusManager.restoreFocus();
      }
    };
  }, [active, restoreFocus, initialFocus]);

  return (
    <div ref={containerRef} data-focus-trap={active}>
      {children}
    </div>
  );
}

// Hook for managing focus trap
export function useFocusTrap(active: boolean = true) {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!active || !containerRef.current) return;

    const cleanup = FocusManager.trapFocus(containerRef.current);
    return cleanup;
  }, [active]);

  return containerRef;
}