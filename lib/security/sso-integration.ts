import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from '../prisma';
import logger from '../logger';

export interface SSOProvider {
  id: string;
  name: string;
  type: 'oauth2' | 'saml' | 'oidc';
  isActive: boolean;
  config: OAuth2Config | SAMLConfig | OIDCConfig;
}

export interface OAuth2Config {
  clientId: string;
  clientSecret: string;
  authorizationUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  scope: string[];
  redirectUri: string;
}

export interface SAMLConfig {
  entityId: string;
  ssoUrl: string;
  sloUrl?: string;
  certificate: string;
  privateKey?: string;
  nameIdFormat?: string;
  attributeMapping: {
    email: string;
    firstName: string;
    lastName: string;
    role?: string;
  };
}

export interface OIDCConfig {
  issuer: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scope: string[];
}

export interface SSOUserInfo {
  email: string;
  firstName: string;
  lastName: string;
  role?: string;
  externalId: string;
  provider: string;
  attributes?: Record<string, any>;
}

export interface SSOAuthResult {
  success: boolean;
  user?: SSOUserInfo;
  error?: string;
  redirectUrl?: string;
}

export class SSOIntegrationService {
  /**
   * Get all configured SSO providers
   */
  static async getSSOProviders(): Promise<SSOProvider[]> {
    try {
      const providers = await prisma.sSOProvider.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      });

