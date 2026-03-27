'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Contrast } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface HighContrastToggleProps {
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

export function HighContrastToggle({
  className,
  variant = 'outline',
  size = 'default'
}: HighContrastToggleProps) {
  const t = useTranslations('accessibility');
  const [isHighContrast, setIsHighContrast] = useState(false);

  useEffect(() => {
    // Check initial high contrast preference
    const mediaQuery = window.matchMedia('(prefers-contrast: high)');
    const storedPreference = localStorage.getItem('high-contrast-mode');
    
    const initialState = storedPreference 
      ? storedPreference === 'true'
      : mediaQuery.matches;
    
    setIsHighContrast(initialState);
    applyHighContrastMode(initialState);

    // Listen for system preference changes
    const handleChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('high-contrast-mode')) {
        setIsHighContrast(e.matches);
        applyHighContrastMode(e.matches);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const applyHighContrastMode = (enabled: boolean) => {
    if (enabled) {
      document.documentElement.classList.add('high-contrast');
      document.documentElement.style.setProperty('--high-contrast', '1');
    } else {
      document.documentElement.classList.remove('high-contrast');
      document.documentElement.style.removeProperty('--high-contrast');
    }
  };

  const toggleHighContrast = () => {
    const newState = !isHighContrast;
    setIsHighContrast(newState);
    applyHighContrastMode(newState);
    localStorage.setItem('high-contrast-mode', newState.toString());

    // Announce the change
    const message = newState 
      ? 'High contrast mode enabled'
      : 'High contrast mode disabled';
    
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={toggleHighContrast}
      className={cn(
        'flex items-center gap-2',
        isHighContrast && 'ring-2 ring-offset-2 ring-primary',
        className
      )}
      aria-label={
        isHighContrast 
          ? 'Disable high contrast mode'
          : 'Enable high contrast mode'
      }
      aria-pressed={isHighContrast}
    >
      <Contrast className="h-4 w-4" />
      <span className="sr-only sm:not-sr-only">
        {isHighContrast ? 'High Contrast On' : 'High Contrast'}
      </span>
    </Button>
  );
}

// Hook for high contrast state
export function useHighContrast() {
  const [isHighContrast, setIsHighContrast] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: high)');
    const storedPreference = localStorage.getItem('high-contrast-mode');
    
    const initialState = storedPreference 
      ? storedPreference === 'true'
      : mediaQuery.matches;
    
    setIsHighContrast(initialState);

    const handleChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('high-contrast-mode')) {
        setIsHighContrast(e.matches);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleHighContrast = () => {
    const newState = !isHighContrast;
    setIsHighContrast(newState);
    
    if (newState) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
    
    localStorage.setItem('high-contrast-mode', newState.toString());
  };

  return {
    isHighContrast,
    toggleHighContrast
  };
}