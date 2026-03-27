import { type Locale } from '@/i18n';

// Translation key type for better type safety
export type TranslationKey = string;

// Translation parameters type
export type TranslationParams = Record<string, string | number>;

// Translation namespace type
export type TranslationNamespace = 
  | 'common'
  | 'navigation'
  | 'auth'
  | 'dashboard'
  | 'projects'
  | 'tasks'
  | 'files'
  | 'messages'
  | 'calendar'
  | 'notifications'
  | 'settings'
  | 'accessibility'
  | 'errors'
  | 'success';

// Pluralization rules for different languages
export const pluralizationRules: Record<Locale, (count: number) => 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'> = {
  en: (count) => {
    if (count === 0) return 'zero';
    if (count === 1) return 'one';
    return 'other';
  },
  es: (count) => {
    if (count === 0) return 'zero';
    if (count === 1) return 'one';
    return 'other';
  },
  fr: (count) => {
    if (count === 0) return 'zero';
    if (count <= 1) return 'one';
    return 'other';
  },
  de: (count) => {
    if (count === 0) return 'zero';
    if (count === 1) return 'one';
    return 'other';
  },
  zh: (count) => {
    return 'other'; // Chinese doesn't have plural forms
  },
  ar: (count) => {
    if (count === 0) return 'zero';
    if (count === 1) return 'one';
    if (count === 2) return 'two';
    if (count >= 3 && count <= 10) return 'few';
    if (count >= 11 && count <= 99) return 'many';
    return 'other';
  },
  ja: (count) => {
    return 'other'; // Japanese doesn't have plural forms
  },
  ko: (count) => {
    return 'other'; // Korean doesn't have plural forms
  },
  pt: (count) => {
    if (count === 0) return 'zero';
    if (count === 1) return 'one';
    return 'other';
  },
  ru: (count) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    
    if (count === 0) return 'zero';
    if (mod10 === 1 && mod100 !== 11) return 'one';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'few';
    return 'many';
  }
};

// Helper function to get plural form
export function getPluralForm(count: number, locale: Locale): string {
  const rule = pluralizationRules[locale];
  return rule(count);
}

// Helper function to interpolate translation parameters
export function interpolateTranslation(
  template: string, 
  params: TranslationParams = {}
): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    const value = params[key];
    return value !== undefined ? String(value) : match;
  });
}

// Helper function to get nested translation key
export function getNestedTranslation(
  translations: any, 
  key: string, 
  defaultValue?: string
): string {
  const keys = key.split('.');
  let result = translations;
  
  for (const k of keys) {
    if (result && typeof result === 'object' && k in result) {
      result = result[k];
    } else {
      return defaultValue || key;
    }
  }
  
  return typeof result === 'string' ? result : defaultValue || key;
}

// Helper function to format relative time
export function formatRelativeTime(
  date: Date, 
  locale: Locale, 
  now: Date = new Date()
): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const diffInSeconds = Math.floor((date.getTime() - now.getTime()) / 1000);
  
  const intervals = [
    { unit: 'year' as const, seconds: 31536000 },
    { unit: 'month' as const, seconds: 2592000 },
    { unit: 'week' as const, seconds: 604800 },
    { unit: 'day' as const, seconds: 86400 },
    { unit: 'hour' as const, seconds: 3600 },
    { unit: 'minute' as const, seconds: 60 },
    { unit: 'second' as const, seconds: 1 }
  ];
  
  for (const interval of intervals) {
    const count = Math.floor(Math.abs(diffInSeconds) / interval.seconds);
    if (count >= 1) {
      return rtf.format(diffInSeconds < 0 ? -count : count, interval.unit);
    }
  }
  
  return rtf.format(0, 'second');
}

// Helper function to format list
export function formatList(
  items: string[], 
  locale: Locale, 
  type: 'conjunction' | 'disjunction' = 'conjunction'
): string {
  const listFormatter = new Intl.ListFormat(locale, { 
    style: 'long', 
    type 
  });
  return listFormatter.format(items);
}

// Helper function to get text direction for mixed content
export function getTextDirection(text: string): 'ltr' | 'rtl' | 'auto' {
  // Simple RTL detection based on Unicode ranges
  const rtlChars = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const ltrChars = /[A-Za-z]/;
  
  const hasRTL = rtlChars.test(text);
  const hasLTR = ltrChars.test(text);
  
  if (hasRTL && !hasLTR) return 'rtl';
  if (hasLTR && !hasRTL) return 'ltr';
  return 'auto';
}

// Helper function to sanitize translation input
export function sanitizeTranslationInput(input: string): string {
  // Remove potentially dangerous HTML tags and scripts
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

// Helper function to validate translation completeness
export function validateTranslationCompleteness(
  baseTranslations: any,
  targetTranslations: any,
  path: string = ''
): string[] {
  const missingKeys: string[] = [];
  
  for (const key in baseTranslations) {
    const currentPath = path ? `${path}.${key}` : key;
    
    if (!(key in targetTranslations)) {
      missingKeys.push(currentPath);
    } else if (
      typeof baseTranslations[key] === 'object' && 
      baseTranslations[key] !== null &&
      typeof targetTranslations[key] === 'object' &&
      targetTranslations[key] !== null
    ) {
      missingKeys.push(
        ...validateTranslationCompleteness(
          baseTranslations[key],
          targetTranslations[key],
          currentPath
        )
      );
    }
  }
  
  return missingKeys;
}

// Helper function to get fallback translation
export function getFallbackTranslation(
  key: string,
  locale: Locale,
  fallbackLocale: Locale = 'en'
): string {
  // This would typically load from the fallback locale's translation file
  // For now, return the key as fallback
  return key.split('.').pop() || key;
}

// Translation context for React components
export interface TranslationContext {
  locale: Locale;
  namespace?: TranslationNamespace;
  fallbackLocale?: Locale;
  interpolation?: boolean;
}

// Helper function to create translation context
export function createTranslationContext(
  locale: Locale,
  options: Partial<TranslationContext> = {}
): TranslationContext {
  return {
    locale,
    namespace: options.namespace,
    fallbackLocale: options.fallbackLocale || 'en',
    interpolation: options.interpolation !== false
  };
}

// Helper function to format currency with locale-specific formatting
export function formatCurrencyWithLocale(
  amount: number,
  currency: string,
  locale: Locale
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  } catch (error) {
    // Fallback to basic formatting
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

// Helper function to format percentage with locale-specific formatting
export function formatPercentageWithLocale(
  value: number,
  locale: Locale,
  minimumFractionDigits: number = 0,
  maximumFractionDigits: number = 2
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      minimumFractionDigits,
      maximumFractionDigits
    }).format(value / 100);
  } catch (error) {
    return `${value.toFixed(maximumFractionDigits)}%`;
  }
}