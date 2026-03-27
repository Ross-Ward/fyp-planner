'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface SkipLinksProps {
  links?: Array<{
    href: string;
    label: string;
  }>;
  className?: string;
}

export function SkipLinks({ links, className }: SkipLinksProps) {
  const t = useTranslations('accessibility');

  const defaultLinks = [
    { href: '#main-content', label: t('skip_to_content') },
    { href: '#main-navigation', label: t('skip_to_navigation') },
  ];

  const skipLinks = links || defaultLinks;

  return (
    <div className={cn('skip-links', className)}>
      {skipLinks.map((link, index) => (
        <a
          key={index}
          href={link.href}
          className={cn(
            // Hidden by default, visible on focus
            'absolute left-0 top-0 z-[9999]',
            'translate-y-[-100%] focus:translate-y-0',
            'bg-primary text-primary-foreground',
            'px-4 py-2 text-sm font-medium',
            'transition-transform duration-150',
            'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            'sr-only focus:not-sr-only'
          )}
          onFocus={(e) => {
            // Ensure the link is visible when focused
            e.currentTarget.classList.remove('sr-only');
          }}
          onBlur={(e) => {
            // Hide the link when focus is lost
            e.currentTarget.classList.add('sr-only');
          }}
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}

// Hook to register skip link targets
export function useSkipLinkTarget(id: string) {
  return {
    id,
    tabIndex: -1,
    'data-skip-target': true,
  };
}