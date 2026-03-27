'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Zap, ZapOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface ReducedMotionToggleProps {
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

export function ReducedMotionToggle({
  className,
  variant = 'outline',
  size = 'default'
}: ReducedMotionToggleProps) {
  const t = useTranslations('accessibility');
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  useEffect(() => {
    // Check initial reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const storedPreference = localStorage.getItem('reduced-motion');
    
    const initialState = storedPreference 
      ? storedPreference === 'true'
      : mediaQuery.matches;
    
    setIsReducedMotion(initialState);
    applyReducedMotion(initialState);

    // Listen for system preference changes
    const handleChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('reduced-motion')) {
        setIsReducedMotion(e.matches);
        applyReducedMotion(e.matches);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const applyReducedMotion = (enabled: boolean) => {
    if (enabled) {
      document.documentElement.classList.add('reduce-motion');
      document.documentElement.style.setProperty('--animation-duration', '0s');
      document.documentElement.style.setProperty('--transition-duration', '0s');
    } else {
      document.documentElement.classList.remove('reduce-motion');
      document.documentElement.style.removeProperty('--animation-duration');
      document.documentElement.style.removeProperty('--transition-duration');
    }
  };

  const toggleReducedMotion = () => {
    const newState = !isReducedMotion;
    setIsReducedMotion(newState);
    applyReducedMotion(newState);
    localStorage.setItem('reduced-motion', newState.toString());

    // Announce the change
    const message = newState 
      ? 'Reduced motion enabled - animations disabled'
      : 'Reduced motion disabled - animations enabled';
    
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
      onClick={toggleReducedMotion}
      className={cn(
        'flex items-center gap-2',
        isReducedMotion && 'ring-2 ring-offset-2 ring-primary',
        className
      )}
      aria-label={
        isReducedMotion 
          ? 'Enable animations and motion'
          : 'Reduce motion and disable animations'
      }
      aria-pressed={isReducedMotion}
    >
      {isReducedMotion ? (
        <ZapOff className="h-4 w-4" />
      ) : (
        <Zap className="h-4 w-4" />
      )}
      <span className="sr-only sm:not-sr-only">
        {isReducedMotion ? 'Motion Reduced' : 'Full Motion'}
      </span>
    </Button>
  );
}

// Hook for reduced motion state
export function useReducedMotion() {
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const storedPreference = localStorage.getItem('reduced-motion');
    
    const initialState = storedPreference 
      ? storedPreference === 'true'
      : mediaQuery.matches;
    
    setIsReducedMotion(initialState);

    const handleChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('reduced-motion')) {
        setIsReducedMotion(e.matches);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleReducedMotion = () => {
    const newState = !isReducedMotion;
    setIsReducedMotion(newState);
    
    if (newState) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
    
    localStorage.setItem('reduced-motion', newState.toString());
  };

  return {
    isReducedMotion,
    toggleReducedMotion,
    // Utility function to conditionally apply animations
    shouldAnimate: !isReducedMotion
  };
}