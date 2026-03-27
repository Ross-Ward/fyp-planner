// Calendar Integration Types

export interface CalendarConfig {
  id: string;
  name: string;
  type: CalendarType;
  credentials: CalendarCredentials;
  settings?: Record<string, any>;
}

export type CalendarType = 'google' | 'outlook' | 'apple' | 'caldav';

export interface CalendarCredentials {
  clientId?: string;
  clientSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  apiKey?: string;
  username?: string;
  password?: string;
  serverUrl?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  attendees?: CalendarAttendee[];
  isAllDay?: boolean;
  recurrence?: CalendarRecurrence;
  reminders?: CalendarReminder[];
  metadata?: Record<string, any>;
}

export interface CalendarAttendee {
  email: string;
  name?: string;
  status: 'accepted' | 'declined' | 'tentative' | 'needs-action';
  isOrganizer?: boolean;
}

export interface CalendarRecurrence {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval?: number;
  count?: number;
  until?: Date;
  byWeekDay?: number[];
  byMonthDay?: number[];
}

export interface CalendarReminder {
  method: 'email' | 'popup';
  minutes: number;
}

export interface CalendarAvailability {
  start: Date;
  end: Date;
  status: 'free' | 'busy' | 'tentative' | 'out-of-office';
}

export interface VideoMeetingConfig {
  provider: 'zoom' | 'teams' | 'meet' | 'webex';
  credentials: VideoMeetingCredentials;
  settings?: Record<string, any>;
}

export interface VideoMeetingCredentials {
  clientId?: string;
  clientSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  apiKey?: string;
  apiSecret?: string;
  accountId?: string;
  tenantId?: string;
}

export interface VideoMeeting {
  id: string;
  title: string;
  startTime: Date;
  duration: number; // minutes
  joinUrl: string;
  hostUrl?: string;
  password?: string;
  waitingRoom?: boolean;
  recording?: boolean;
  participants?: VideoMeetingParticipant[];
  metadata?: Record<string, any>;
}

export interface VideoMeetingParticipant {
  email: string;
  name?: string;
  role: 'host' | 'co-host' | 'participant';
}

export interface EmailConfig {
  provider: 'sendgrid' | 'ses' | 'smtp' | 'resend';
  credentials: EmailCredentials;
  settings?: Record<string, any>;
}

export interface EmailCredentials {
  apiKey?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  region?: string;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  secure?: boolean;
}

export interface EmailMessage {
  to: string[];
  cc?: string[];
  bcc?: string[];
  from: string;
  replyTo?: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: EmailAttachment[];
  headers?: Record<string, string>;
}

export interface EmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
  encoding?: string;
}

export interface CloudStorageConfig {
  provider: 'google-drive' | 'onedrive' | 'dropbox' | 's3';
  credentials: CloudStorageCredentials;
  settings?: Record<string, any>;
}

export interface CloudStorageCredentials {
  clientId?: string;
  clientSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  apiKey?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  region?: string;
  bucket?: string;
}

export interface CloudStorageFile {
  id: string;
  name: string;
  path: string;
  size: number;
  mimeType: string;
  modifiedTime: Date;
  downloadUrl?: string;
  shareUrl?: string;
  metadata?: Record<string, any>;
}

export interface CloudStorageFolder {
  id: string;
  name: string;
  path: string;
  parentId?: string;
  files: CloudStorageFile[];
  folders: CloudStorageFolder[];
}

export interface LibraryConfig {
  provider: 'crossref' | 'pubmed' | 'ieee' | 'acm' | 'jstor';
  credentials: LibraryCredentials;
  settings?: Record<string, any>;
}

export interface LibraryCredentials {
  apiKey?: string;
  username?: string;
  password?: string;
  institutionId?: string;
  accessToken?: string;
}

export interface LibraryResource {
  id: string;
  title: string;
  authors: string[];
  publication?: string;
  year?: number;
  doi?: string;
  url?: string;
  abstract?: string;
  keywords?: string[];
  type: 'article' | 'book' | 'conference' | 'thesis' | 'report';
  metadata?: Record<string, any>;
}

export interface LibrarySearchResult {
  resources: LibraryResource[];
  totalCount: number;
  nextPageToken?: string;
}

export interface IntegrationError extends Error {
  code: string;
  statusCode?: number;
  provider?: string;
  details?: Record<string, any>;
}