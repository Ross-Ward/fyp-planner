import { type Locale } from '@/i18n';
import { getRegionalSettings } from './regional-settings';

// Time zone utilities for global institutions
export class TimeZoneManager {
  private static userTimeZone: string | null = null;
  private static institutionTimeZone: string | null = null;

  // Initialize with user and institution time zones
  static initialize(userLocale: Locale, institutionTimeZone?: string) {
    const regionalSettings = getRegionalSettings(userLocale);
    this.userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    this.institutionTimeZone = institutionTimeZone || regionalSettings.timeZone;
  }

  // Get user's local time zone
  static getUserTimeZone(): string {
    return this.userTimeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  // Get institution's time zone
  static getInstitutionTimeZone(): string {
    return this.institutionTimeZone || 'UTC';
  }

  // Convert date from one time zone to another
  static convertTimeZone(date: Date, fromTimeZone: string, toTimeZone: string): Date {
    // Create a date string in the source time zone
    const sourceDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: fromTimeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(date);

    // Parse the date and create a new Date object
    const [datePart, timePart] = sourceDate.split(', ');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hour, minute, second] = timePart.split(':').map(Number);

    // Create date in target time zone
    const targetDate = new Date();
    targetDate.setFullYear(year, month - 1, day);
    targetDate.setHours(hour, minute, second, 0);

    return targetDate;
  }

  // Format date in specific time zone
  static formatInTimeZone(
    date: Date, 
    timeZone: string, 
    locale: Locale,
    options?: Intl.DateTimeFormatOptions
  ): string {
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    };

    return new Intl.DateTimeFormat(locale, {
      ...defaultOptions,
      ...options,
      timeZone
    }).format(date);
  }

  // Get time zone offset in minutes
  static getTimeZoneOffset(timeZone: string, date: Date = new Date()): number {
    const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
    const tzDate = new Date(date.toLocaleString('en-US', { timeZone }));
    return (utcDate.getTime() - tzDate.getTime()) / (1000 * 60);
  }

  // Check if two time zones are the same
  static isSameTimeZone(tz1: string, tz2: string, date: Date = new Date()): boolean {
    return this.getTimeZoneOffset(tz1, date) === this.getTimeZoneOffset(tz2, date);
  }

  // Get time zone abbreviation
  static getTimeZoneAbbreviation(timeZone: string, date: Date = new Date()): string {
    const formatter = new Intl.DateTimeFormat('en', {
      timeZone,
      timeZoneName: 'short'
    });
    
    const parts = formatter.formatToParts(date);
    const timeZonePart = parts.find(part => part.type === 'timeZoneName');
    return timeZonePart?.value || timeZone;
  }

  // Convert meeting time to all participants' time zones
  static convertMeetingTime(
    meetingTime: Date,
    organizerTimeZone: string,
    participantTimeZones: string[]
  ): Array<{ timeZone: string; localTime: string; abbreviation: string }> {
    return participantTimeZones.map(tz => ({
      timeZone: tz,
      localTime: this.formatInTimeZone(meetingTime, tz, 'en'),
      abbreviation: this.getTimeZoneAbbreviation(tz, meetingTime)
    }));
  }

  // Find optimal meeting time across time zones
  static findOptimalMeetingTime(
    participantTimeZones: string[],
    preferredHours: { start: number; end: number } = { start: 9, end: 17 },
    date: Date = new Date()
  ): Array<{ utcTime: Date; participants: Array<{ timeZone: string; localHour: number; isWorkingHour: boolean }> }> {
    const suggestions: Array<{ utcTime: Date; participants: Array<{ timeZone: string; localHour: number; isWorkingHour: boolean }> }> = [];

    // Check each hour of the day
    for (let hour = 0; hour < 24; hour++) {
      const utcTime = new Date(date);
      utcTime.setUTCHours(hour, 0, 0, 0);

      const participants = participantTimeZones.map(tz => {
        const localTime = new Date(utcTime.toLocaleString('en-US', { timeZone: tz }));
        const localHour = localTime.getHours();
        const isWorkingHour = localHour >= preferredHours.start && localHour <= preferredHours.end;

        return {
          timeZone: tz,
          localHour,
          isWorkingHour
        };
      });

      suggestions.push({
        utcTime,
        participants
      });
    }

    // Sort by number of participants in working hours
    return suggestions.sort((a, b) => {
      const aWorkingCount = a.participants.filter(p => p.isWorkingHour).length;
      const bWorkingCount = b.participants.filter(p => p.isWorkingHour).length;
      return bWorkingCount - aWorkingCount;
    });
  }

  // Get business hours for a time zone
  static getBusinessHours(
    timeZone: string,
    locale: Locale,
    date: Date = new Date()
  ): { start: string; end: string; isWorkingDay: boolean } {
    const regionalSettings = getRegionalSettings(locale);
    const dayOfWeek = date.getDay();
    const isWorkingDay = regionalSettings.workingDays.includes(dayOfWeek);

    // Default business hours (9 AM - 5 PM)
    const startHour = 9;
    const endHour = 17;

    const startTime = new Date(date);
    startTime.setHours(startHour, 0, 0, 0);
    
    const endTime = new Date(date);
    endTime.setHours(endHour, 0, 0, 0);

    return {
      start: this.formatInTimeZone(startTime, timeZone, locale, {
        hour: '2-digit',
        minute: '2-digit'
      }),
      end: this.formatInTimeZone(endTime, timeZone, locale, {
        hour: '2-digit',
        minute: '2-digit'
      }),
      isWorkingDay
    };
  }

  // Calculate duration between two times in different time zones
  static calculateDuration(
    startTime: Date,
    startTimeZone: string,
    endTime: Date,
    endTimeZone: string
  ): number {
    // Convert both times to UTC for accurate calculation
    const startUTC = new Date(startTime.toLocaleString('en-US', { timeZone: 'UTC' }));
    const endUTC = new Date(endTime.toLocaleString('en-US', { timeZone: 'UTC' }));
    
    return endUTC.getTime() - startUTC.getTime();
  }

  // Check if a time is during business hours in a specific time zone
  static isBusinessHours(
    time: Date,
    timeZone: string,
    locale: Locale,
    businessHours: { start: number; end: number } = { start: 9, end: 17 }
  ): boolean {
    const regionalSettings = getRegionalSettings(locale);
    const localTime = new Date(time.toLocaleString('en-US', { timeZone }));
    const dayOfWeek = localTime.getDay();
    const hour = localTime.getHours();

    const isWorkingDay = regionalSettings.workingDays.includes(dayOfWeek);
    const isWorkingHour = hour >= businessHours.start && hour < businessHours.end;

    return isWorkingDay && isWorkingHour;
  }

  // Get relative time with time zone awareness
  static getRelativeTime(
    date: Date,
    timeZone: string,
    locale: Locale,
    now: Date = new Date()
  ): string {
    const localDate = new Date(date.toLocaleString('en-US', { timeZone }));
    const localNow = new Date(now.toLocaleString('en-US', { timeZone }));
    
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const diffInSeconds = Math.floor((localDate.getTime() - localNow.getTime()) / 1000);
    
    const intervals = [
      { unit: 'year' as const, seconds: 31536000 },
      { unit: 'month' as const, seconds: 2592000 },
      { unit: 'week' as const, seconds: 604800 },
      { unit: 'day' as const, seconds: 86400 },
      { unit: 'hour' as const, seconds: 3600 },
      { unit: 'minute' as const, seconds: 60 }
    ];
    
    for (const interval of intervals) {
      const count = Math.floor(Math.abs(diffInSeconds) / interval.seconds);
      if (count >= 1) {
        return rtf.format(diffInSeconds < 0 ? -count : count, interval.unit);
      }
    }
    
    return rtf.format(0, 'second');
  }
}

