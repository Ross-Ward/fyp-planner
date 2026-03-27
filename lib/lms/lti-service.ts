// LTI (Learning Tools Interoperability) Service

import crypto from 'crypto';
import { LTILaunchRequest, LTIGradePassbackRequest } from './types';

export class LTIService {
  private consumerKey: string;
  private sharedSecret: string;

  constructor(consumerKey: string, sharedSecret: string) {
    this.consumerKey = consumerKey;
    this.sharedSecret = sharedSecret;
  }

  /**
   * Validate LTI launch request signature
   */
  validateLaunchRequest(params: Record<string, string>, url: string): boolean {
    try {
      const signature = params.oauth_signature;
      delete params.oauth_signature;

      const expectedSignature = this.generateSignature('POST', url, params);
      return signature === expectedSignature;
    } catch (error) {
      console.error('LTI signature validation failed:', error);
      return false;
    }
  }

  /**
   * Generate OAuth signature for LTI request
   */
  private generateSignature(method: string, url: string, params: Record<string, string>): string {
    // Create base string
    const normalizedParams = this.normalizeParameters(params);
    const baseString = `${method}&${this.percentEncode(url)}&${this.percentEncode(normalizedParams)}`;

    // Create signing key
    const signingKey = `${this.percentEncode(this.sharedSecret)}&`;

    // Generate signature
    const signature = crypto
      .createHmac('sha1', signingKey)
      .update(baseString)
      .digest('base64');

    return signature;
  }

  /**
   * Normalize OAuth parameters
   */
  private normalizeParameters(params: Record<string, string>): string {
    const encoded = Object.entries(params)
      .map(([key, value]) => [this.percentEncode(key), this.percentEncode(value)])
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('&');

    return encoded;
  }

  /**
   * Percent encode string according to OAuth spec
   */
  private percentEncode(str: string): string {
    return encodeURIComponent(str)
      .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  }

  /**
   * Parse LTI launch request
   */
  parseLaunchRequest(params: Record<string, string>): LTILaunchRequest {
    return {
      lti_message_type: params.lti_message_type,
      lti_version: params.lti_version,
      resource_link_id: params.resource_link_id,
      resource_link_title: params.resource_link_title,
      resource_link_description: params.resource_link_description,
      user_id: params.user_id,
      user_image: params.user_image,
      roles: params.roles,
      lis_person_name_given: params.lis_person_name_given,
      lis_person_name_family: params.lis_person_name_family,
      lis_person_name_full: params.lis_person_name_full,
      lis_person_contact_email_primary: params.lis_person_contact_email_primary,
      context_id: params.context_id,
      context_type: params.context_type,
      context_title: params.context_title,
      context_label: params.context_label,
      tool_consumer_instance_guid: params.tool_consumer_instance_guid,
      tool_consumer_instance_name: params.tool_consumer_instance_name,
      tool_consumer_instance_description: params.tool_consumer_instance_description,
      tool_consumer_instance_url: params.tool_consumer_instance_url,
      tool_consumer_instance_contact_email: params.tool_consumer_instance_contact_email,
      launch_presentation_locale: params.launch_presentation_locale,
      launch_presentation_document_target: params.launch_presentation_document_target,
      launch_presentation_width: params.launch_presentation_width,
      launch_presentation_height: params.launch_presentation_height,
      launch_presentation_return_url: params.launch_presentation_return_url,
      lis_outcome_service_url: params.lis_outcome_service_url,
      lis_result_sourcedid: params.lis_result_sourcedid,
      oauth_callback: params.oauth_callback,
      oauth_consumer_key: params.oauth_consumer_key,
      oauth_nonce: params.oauth_nonce,
      oauth_signature: params.oauth_signature,
      oauth_signature_method: params.oauth_signature_method,
      oauth_timestamp: params.oauth_timestamp,
      oauth_version: params.oauth_version
    };
  }

  /**
   * Extract user information from LTI launch
   */
  extractUserInfo(launchRequest: LTILaunchRequest) {
    return {
      externalId: launchRequest.user_id,
      email: launchRequest.lis_person_contact_email_primary,
      firstName: launchRequest.lis_person_name_given || '',
      lastName: launchRequest.lis_person_name_family || '',
      fullName: launchRequest.lis_person_name_full,
      roles: this.parseRoles(launchRequest.roles),
      image: launchRequest.user_image
    };
  }

  /**
   * Extract context information from LTI launch
   */
  extractContextInfo(launchRequest: LTILaunchRequest) {
    return {
      contextId: launchRequest.context_id,
      contextType: launchRequest.context_type,
      contextTitle: launchRequest.context_title,
      contextLabel: launchRequest.context_label,
      resourceLinkId: launchRequest.resource_link_id,
      resourceLinkTitle: launchRequest.resource_link_title,
      resourceLinkDescription: launchRequest.resource_link_description
    };
  }

