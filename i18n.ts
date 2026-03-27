import { getRequestConfig } from 'next-intl/server';

// Can be imported from a shared config
export const locales = ['en', 'es', 'fr', 'de', 'zh', 'ar', 'ja', 'ko', 'pt', 'ru'] as const;
export type Locale = typeof locales[number];

export const defaultLocale: Locale = 'en';

// Locale configuration with RTL support
export const localeConfig = {
  en: { name: 'English', dir: 'ltr', flag: '🇺🇸' },
  es: { name: 'Español', dir: 'ltr', flag: '🇪🇸' },
  fr: { name: 'Français', dir: 'ltr', flag: '🇫🇷' },
  de: { name: 'Deutsch', dir: 'ltr', flag: '🇩🇪' },
  zh: { name: '中文', dir: 'ltr', flag: '🇨🇳' },
  ar: { name: 'العربية', dir: 'rtl', flag: '🇸🇦' },
  ja: { name: '日本語', dir: 'ltr', flag: '🇯🇵' },
  ko: { name: '한국어', dir: 'ltr', flag: '🇰🇷' },
  pt: { name: 'Português', dir: 'ltr', flag: '🇧🇷' },
  ru: { name: 'Русский', dir: 'ltr', flag: '🇷🇺' },
} as const;

export default getRequestConfig(async ({ locale }) => {
  // Validate that the incoming `locale` parameter is valid
  if (!locales.includes(locale as Locale)) {
    // Use default locale instead of throwing notFound
    locale = 'en';
  }

  return {
    messages: (await import(`./messages/${locale}.json`)).default,
    timeZone: 'UTC',
    now: new Date(),
    formats: {
      dateTime: {
        short: {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        },
        long: {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: 'numeric',
          minute: 'numeric'
        }
      },
      number: {
        precise: {
          maximumFractionDigits: 5
        }
      },
      list: {
        enumeration: {
          style: 'long',
          type: 'conjunction'
        }
      }
    }
  };
});