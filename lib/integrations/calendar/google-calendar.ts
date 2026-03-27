// Google Calendar Integration

import { google } from 'googleapis';
import { CalendarConfig, CalendarEvent, CalendarAttendee, CalendarAvailability, IntegrationError } from './types';

export class GoogleCalendarClient {
  private oauth2Client: any;
  private calendar: any;
  private config: CalendarConfig;

  constructor(config: CalendarConfig) {
    this.config = config;
    this.oauth2Client = new google.auth.OAuth2(
      config.credentials.clientId,
      config.credentials.clientSecret,
      'http://localhost:3000/api/integrations/calendar/google/callback'
    );

    if (config.credentials.accessToken && config.credentials.refreshToken) {
      this.oauth2Client.setCredentials({
        access_token: config.credentials.accessToken,
        refresh_token: config.credentials.refreshToken
      });
    }

    this.calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });
  }

  /**
   * Get authorization URL for OAuth flow
   */
  getAuthUrl(): string {
    const scopes = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events'
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent'
    });
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCodeForTokens(code: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      this.oauth2Client.setCredentials(tokens);

      return {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token
      };
    } catch (error) {
      throw new IntegrationError(`Failed to exchange code for tokens: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(): Promise<string> {
    try {
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      this.oauth2Client.setCredentials(credentials);
      return credentials.access_token;
    } catch (error) {
      throw new IntegrationError(`Failed to refresh access token: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get user's calendars
   */
  async getCalendars(): Promise<any[]> {
    try {
      const response = await this.calendar.calendarList.list();
      return response.data.items || [];
    } catch (error) {
      throw new IntegrationError(`Failed to get calendars: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get events from calendar
   */
  async getEvents(
    calendarId: string = 'primary',
    startTime?: Date,
    endTime?: Date,
    maxResults: number = 250
  ): Promise<CalendarEvent[]> {
    try {
      const response = await this.calendar.events.list({
        calendarId,
        timeMin: startTime?.toISOString(),
        timeMax: endTime?.toISOString(),
        maxResults,
        singleEvents: true,
        orderBy: 'startTime'
      });

      return (response.data.items || []).map(this.mapGoogleEvent);
    } catch (error) {
      throw new IntegrationError(`Failed to get events: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Create calendar event
   */
  async createEvent(event: Partial<CalendarEvent>, calendarId: string = 'primary'): Promise<CalendarEvent> {
    try {
      const googleEvent = this.mapToGoogleEvent(event);
      const response = await this.calendar.events.insert({
        calendarId,
        resource: googleEvent,
        sendUpdates: 'all'
      });

      return this.mapGoogleEvent(response.data);
    } catch (error) {
      throw new IntegrationError(`Failed to create event: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Update calendar event
   */
  async updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>,
    calendarId: string = 'primary'
  ): Promise<CalendarEvent> {
    try {
      const googleEvent = this.mapToGoogleEvent(event);
      const response = await this.calendar.events.update({
        calendarId,
        eventId,
        resource: googleEvent,
        sendUpdates: 'all'
      });

      return this.mapGoogleEvent(response.data);
    } catch (error) {
      throw new IntegrationError(`Failed to update event: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Delete calendar event
   */
  async deleteEvent(eventId: string, calendarId: string = 'primary'): Promise<void> {
    try {
      await this.calendar.events.delete({
        calendarId,
        eventId,
        sendUpdates: 'all'
      });
    } catch (error) {
      throw new IntegrationError(`Failed to delete event: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get free/busy information
   */
  async getFreeBusy(
    calendars: string[],
    startTime: Date,
    endTime: Date
  ): Promise<Record<string, CalendarAvailability[]>> {
    try {
      const response = await this.calendar.freebusy.query({
        resource: {
          timeMin: startTime.toISOString(),
          timeMax: endTime.toISOString(),
          items: calendars.map(id => ({ id }))
        }
      });

      const result: Record<string, CalendarAvailability[]> = {};
      
      for (const [calendarId, data] of Object.entries(response.data.calendars || {})) {
        result[calendarId] = (data as any).busy?.map((period: any) => ({
          start: new Date(period.start),
          end: new Date(period.end),
          status: 'busy' as const
        })) || [];
      }

      return result;
    } catch (error) {
      throw new IntegrationError(`Failed to get free/busy: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Find available meeting times
   */
  async findAvailableTimes(
    attendees: string[],
    duration: number, // minutes
    startTime: Date,
    endTime: Date,
    workingHours: { start: number; end: number } = { start: 9, end: 17 }
  ): Promise<Date[]> {
    try {
      const freeBusy = await this.getFreeBusy(attendees, startTime, endTime);
      const availableTimes: Date[] = [];
      
      // Combine all busy periods
      const allBusyPeriods: CalendarAvailability[] = [];
      Object.values(freeBusy).forEach(periods => {
        allBusyPeriods.push(...periods);
      });

      // Sort busy periods by start time
      allBusyPeriods.sort((a, b) => a.start.getTime() - b.start.getTime());

      // Find gaps between busy periods
      let currentTime = new Date(startTime);
      
      while (currentTime < endTime) {
        const dayStart = new Date(currentTime);
        dayStart.setHours(workingHours.start, 0, 0, 0);
        
        const dayEnd = new Date(currentTime);
        dayEnd.setHours(workingHours.end, 0, 0, 0);

        // Check for available slots in this day
        let slotStart = new Date(Math.max(dayStart.getTime(), currentTime.getTime()));
        
        for (const busyPeriod of allBusyPeriods) {
          if (busyPeriod.start > dayEnd) break;
          if (busyPeriod.end < dayStart) continue;

          // Check if there's a gap before this busy period
          const gapEnd = new Date(Math.min(busyPeriod.start.getTime(), dayEnd.getTime()));
          const gapDuration = gapEnd.getTime() - slotStart.getTime();
          
          if (gapDuration >= duration * 60 * 1000) {
            // Found an available slot
            availableTimes.push(new Date(slotStart));
          }

          slotStart = new Date(Math.max(busyPeriod.end.getTime(), slotStart.getTime()));
        }

        // Check for availability after the last busy period
        if (slotStart < dayEnd) {
          const remainingDuration = dayEnd.getTime() - slotStart.getTime();
          if (remainingDuration >= duration * 60 * 1000) {
            availableTimes.push(new Date(slotStart));
          }
        }

        // Move to next day
        currentTime.setDate(currentTime.getDate() + 1);
        currentTime.setHours(0, 0, 0, 0);
      }

      return availableTimes.slice(0, 10); // Return first 10 available times
    } catch (error) {
      throw new IntegrationError(`Failed to find available times: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Map Google Calendar event to our format
   */
  private mapGoogleEvent(googleEvent: any): CalendarEvent {
    const startTime = googleEvent.start?.dateTime 
      ? new Date(googleEvent.start.dateTime)
      : new Date(googleEvent.start?.date);
    
    const endTime = googleEvent.end?.dateTime
      ? new Date(googleEvent.end.dateTime)
      : new Date(googleEvent.end?.date);

    return {
      id: googleEvent.id,
      title: googleEvent.summary || 'Untitled Event',
      description: googleEvent.description,
      startTime,
      endTime,
      location: googleEvent.location,
      isAllDay: !googleEvent.start?.dateTime,
      attendees: (googleEvent.attendees || []).map((attendee: any): CalendarAttendee => ({
        email: attendee.email,
        name: attendee.displayName,
        status: this.mapGoogleAttendeeStatus(attendee.responseStatus),
        isOrganizer: attendee.organizer || false
      })),
      reminders: (googleEvent.reminders?.overrides || []).map((reminder: any) => ({
        method: reminder.method === 'email' ? 'email' : 'popup',
        minutes: reminder.minutes
      })),
      metadata: {
        googleEventId: googleEvent.id,
        htmlLink: googleEvent.htmlLink,
        hangoutLink: googleEvent.hangoutLink,
        meetLink: googleEvent.conferenceData?.entryPoints?.find((ep: any) => ep.entryPointType === 'video')?.uri
      }
    };
  }

  /**
   * Map our event format to Google Calendar format
   */
  private mapToGoogleEvent(event: Partial<CalendarEvent>): any {
    const googleEvent: any = {
      summary: event.title,
      description: event.description,
      location: event.location
    };

    if (event.startTime && event.endTime) {
      if (event.isAllDay) {
        googleEvent.start = { date: event.startTime.toISOString().split('T')[0] };
        googleEvent.end = { date: event.endTime.toISOString().split('T')[0] };
      } else {
        googleEvent.start = { dateTime: event.startTime.toISOString() };
        googleEvent.end = { dateTime: event.endTime.toISOString() };
      }
    }

    if (event.attendees && event.attendees.length > 0) {
      googleEvent.attendees = event.attendees.map(attendee => ({
        email: attendee.email,
        displayName: attendee.name,
        responseStatus: this.mapAttendeeStatusToGoogle(attendee.status)
      }));
    }

    if (event.reminders && event.reminders.length > 0) {
      googleEvent.reminders = {
        useDefault: false,
        overrides: event.reminders.map(reminder => ({
          method: reminder.method,
          minutes: reminder.minutes
        }))
      };
    }

    return googleEvent;
  }

  /**
   * Map Google attendee status to our format
   */
  private mapGoogleAttendeeStatus(status: string): CalendarAttendee['status'] {
    switch (status) {
      case 'accepted': return 'accepted';
      case 'declined': return 'declined';
      case 'tentative': return 'tentative';
      case 'needsAction':
      default: return 'needs-action';
    }
  }

  /**
   * Map our attendee status to Google format
   */
  private mapAttendeeStatusToGoogle(status: CalendarAttendee['status']): string {
    switch (status) {
      case 'accepted': return 'accepted';
      case 'declined': return 'declined';
      case 'tentative': return 'tentative';
      case 'needs-action':
      default: return 'needsAction';
    }
  }

  /**
   * Test connection
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.calendar.calendarList.list({ maxResults: 1 });
      return true;
    } catch (error) {
      return false;
    }
  }
}