  /**
   * Parse LTI roles into our role system
   */
  private parseRoles(rolesString: string): string[] {
    if (!rolesString) return ['student'];

    const roles = rolesString.split(',').map(role => role.trim().toLowerCase());
    const mappedRoles: string[] = [];

    for (const role of roles) {
      if (role.includes('instructor') || role.includes('teacher')) {
        mappedRoles.push('instructor');
      } else if (role.includes('admin') || role.includes('manager')) {
        mappedRoles.push('admin');
      } else if (role.includes('student') || role.includes('learner')) {
        mappedRoles.push('student');
      }
    }

    return mappedRoles.length > 0 ? mappedRoles : ['student'];
  }

  /**
   * Send grade back to LMS via LTI
   */
  async sendGradePassback(
    outcomeServiceUrl: string,
    sourcedId: string,
    score: number,
    resultData?: { text?: string; url?: string }
  ): Promise<boolean> {
    try {
      const messageId = crypto.randomUUID();
      const timestamp = new Date().toISOString();

      const xmlBody = this.buildGradePassbackXML(messageId, sourcedId, score, resultData);

      const response = await fetch(outcomeServiceUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/xml',
          'Authorization': this.buildOAuthHeader('POST', outcomeServiceUrl, {})
        },
        body: xmlBody
      });

      if (!response.ok) {
        throw new Error(`Grade passback failed: ${response.status} ${response.statusText}`);
      }

      const responseText = await response.text();
      return this.parseGradePassbackResponse(responseText);
    } catch (error) {
      console.error('Grade passback failed:', error);
      return false;
    }
  }

  /**
   * Build grade passback XML message
   */
  private buildGradePassbackXML(
    messageId: string,
    sourcedId: string,
    score: number,
    resultData?: { text?: string; url?: string }
  ): string {
    const resultDataXML = resultData ? `
      <resultData>
        ${resultData.text ? `<text>${this.escapeXML(resultData.text)}</text>` : ''}
        ${resultData.url ? `<url>${this.escapeXML(resultData.url)}</url>` : ''}
      </resultData>
    ` : '';

    return `<?xml version="1.0" encoding="UTF-8"?>
<imsx_POXEnvelopeRequest xmlns="http://www.imsglobal.org/services/ltiv1p1/xsd/imsoms_v1p0">
  <imsx_POXHeader>
    <imsx_POXRequestHeaderInfo>
      <imsx_version>V1.0</imsx_version>
      <imsx_messageIdentifier>${messageId}</imsx_messageIdentifier>
    </imsx_POXRequestHeaderInfo>
  </imsx_POXHeader>
  <imsx_POXBody>
    <replaceResultRequest>
      <resultRecord>
        <sourcedGUID>
          <sourcedId>${this.escapeXML(sourcedId)}</sourcedId>
        </sourcedGUID>
        <result>
          <resultScore>
            <language>en</language>
            <textString>${score}</textString>
          </resultScore>
          ${resultDataXML}
        </result>
      </resultRecord>
    </replaceResultRequest>
  </imsx_POXBody>
</imsx_POXEnvelopeRequest>`;
  }

  /**
   * Parse grade passback response
   */
  private parseGradePassbackResponse(responseXML: string): boolean {
    try {
      // Simple XML parsing - in production, use a proper XML parser
      return responseXML.includes('success') && !responseXML.includes('failure');
    } catch (error) {
      console.error('Failed to parse grade passback response:', error);
      return false;
    }
  }

  /**
   * Build OAuth authorization header
   */
  private buildOAuthHeader(method: string, url: string, params: Record<string, string>): string {
    const oauthParams = {
      oauth_consumer_key: this.consumerKey,
      oauth_nonce: crypto.randomBytes(16).toString('hex'),
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
      oauth_version: '1.0',
      ...params
    };

    const signature = this.generateSignature(method, url, oauthParams);
    oauthParams.oauth_signature = signature;

    const authHeader = 'OAuth ' + Object.entries(oauthParams)
      .map(([key, value]) => `${key}="${this.percentEncode(value)}"`)
      .join(', ');

    return authHeader;
  }

  /**
   * Escape XML special characters
   */
  private escapeXML(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Generate LTI launch URL with parameters
   */
  generateLaunchUrl(baseUrl: string, params: Record<string, string>): string {
    const oauthParams = {
      oauth_consumer_key: this.consumerKey,
      oauth_nonce: crypto.randomBytes(16).toString('hex'),
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
      oauth_version: '1.0',
      ...params
    };

    const signature = this.generateSignature('POST', baseUrl, oauthParams);
    oauthParams.oauth_signature = signature;

    const queryString = Object.entries(oauthParams)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');

    return `${baseUrl}?${queryString}`;
  }

  /**
   * Validate LTI version compatibility
   */
  isVersionSupported(version: string): boolean {
    const supportedVersions = ['LTI-1p0', 'LTI-1p1', 'LTI-1p2'];
    return supportedVersions.includes(version);
  }

  /**
   * Check if grade passback is supported
   */
  supportsGradePassback(launchRequest: LTILaunchRequest): boolean {
    return !!(launchRequest.lis_outcome_service_url && launchRequest.lis_result_sourcedid);
  }
}