import { match } from '@formatjs/intl-localematcher';
import Negotiator from 'negotiator';
import { locales, defaultLocale, type Locale } from '../../i18n';

export function getLocale(request: Request): Locale {
  // Get locale from URL pathname
  const pathname = new URL(request.url).pathname;
  const pathnameLocale = getLocaleFromPathname(pathname);
  if (pathnameLocale) return pathnameLocale;

  // Get locale from Accept-Language header
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));
  
  const languages = new Negotiator({ headers: negotiatorHeaders }).languages();
  
  try {
    return match(languages, locales, defaultLocale) as Locale;
  } catch {
    return defaultLocale;
  }
}

export function getLocaleFromPathname(pathname: string): Locale | null {
  const segments = pathname.split('/');
  const potentialLocale = segments[1];
  
  if (locales.includes(potentialLocale as Locale)) {
    return potentialLocale as Locale;
  }
  
  return null;
}

export function removeLocaleFromPathname(pathname: string): string {
  const segments = pathname.split('/');
  const potentialLocale = segments[1];
  
  if (locales.includes(potentialLocale as Locale)) {
    return '/' + segments.slice(2).join('/');
  }
  
  return pathname;
}

export function addLocaleToPathname(pathname: string, locale: Locale): string {
  if (locale === defaultLocale) return pathname;
  return `/${locale}${pathname}`;
}

// Browser locale detection
export function getBrowserLocale(): Locale {
  if (typeof window === 'undefined') return defaultLocale;
  
  const browserLanguages = navigator.languages || [navigator.language];
  
  try {
    return match(browserLanguages, locales, defaultLocale) as Locale;
  } catch {
    return defaultLocale;
  }
}

// Store user's locale preference
export function storeLocalePreference(locale: Locale) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('preferred-locale', locale);
}

export function getStoredLocalePreference(): Locale | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem('preferred-locale');
  return stored && locales.includes(stored as Locale) ? (stored as Locale) : null;
}