// Hook for time zone management
export function useTimeZone(locale: Locale) {
  const userTimeZone = TimeZoneManager.getUserTimeZone();
  const institutionTimeZone = TimeZoneManager.getInstitutionTimeZone();

  const formatInUserTimeZone = (date: Date, options?: Intl.DateTimeFormatOptions) => {
    return TimeZoneManager.formatInTimeZone(date, userTimeZone, locale, options);
  };

  const formatInInstitutionTimeZone = (date: Date, options?: Intl.DateTimeFormatOptions) => {
    return TimeZoneManager.formatInTimeZone(date, institutionTimeZone, locale, options);
  };

  const convertToUserTimeZone = (date: Date) => {
    return TimeZoneManager.convertTimeZone(date, institutionTimeZone, userTimeZone);
  };

  const convertToInstitutionTimeZone = (date: Date) => {
    return TimeZoneManager.convertTimeZone(date, userTimeZone, institutionTimeZone);
  };

  const isBusinessHours = (date: Date) => {
    return TimeZoneManager.isBusinessHours(date, userTimeZone, locale);
  };

  const getRelativeTime = (date: Date) => {
    return TimeZoneManager.getRelativeTime(date, userTimeZone, locale);
  };

  return {
    userTimeZone,
    institutionTimeZone,
    formatInUserTimeZone,
    formatInInstitutionTimeZone,
    convertToUserTimeZone,
    convertToInstitutionTimeZone,
    isBusinessHours,
    getRelativeTime,
    isSameTimeZone: TimeZoneManager.isSameTimeZone(userTimeZone, institutionTimeZone)
  };
}