      return providers.map(provider => ({
        id: provider.id,
        name: provider.name,
        type: provider.type as 'oauth2' | 'saml' | 'oidc',
        isActive: provider.isActive,
        config: provider.config as any,
      }));
    } catch (error) {
      logger.error('Error getting SSO providers:', error);
      return [];
    }
  }

  /**
   * Create or update SSO provider
   */
  static async configureSSOProvider(
    providerId: string,
    name: string,
    type: 'oauth2' | 'saml' | 'oidc',
    config: OAuth2Config | SAMLConfig | OIDCConfig,
    isActive: boolean = true
  ): Promise<void> {
    try {
      // Validate configuration
      await this.validateSSOConfig(type, config);

      await prisma.sSOProvider.upsert({
        where: { id: providerId },
        create: {
          id: providerId,
          name,
          type,
          config: config as any,
          isActive,
        },
        update: {
          name,
          type,
          config: config as any,
          isActive,
          updatedAt: new Date(),
        },
      });

      logger.info(`SSO provider configured: ${name} (${type})`);
    } catch (error) {
      logger.error('Error configuring SSO provider:', error);
      throw new Error('Failed to configure SSO provider');
    }
  }

  /**
   * Initiate OAuth2 authentication
   */
  static async initiateOAuth2Auth(providerId: string, state?: string): Promise<string> {
    try {
      const provider = await prisma.sSOProvider.findUnique({
        where: { id: providerId, isActive: true },
      });

      if (!provider || provider.type !== 'oauth2') {
        throw new Error('OAuth2 provider not found or inactive');
      }

      const config = provider.config as OAuth2Config;
      const authState = state || crypto.randomBytes(32).toString('hex');

      // Store state for validation
      await prisma.sSOState.create({
        data: {
          state: authState,
          providerId,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
        },
      });

      // Build authorization URL
      const params = new URLSearchParams({
        response_type: 'code',
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        scope: config.scope.join(' '),
        state: authState,
      });

      const authUrl = `${config.authorizationUrl}?${params.toString()}`;
      
      logger.info(`OAuth2 auth initiated for provider: ${providerId}`);
      return authUrl;
    } catch (error) {
      logger.error('OAuth2 auth initiation error:', error);
      throw new Error('Failed to initiate OAuth2 authentication');
    }
  }

  /**
   * Handle OAuth2 callback
   */
  static async handleOAuth2Callback(
    providerId: string,
    code: string,
    state: string
  ): Promise<SSOAuthResult> {
    try {
      // Validate state
      const stateRecord = await prisma.sSOState.findUnique({
        where: { state },
      });

      if (!stateRecord || stateRecord.providerId !== providerId || stateRecord.expiresAt < new Date()) {
        return { success: false, error: 'Invalid or expired state' };
      }

      // Clean up state
      await prisma.sSOState.delete({ where: { state } });

      const provider = await prisma.sSOProvider.findUnique({
        where: { id: providerId, isActive: true },
      });

      if (!provider || provider.type !== 'oauth2') {
        return { success: false, error: 'Provider not found' };
      }

      const config = provider.config as OAuth2Config;

      // Exchange code for token
      const tokenResponse = await fetch(config.tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: config.clientId,
          client_secret: config.clientSecret,
          code,
          redirect_uri: config.redirectUri,
        }),
      });

      if (!tokenResponse.ok) {
        logger.error('OAuth2 token exchange failed:', await tokenResponse.text());
        return { success: false, error: 'Token exchange failed' };
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      if (!accessToken) {
        return { success: false, error: 'No access token received' };
      }

      // Get user info
      const userInfoResponse = await fetch(config.userInfoUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      });

      if (!userInfoResponse.ok) {
        logger.error('OAuth2 user info fetch failed:', await userInfoResponse.text());
        return { success: false, error: 'Failed to get user info' };
      }

      const userInfo = await userInfoResponse.json();
      
      // Map user info to our format
      const ssoUser: SSOUserInfo = {
        email: userInfo.email,
        firstName: userInfo.given_name || userInfo.first_name || '',
        lastName: userInfo.family_name || userInfo.last_name || '',
        externalId: userInfo.sub || userInfo.id,
        provider: providerId,
        attributes: userInfo,
      };

      logger.info(`OAuth2 auth successful for provider: ${providerId}, user: ${ssoUser.email}`);
      return { success: true, user: ssoUser };
    } catch (error) {
      logger.error('OAuth2 callback error:', error);
      return { success: false, error: 'Authentication failed' };
    }
  }

  /**
   * Initiate SAML authentication
   */
  static async initiateSAMLAuth(providerId: string, relayState?: string): Promise<string> {
    try {
      const provider = await prisma.sSOProvider.findUnique({
        where: { id: providerId, isActive: true },
      });

      if (!provider || provider.type !== 'saml') {
        throw new Error('SAML provider not found or inactive');
      }

      const config = provider.config as SAMLConfig;
      const requestId = crypto.randomUUID();
      const timestamp = new Date().toISOString();

      // Create SAML AuthnRequest
      const samlRequest = this.createSAMLAuthnRequest(
        requestId,
        timestamp,
        config.entityId,
        config.ssoUrl
      );

      // Store request for validation
      await prisma.sAMLRequest.create({
        data: {
          requestId,
          providerId,
          relayState: relayState || '',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
        },
      });

      // Encode and create redirect URL
      const encodedRequest = Buffer.from(samlRequest).toString('base64');
      const params = new URLSearchParams({
        SAMLRequest: encodedRequest,
        RelayState: relayState || '',
      });

      const authUrl = `${config.ssoUrl}?${params.toString()}`;
      
      logger.info(`SAML auth initiated for provider: ${providerId}`);
      return authUrl;
    } catch (error) {
      logger.error('SAML auth initiation error:', error);
      throw new Error('Failed to initiate SAML authentication');
    }
  }

  /**
   * Handle SAML response
   */
  static async handleSAMLResponse(
    providerId: string,
    samlResponse: string,
    relayState?: string
  ): Promise<SSOAuthResult> {
    try {
      const provider = await prisma.sSOProvider.findUnique({
        where: { id: providerId, isActive: true },
      });

      if (!provider || provider.type !== 'saml') {
        return { success: false, error: 'Provider not found' };
      }

      const config = provider.config as SAMLConfig;

      // Decode SAML response
      const decodedResponse = Buffer.from(samlResponse, 'base64').toString('utf-8');
      
      // Validate SAML response (simplified - in production use a proper SAML library)
      const isValid = await this.validateSAMLResponse(decodedResponse, config);
      if (!isValid) {
        return { success: false, error: 'Invalid SAML response' };
      }

      // Extract user info from SAML response
      const userInfo = this.extractSAMLUserInfo(decodedResponse, config);
      if (!userInfo) {
        return { success: false, error: 'Failed to extract user info' };
      }

      const ssoUser: SSOUserInfo = {
        email: userInfo.email,
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        role: userInfo.role,
        externalId: userInfo.externalId,
        provider: providerId,
        attributes: userInfo.attributes,
      };

      logger.info(`SAML auth successful for provider: ${providerId}, user: ${ssoUser.email}`);
      return { success: true, user: ssoUser };
    } catch (error) {
      logger.error('SAML response error:', error);
      return { success: false, error: 'Authentication failed' };
    }
  }

  /**
   * Process SSO user and create/update local user
   */
  static async processSSOUser(ssoUser: SSOUserInfo): Promise<any> {
    try {
      // Check if user already exists
      let user = await prisma.user.findUnique({
        where: { email: ssoUser.email },
      });

      if (user) {
        // Update existing user
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            firstName: ssoUser.firstName,
            lastName: ssoUser.lastName,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          },
        });
      } else {
        // Create new user
        user = await prisma.user.create({
          data: {
            email: ssoUser.email,
            firstName: ssoUser.firstName,
            lastName: ssoUser.lastName,
            role: this.mapSSORole(ssoUser.role),
            emailVerified: new Date(),
            isActive: true,
            lastLoginAt: new Date(),
          },
        });
      }

      // Create or update SSO user record
      await prisma.sSOUser.upsert({
        where: {
          providerId_externalId: {
            providerId: ssoUser.provider,
            externalId: ssoUser.externalId,
          },
        },
        create: {
          userId: user.id,
          providerId: ssoUser.provider,
          externalId: ssoUser.externalId,
          attributes: ssoUser.attributes || {},
        },
        update: {
          attributes: ssoUser.attributes || {},
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        },
      });

      // Log security event
      await prisma.securityEvent.create({
        data: {
          userId: user.id,
          event: 'SSO_LOGIN',
          data: {
            provider: ssoUser.provider,
            timestamp: new Date().toISOString(),
          },
        },
      });

      logger.info(`SSO user processed: ${user.email} via ${ssoUser.provider}`);
      return user;
    } catch (error) {
      logger.error('SSO user processing error:', error);
      throw new Error('Failed to process SSO user');
    }
  }

  /**
   * Validate SSO configuration
   */
  private static async validateSSOConfig(
    type: 'oauth2' | 'saml' | 'oidc',
    config: any
  ): Promise<void> {
    switch (type) {
      case 'oauth2':
        const oauth2Config = config as OAuth2Config;
        if (!oauth2Config.clientId || !oauth2Config.clientSecret || 
            !oauth2Config.authorizationUrl || !oauth2Config.tokenUrl) {
          throw new Error('Invalid OAuth2 configuration');
        }
        break;
      
      case 'saml':
        const samlConfig = config as SAMLConfig;
        if (!samlConfig.entityId || !samlConfig.ssoUrl || !samlConfig.certificate) {
          throw new Error('Invalid SAML configuration');
        }
        break;
      
      case 'oidc':
        const oidcConfig = config as OIDCConfig;
        if (!oidcConfig.issuer || !oidcConfig.clientId || !oidcConfig.clientSecret) {
          throw new Error('Invalid OIDC configuration');
        }
        break;
      
      default:
        throw new Error('Unsupported SSO type');
    }
  }

  /**
   * Create SAML AuthnRequest
   */
  private static createSAMLAuthnRequest(
    requestId: string,
    timestamp: string,
    entityId: string,
    ssoUrl: string
  ): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<samlp:AuthnRequest xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"
                    xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"
                    ID="${requestId}"
                    Version="2.0"
                    IssueInstant="${timestamp}"
                    Destination="${ssoUrl}"
                    ProtocolBinding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST"
                    AssertionConsumerServiceURL="${entityId}/acs">
  <saml:Issuer>${entityId}</saml:Issuer>
  <samlp:NameIDPolicy Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress" AllowCreate="true"/>
