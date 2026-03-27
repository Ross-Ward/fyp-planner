'use client';

import { useLocale } from 'next-intl';
import { useEffect } from 'react';
import { type Locale, localeConfig } from '@/i18n';

interface RTLProviderProps {
  children: React.ReactNode;
}

export function RTLProvider({ children }: RTLProviderProps) {
  const locale = useLocale() as Locale;
  const isRTL = localeConfig[locale].dir === 'rtl';

  useEffect(() => {
    // Set document direction
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;

    // Add RTL class to body for CSS targeting
    if (isRTL) {
      document.body.classList.add('rtl');
    } else {
      document.body.classList.remove('rtl');
    }

    // Set CSS custom property for direction
    document.documentElement.style.setProperty('--text-direction', isRTL ? 'rtl' : 'ltr');
    document.documentElement.style.setProperty('--start', isRTL ? 'right' : 'left');
    document.documentElement.style.setProperty('--end', isRTL ? 'left' : 'right');

    return () => {
      // Cleanup on unmount
      document.body.classList.remove('rtl');
    };
  }, [locale, isRTL]);

  return <>{children}</>;
}

// Hook to get RTL information
export function useRTL() {
  const locale = useLocale() as Locale;
  const isRTL = localeConfig[locale].dir === 'rtl';

  return {
    isRTL,
    dir: isRTL ? 'rtl' : 'ltr',
    textAlign: isRTL ? 'right' : 'left',
    marginStart: isRTL ? 'marginRight' : 'marginLeft',
    marginEnd: isRTL ? 'marginLeft' : 'marginRight',
    paddingStart: isRTL ? 'paddingRight' : 'paddingLeft',
    paddingEnd: isRTL ? 'paddingLeft' : 'paddingRight',
    borderStart: isRTL ? 'borderRight' : 'borderLeft',
    borderEnd: isRTL ? 'borderLeft' : 'borderRight',
    start: isRTL ? 'right' : 'left',
    end: isRTL ? 'left' : 'right'
  };
}

// Utility function to get direction-aware styles
export function getDirectionalStyle(isRTL: boolean) {
  return {
    textAlign: isRTL ? 'right' as const : 'left' as const,
    direction: isRTL ? 'rtl' as const : 'ltr' as const,
  };
}

// Component for direction-aware icons
interface DirectionalIconProps {
  icon: React.ComponentType<{ className?: string }>;
  className?: string;
  flipInRTL?: boolean;
}

export function DirectionalIcon({ 
  icon: Icon, 
  className = '', 
  flipInRTL = false 
}: DirectionalIconProps) {
  const { isRTL } = useRTL();
  
  const iconClassName = `${className} ${
    flipInRTL && isRTL ? 'scale-x-[-1]' : ''
  }`;

  return <Icon className={iconClassName} />;
}

// Component for direction-aware text
interface DirectionalTextProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export function DirectionalText({ 
  children, 
  className = '', 
  as: Component = 'span' 
}: DirectionalTextProps) {
  const { isRTL, textAlign } = useRTL();

  return (
    <Component 
      className={className}
      style={{ textAlign }}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {children}
    </Component>
  );
}

// Component for direction-aware layout
interface DirectionalLayoutProps {
  children: React.ReactNode;
  className?: string;
  reverse?: boolean;
}

export function DirectionalLayout({ 
  children, 
  className = '', 
  reverse = false 
}: DirectionalLayoutProps) {
  const { isRTL } = useRTL();
  
  const shouldReverse = reverse ? !isRTL : isRTL;
  const flexDirection = shouldReverse ? 'flex-row-reverse' : 'flex-row';

  return (
    <div className={`${className} flex`} style={{ flexDirection }}>
      {children}
    </div>
  );
}