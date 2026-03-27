'use client';

import { useState, useTransition } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Globe, Check } from 'lucide-react';
import { locales, localeConfig, type Locale } from '@/i18n';
import { storeLocalePreference } from '@/lib/i18n/locale-detection';

interface LanguageSwitcherProps {
  variant?: 'default' | 'compact';
  showFlag?: boolean;
  showText?: boolean;
}

export function LanguageSwitcher({ 
  variant = 'default', 
  showFlag = true, 
  showText = true 
}: LanguageSwitcherProps) {
  const t = useTranslations('settings');
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);

  const currentLocaleConfig = localeConfig[locale];

  const handleLocaleChange = (newLocale: Locale) => {
    if (newLocale === locale) return;

    // Store preference
    storeLocalePreference(newLocale);

    // Update URL
    startTransition(() => {
      // Remove current locale from pathname
      const segments = pathname.split('/');
      const hasLocaleInPath = locales.includes(segments[1] as Locale);
      const pathWithoutLocale = hasLocaleInPath 
        ? '/' + segments.slice(2).join('/')
        : pathname;

      // Add new locale to path (except for default locale)
      const newPath = newLocale === 'en' 
        ? pathWithoutLocale
        : `/${newLocale}${pathWithoutLocale}`;

      router.push(newPath);
      router.refresh();
    });

    setIsOpen(false);
  };

  if (variant === 'compact') {
    return (
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            disabled={isPending}
            className="h-8 w-8 p-0"
            aria-label={t('language')}
          >
            {showFlag ? (
              <span className="text-sm">{currentLocaleConfig.flag}</span>
            ) : (
              <Globe className="h-4 w-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {locales.map((loc) => {
            const config = localeConfig[loc];
            return (
              <DropdownMenuItem
                key={loc}
                onClick={() => handleLocaleChange(loc)}
                className="flex items-center justify-between cursor-pointer"
                disabled={isPending}
              >
                <div className="flex items-center gap-2">
                  <span>{config.flag}</span>
                  <span>{config.name}</span>
                </div>
                {loc === locale && <Check className="h-4 w-4" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          disabled={isPending}
          className="flex items-center gap-2"
          aria-label={t('language')}
        >
          {showFlag && <span>{currentLocaleConfig.flag}</span>}
          {showText && <span>{currentLocaleConfig.name}</span>}
          <Globe className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {locales.map((loc) => {
          const config = localeConfig[loc];
          return (
            <DropdownMenuItem
              key={loc}
              onClick={() => handleLocaleChange(loc)}
              className="flex items-center justify-between cursor-pointer"
              disabled={isPending}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{config.flag}</span>
                <div className="flex flex-col">
                  <span className="font-medium">{config.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {config.dir === 'rtl' ? 'RTL' : 'LTR'}
                  </span>
                </div>
              </div>
              {loc === locale && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Hook for programmatic locale switching
export function useLanguageSwitcher() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const switchLanguage = (newLocale: Locale) => {
    if (newLocale === locale) return;

    storeLocalePreference(newLocale);

    startTransition(() => {
      const segments = pathname.split('/');
      const hasLocaleInPath = locales.includes(segments[1] as Locale);
      const pathWithoutLocale = hasLocaleInPath 
        ? '/' + segments.slice(2).join('/')
        : pathname;

      const newPath = newLocale === 'en' 
        ? pathWithoutLocale
        : `/${newLocale}${pathWithoutLocale}`;

      router.push(newPath);
      router.refresh();
    });
  };

  return {
    currentLocale: locale,
    switchLanguage,
    isPending,
    availableLocales: locales,
    localeConfig
  };
}