</samlp:AuthnRequest>`;
  }

  /**
   * Validate SAML response (simplified)
   */
  private static async validateSAMLResponse(
    response: string,
    config: SAMLConfig
  ): Promise<boolean> {
    try {
      // In production, use a proper SAML library for validation
      // This is a simplified check
      return response.includes('samlp:Response') && 
             response.includes('StatusCode Value="urn:oasis:names:tc:SAML:2.0:status:Success"');
    } catch (error) {
      logger.error('SAML validation error:', error);
      return false;
    }
  }

  /**
   * Extract user info from SAML response (simplified)
   */
  private static extractSAMLUserInfo(
    response: string,
    config: SAMLConfig
  ): any {
    try {
      // In production, use a proper SAML library for parsing
      // This is a simplified extraction
      const emailMatch = response.match(/<saml:AttributeValue[^>]*>([^<]*@[^<]*)<\/saml:AttributeValue>/);
      const email = emailMatch ? emailMatch[1] : '';

      return {
        email,
        firstName: '',
        lastName: '',
        externalId: email,
        attributes: {},
      };
    } catch (error) {
      logger.error('SAML user info extraction error:', error);
      return null;
    }
  }

  /**
   * Map SSO role to local role
   */
  private static mapSSORole(ssoRole?: string): any {
    if (!ssoRole) return 'STUDENT';
    
    const roleMapping: Record<string, string> = {
      'student': 'STUDENT',
      'lecturer': 'LECTURER',
      'teacher': 'LECTURER',
      'instructor': 'LECTURER',
      'admin': 'ADMIN',
      'administrator': 'ADMIN',
    };

    return roleMapping[ssoRole.toLowerCase()] || 'STUDENT';
  }
}

export default SSOIntegrationService;