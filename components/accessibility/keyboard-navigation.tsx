'use client';

import { useEffect, useRef, useState } from 'react';
import { KeyboardNavigation } from '@/lib/accessibility/accessibility-utils';

interface KeyboardNavigationProps {
  children: React.ReactNode;
  orientation?: 'horizontal' | 'vertical' | 'both';
  wrap?: boolean;
  columns?: number;
  onSelectionChange?: (index: number) => void;
  className?: string;
}

export function KeyboardNavigationContainer({
  children,
  orientation = 'vertical',
  wrap = true,
  columns = 1,
  onSelectionChange,
  className
}: KeyboardNavigationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const items = Array.from(
        container.querySelectorAll('[data-keyboard-nav-item]')
      ) as HTMLElement[];

      if (items.length === 0) return;

      const newIndex = KeyboardNavigation.handleArrowNavigation(
        event,
        items,
        currentIndex,
        { orientation, wrap, columns }
      );

      if (newIndex !== currentIndex) {
        setCurrentIndex(newIndex);
        onSelectionChange?.(newIndex);
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, orientation, wrap, columns, onSelectionChange]);

  return (
    <div
      ref={containerRef}
      className={className}
      role="grid"
      aria-orientation={orientation}
    >
      {children}
    </div>
  );
}

// Individual navigation item
interface KeyboardNavigationItemProps {
  children: React.ReactNode;
  index: number;
  onActivate?: () => void;
  className?: string;
  disabled?: boolean;
}

export function KeyboardNavigationItem({
  children,
  index,
  onActivate,
  className,
  disabled = false
}: KeyboardNavigationItemProps) {
  const itemRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (disabled) return;

    KeyboardNavigation.handleActivation(event, () => {
      onActivate?.();
    });
  };

  return (
    <div
      ref={itemRef}
      data-keyboard-nav-item
      data-index={index}
      className={className}
      tabIndex={disabled ? -1 : 0}
      role="gridcell"
      aria-disabled={disabled}
      onKeyDown={handleKeyDown}
      onClick={disabled ? undefined : onActivate}
    >
      {children}
    </div>
  );
}

// Hook for keyboard navigation
export function useKeyboardNavigation(
  items: HTMLElement[],
  options: {
    orientation?: 'horizontal' | 'vertical' | 'both';
    wrap?: boolean;
    columns?: number;
  } = {}
) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleKeyDown = (event: KeyboardEvent) => {
    const newIndex = KeyboardNavigation.handleArrowNavigation(
      event,
      items,
      currentIndex,
      options
    );
    
    if (newIndex !== currentIndex) {
      setCurrentIndex(newIndex);
    }
  };

  return {
    currentIndex,
    setCurrentIndex,
    handleKeyDown
  };
}