// Time zone selector component data
export const commonTimeZones = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)', offset: '+00:00' },
  { value: 'America/New_York', label: 'Eastern Time (US & Canada)', offset: '-05:00' },
  { value: 'America/Chicago', label: 'Central Time (US & Canada)', offset: '-06:00' },
  { value: 'America/Denver', label: 'Mountain Time (US & Canada)', offset: '-07:00' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)', offset: '-08:00' },
  { value: 'Europe/London', label: 'London, Dublin, Edinburgh', offset: '+00:00' },
  { value: 'Europe/Paris', label: 'Paris, Madrid, Rome', offset: '+01:00' },
  { value: 'Europe/Berlin', label: 'Berlin, Vienna, Prague', offset: '+01:00' },
  { value: 'Europe/Moscow', label: 'Moscow, St. Petersburg', offset: '+03:00' },
  { value: 'Asia/Dubai', label: 'Dubai, Abu Dhabi', offset: '+04:00' },
  { value: 'Asia/Kolkata', label: 'Mumbai, Delhi, Bangalore', offset: '+05:30' },
  { value: 'Asia/Shanghai', label: 'Beijing, Shanghai, Hong Kong', offset: '+08:00' },
  { value: 'Asia/Tokyo', label: 'Tokyo, Osaka, Sapporo', offset: '+09:00' },
  { value: 'Asia/Seoul', label: 'Seoul, Busan', offset: '+09:00' },
  { value: 'Australia/Sydney', label: 'Sydney, Melbourne', offset: '+10:00' },
  { value: 'Pacific/Auckland', label: 'Auckland, Wellington', offset: '+12:00' },
  { value: 'America/Sao_Paulo', label: 'São Paulo, Rio de Janeiro', offset: '-03:00' },
  { value: 'America/Mexico_City', label: 'Mexico City, Guadalajara', offset: '-06:00' },
  { value: 'Africa/Cairo', label: 'Cairo, Alexandria', offset: '+02:00' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg, Cape Town', offset: '+02:00' },
  { value: 'Asia/Riyadh', label: 'Riyadh, Jeddah', offset: '+03:00' },
  { value: 'Asia/Singapore', label: 'Singapore, Kuala Lumpur', offset: '+08:00' }
];

// Get time zones by region
export function getTimeZonesByRegion(): Record<string, Array<{ value: string; label: string; offset: string }>> {
  return {
    'North America': [
      { value: 'America/New_York', label: 'Eastern Time', offset: '-05:00' },
      { value: 'America/Chicago', label: 'Central Time', offset: '-06:00' },
      { value: 'America/Denver', label: 'Mountain Time', offset: '-07:00' },
      { value: 'America/Los_Angeles', label: 'Pacific Time', offset: '-08:00' },
      { value: 'America/Anchorage', label: 'Alaska Time', offset: '-09:00' },
      { value: 'Pacific/Honolulu', label: 'Hawaii Time', offset: '-10:00' }
    ],
    'Europe': [
      { value: 'Europe/London', label: 'London (GMT)', offset: '+00:00' },
      { value: 'Europe/Paris', label: 'Paris (CET)', offset: '+01:00' },
      { value: 'Europe/Berlin', label: 'Berlin (CET)', offset: '+01:00' },
      { value: 'Europe/Rome', label: 'Rome (CET)', offset: '+01:00' },
      { value: 'Europe/Madrid', label: 'Madrid (CET)', offset: '+01:00' },
      { value: 'Europe/Moscow', label: 'Moscow (MSK)', offset: '+03:00' }
    ],
    'Asia': [
      { value: 'Asia/Dubai', label: 'Dubai (GST)', offset: '+04:00' },
      { value: 'Asia/Kolkata', label: 'India (IST)', offset: '+05:30' },
      { value: 'Asia/Shanghai', label: 'China (CST)', offset: '+08:00' },
      { value: 'Asia/Tokyo', label: 'Japan (JST)', offset: '+09:00' },
      { value: 'Asia/Seoul', label: 'South Korea (KST)', offset: '+09:00' },
      { value: 'Asia/Singapore', label: 'Singapore (SGT)', offset: '+08:00' },
      { value: 'Asia/Riyadh', label: 'Saudi Arabia (AST)', offset: '+03:00' }
    ],
    'Australia & Pacific': [
      { value: 'Australia/Sydney', label: 'Sydney (AEDT)', offset: '+10:00' },
      { value: 'Australia/Melbourne', label: 'Melbourne (AEDT)', offset: '+10:00' },
      { value: 'Australia/Perth', label: 'Perth (AWST)', offset: '+08:00' },
      { value: 'Pacific/Auckland', label: 'New Zealand (NZDT)', offset: '+12:00' }
    ],
    'South America': [
      { value: 'America/Sao_Paulo', label: 'Brazil (BRT)', offset: '-03:00' },
      { value: 'America/Argentina/Buenos_Aires', label: 'Argentina (ART)', offset: '-03:00' },
      { value: 'America/Santiago', label: 'Chile (CLT)', offset: '-03:00' },
      { value: 'America/Lima', label: 'Peru (PET)', offset: '-05:00' }
    ],
    'Africa': [
      { value: 'Africa/Cairo', label: 'Egypt (EET)', offset: '+02:00' },
      { value: 'Africa/Johannesburg', label: 'South Africa (SAST)', offset: '+02:00' },
      { value: 'Africa/Lagos', label: 'Nigeria (WAT)', offset: '+01:00' },
      { value: 'Africa/Nairobi', label: 'Kenya (EAT)', offset: '+03:00' }
    ]
  };
}