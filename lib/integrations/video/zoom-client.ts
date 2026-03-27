// Zoom Video Meeting Integration

import { VideoMeetingConfig, VideoMeeting, VideoMeetingParticipant, IntegrationError } from '../calendar/types';

export class ZoomClient {
  private config: VideoMeetingConfig;
  private baseUrl = 'https://api.zoom.us/v2';

  constructor(config: VideoMeetingConfig) {
    this.config = config;
  }

  /**
   * Get OAuth authorization URL
   */
  getAuthUrl(redirectUri: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.credentials.clientId!,
      redirect_uri: redirectUri,
      scope: 'meeting:write meeting:read user:read'
    });

    return `https://zoom.us/oauth/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCodeForTokens(code: string, redirectUri: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const response = await fetch('https://zoom.us/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${this.config.credentials.clientId}:${this.config.credentials.clientSecret}`).toString('base64')}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token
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
      const response = await fetch('https://zoom.us/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${this.config.credentials.clientId}:${this.config.credentials.clientSecret}`).toString('base64')}`
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: this.config.credentials.refreshToken!
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data.access_token;
    } catch (error) {
      throw new IntegrationError(`Failed to refresh access token: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Create a Zoom meeting
   */
  async createMeeting(meeting: Partial<VideoMeeting>): Promise<VideoMeeting> {
    try {
      const meetingData = {
        topic: meeting.title,
        type: 2, // Scheduled meeting
        start_time: meeting.startTime?.toISOString(),
        duration: meeting.duration,
        timezone: 'UTC',
        password: meeting.password,
        settings: {
          host_video: true,
          participant_video: true,
          join_before_host: false,
          mute_upon_entry: true,
          watermark: false,
          use_pmi: false,
          approval_type: 0,
          audio: 'both',
          auto_recording: meeting.recording ? 'cloud' : 'none',
          waiting_room: meeting.waitingRoom ?? true,
          registrants_email_notification: true
        }
      };

      const response = await this.makeRequest('POST', '/users/me/meetings', meetingData);
      return this.mapZoomMeeting(response);
    } catch (error) {
      throw new IntegrationError(`Failed to create Zoom meeting: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get meeting details
   */
  async getMeeting(meetingId: string): Promise<VideoMeeting> {
    try {
      const response = await this.makeRequest('GET', `/meetings/${meetingId}`);
      return this.mapZoomMeeting(response);
    } catch (error) {
      throw new IntegrationError(`Failed to get Zoom meeting: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Update meeting
   */
  async updateMeeting(meetingId: string, meeting: Partial<VideoMeeting>): Promise<VideoMeeting> {
    try {
      const meetingData = {
        topic: meeting.title,
        start_time: meeting.startTime?.toISOString(),
        duration: meeting.duration,
        password: meeting.password,
        settings: {
          waiting_room: meeting.waitingRoom,
          auto_recording: meeting.recording ? 'cloud' : 'none'
        }
      };

      await this.makeRequest('PATCH', `/meetings/${meetingId}`, meetingData);
      return await this.getMeeting(meetingId);
    } catch (error) {
      throw new IntegrationError(`Failed to update Zoom meeting: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Delete meeting
   */
  async deleteMeeting(meetingId: string): Promise<void> {
    try {
      await this.makeRequest('DELETE', `/meetings/${meetingId}`);
    } catch (error) {
      throw new IntegrationError(`Failed to delete Zoom meeting: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * List user's meetings
   */
  async listMeetings(type: 'scheduled' | 'live' | 'upcoming' = 'scheduled'): Promise<VideoMeeting[]> {
    try {
      const response = await this.makeRequest('GET', `/users/me/meetings?type=${type}&page_size=300`);
      return (response.meetings || []).map(this.mapZoomMeeting);
    } catch (error) {
      throw new IntegrationError(`Failed to list Zoom meetings: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Add meeting registrant
   */
  async addRegistrant(meetingId: string, participant: VideoMeetingParticipant): Promise<void> {
    try {
      const registrantData = {
        email: participant.email,
        first_name: participant.name?.split(' ')[0] || 'Participant',
        last_name: participant.name?.split(' ').slice(1).join(' ') || ''
      };

      await this.makeRequest('POST', `/meetings/${meetingId}/registrants`, registrantData);
    } catch (error) {
      throw new IntegrationError(`Failed to add meeting registrant: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get meeting participants
   */
  async getMeetingParticipants(meetingId: string): Promise<VideoMeetingParticipant[]> {
    try {
      const response = await this.makeRequest('GET', `/meetings/${meetingId}/participants`);
      return (response.participants || []).map((participant: any): VideoMeetingParticipant => ({
        email: participant.user_email || participant.email,
        name: participant.name || participant.user_name,
        role: participant.role === 1 ? 'host' : 'participant'
      }));
    } catch (error) {
      throw new IntegrationError(`Failed to get meeting participants: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get meeting recordings
   */
  async getMeetingRecordings(meetingId: string): Promise<any[]> {
    try {
      const response = await this.makeRequest('GET', `/meetings/${meetingId}/recordings`);
      return response.recording_files || [];
    } catch (error) {
      throw new IntegrationError(`Failed to get meeting recordings: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Start meeting
   */
  async startMeeting(meetingId: string): Promise<void> {
    try {
      await this.makeRequest('PATCH', `/meetings/${meetingId}/status`, {
        action: 'start'
      });
    } catch (error) {
      throw new IntegrationError(`Failed to start Zoom meeting: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * End meeting
   */
  async endMeeting(meetingId: string): Promise<void> {
    try {
      await this.makeRequest('PATCH', `/meetings/${meetingId}/status`, {
        action: 'end'
      });
    } catch (error) {
      throw new IntegrationError(`Failed to end Zoom meeting: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Test connection
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest('GET', '/users/me');
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Make authenticated API request
   */
  private async makeRequest(method: string, endpoint: string, data?: any): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${this.config.credentials.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: data ? JSON.stringify(data) : undefined
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`HTTP ${response.status}: ${errorData.message || response.statusText}`);
    }

    return await response.json();
  }

  /**
   * Map Zoom meeting to our format
   */
  private mapZoomMeeting(zoomMeeting: any): VideoMeeting {
    return {
      id: zoomMeeting.id.toString(),
      title: zoomMeeting.topic,
      startTime: new Date(zoomMeeting.start_time),
      duration: zoomMeeting.duration,
      joinUrl: zoomMeeting.join_url,
      hostUrl: zoomMeeting.start_url,
      password: zoomMeeting.password,
      waitingRoom: zoomMeeting.settings?.waiting_room,
      recording: zoomMeeting.settings?.auto_recording !== 'none',
      metadata: {
        zoomMeetingId: zoomMeeting.id,
        uuid: zoomMeeting.uuid,
        meetingNumber: zoomMeeting.id,
        hostId: zoomMeeting.host_id,
        timezone: zoomMeeting.timezone,
        status: zoomMeeting.status,
        type: zoomMeeting.type
      }
    };
  }
}