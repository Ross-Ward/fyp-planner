// Single Sign-On (SSO) Service

import { SSOConfig, SSOUser, IntegrationError } from '../integrations/calendar/types';
import { prisma } from '../prisma';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

export class SSOService {
  private config: SSOConfig;

  constructor(config: SSOConfig) {
    this.config = config;
  }

  /**
   * Generate SAML authentication request
   */
  generateSAMLRequest(relayState?: string): { url: string; samlRequest: string } {
    if (this.config.type !== 'saml') {
      throw new IntegrationError('Not a SAML configuration') as IntegrationError;
    }

    const requestId = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    
    const samlRequest = `
<?xml version="1.0" encoding="UTF-8"?>
<samlp:AuthnRequest 
    xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"
    xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"
    ID="${requestId}"
    Version="2.0"
    IssueInstant="${timestamp}"
    Destination="${this.config.settings.ssoUrl}"
    AssertionConsumerServiceURL="${process.env.NEXTAUTH_URL}/api/sso/saml/callback"
    ProtocolBinding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST">
    <saml:Issuer>${this.config.settings.entityId}</saml:Issuer>
    <samlp:NameIDPolicy Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress" AllowCreate="true"/>
</samlp:AuthnRequest>
    `.trim();

    const encodedRequest = Buffer.from(samlRequest).toString('base64');
    
    const params = new URLSearchParams({
      SAMLRequest: encodedRequest
    });

    if (relayState) {
      params.set('RelayState', relayState);
    }

    return {
      url: `${this.config.settings.ssoUrl}?${params.toString()}`,
      samlRequest: encodedRequest
    };
  }

  /**
   * Validate SAML response
   */
  async validateSAMLResponse(samlResponse: string, relayState?: string): Promise<SSOUser> {
    if (this.config.type !== 'saml') {
      throw new IntegrationError('Not a SAML configuration') as IntegrationError;
    }

    try {
      // Decode SAML response
      const decodedResponse = Buffer.from(samlResponse, 'base64').toString('utf-8');
      
      // Parse SAML response (simplified - in production, use a proper SAML library)
      const userInfo = this.parseSAMLResponse(decodedResponse);
      
      // Validate signature if certificate is provided
      if (this.config.settings.certificate) {
        const isValid = this.validateSAMLSignature(decodedResponse, this.config.settings.certificate);
        if (!isValid) {
          throw new Error('Invalid SAML signature');
        }
      }

      return userInfo;
    } catch (error) {
      throw new IntegrationError(`SAML validation failed: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Generate OAuth2 authorization URL
   */
  generateOAuth2URL(redirectUri: string, state?: string): string {
    if (this.config.type !== 'oauth2') {
      throw new IntegrationError('Not an OAuth2 configuration') as IntegrationError;
    }

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.settings.clientId!,
      redirect_uri: redirectUri,
      scope: this.config.settings.scope || 'openid profile email',
      state: state || crypto.randomUUID()
    });

    return `${this.config.settings.ssoUrl}?${params.toString()}`;
  }

  /**
   * Exchange OAuth2 code for tokens
   */
  async exchangeOAuth2Code(code: string, redirectUri: string): Promise<{ accessToken: string; idToken?: string }> {
    if (this.config.type !== 'oauth2') {
      throw new IntegrationError('Not an OAuth2 configuration') as IntegrationError;
    }

    try {
      const response = await fetch(this.config.settings.tokenUrl || `${this.config.settings.ssoUrl}/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${this.config.settings.clientId}:${this.config.settings.clientSecret}`).toString('base64')}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri
        })
      });

      if (!response.ok) {
        throw new Error(`OAuth2 token exchange failed: ${response.status}`);
      }

      const data = await response.json();
      return {
        accessToken: data.access_token,
        idToken: data.id_token
      };
    } catch (error) {
      throw new IntegrationError(`OAuth2 code exchange failed: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get user info from OAuth2 provider
   */
  async getOAuth2UserInfo(accessToken: string): Promise<SSOUser> {
    if (this.config.type !== 'oauth2') {
      throw new IntegrationError('Not an OAuth2 configuration') as IntegrationError;
    }

    try {
      const response = await fetch(this.config.settings.userInfoUrl || `${this.config.settings.ssoUrl}/userinfo`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get user info: ${response.status}`);
      }

      const userInfo = await response.json();
      
      return {
        externalId: userInfo.sub || userInfo.id,
        email: userInfo.email,
        firstName: userInfo.given_name || userInfo.first_name || '',
        lastName: userInfo.family_name || userInfo.last_name || '',
        attributes: userInfo
      };
    } catch (error) {
      throw new IntegrationError(`Failed to get OAuth2 user info: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Authenticate with LDAP
   */
  async authenticateLDAP(username: string, password: string): Promise<SSOUser> {
    if (this.config.type !== 'ldap') {
      throw new IntegrationError('Not an LDAP configuration') as IntegrationError;
    }

    try {
      // LDAP authentication implementation would go here
      // This is a simplified placeholder
      const ldap = require('ldapjs');
      
      const client = ldap.createClient({
        url: this.config.settings.ldapUrl
      });

      return new Promise((resolve, reject) => {
        const userDN = `uid=${username},${this.config.settings.ldapBaseDn}`;
        
        client.bind(userDN, password, (err: any) => {
          if (err) {
            reject(new Error(`LDAP authentication failed: ${err.message}`));
            return;
          }

          // Search for user attributes
          client.search(userDN, {
            scope: 'base',
            attributes: ['mail', 'givenName', 'sn', 'displayName']
          }, (err: any, res: any) => {
            if (err) {
              reject(new Error(`LDAP search failed: ${err.message}`));
              return;
            }

            let userInfo: any = {};
            
            res.on('searchEntry', (entry: any) => {
              userInfo = entry.object;
            });

            res.on('end', () => {
              resolve({
                externalId: username,
                email: userInfo.mail || `${username}@${this.config.domain}`,
                firstName: userInfo.givenName || '',
                lastName: userInfo.sn || '',
                attributes: userInfo
              });
            });

            res.on('error', (err: any) => {
              reject(new Error(`LDAP search error: ${err.message}`));
            });
          });
        });
      });
    } catch (error) {
      throw new IntegrationError(`LDAP authentication failed: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Generate CAS login URL
   */
  generateCASURL(service: string): string {
    if (this.config.type !== 'cas') {
      throw new IntegrationError('Not a CAS configuration') as IntegrationError;
    }

    const params = new URLSearchParams({
      service
    });

    return `${this.config.settings.ssoUrl}/login?${params.toString()}`;
  }

  /**
   * Validate CAS ticket
   */
  async validateCASTicket(ticket: string, service: string): Promise<SSOUser> {
    if (this.config.type !== 'cas') {
      throw new IntegrationError('Not a CAS configuration') as IntegrationError;
    }

    try {
      const params = new URLSearchParams({
        ticket,
        service
      });

      const response = await fetch(`${this.config.settings.ssoUrl}/validate?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`CAS validation failed: ${response.status}`);
      }

      const responseText = await response.text();
      const lines = responseText.split('\n');
      
      if (lines[0] !== 'yes') {
        throw new Error('CAS ticket validation failed');
      }

      const username = lines[1];
      
      return {
        externalId: username,
        email: `${username}@${this.config.domain}`,
        firstName: '',
        lastName: '',
        attributes: { username }
      };
    } catch (error) {
      throw new IntegrationError(`CAS ticket validation failed: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Create or update user from SSO
   */
  async createOrUpdateUser(ssoUser: SSOUser): Promise<any> {
    try {
      // Find existing user by email or SSO record
      let user = await prisma.user.findFirst({
        where: {
          OR: [
            { email: ssoUser.email },
            {
              ssoUsers: {
                some: {
                  externalId: ssoUser.externalId,
                  provider: {
                    domain: this.config.domain
                  }
                }
              }
            }
          ]
        }
      });

      if (!user) {
        // Create new user
        user = await prisma.user.create({
          data: {
            email: ssoUser.email,
            firstName: ssoUser.firstName,
            lastName: ssoUser.lastName,
            emailVerified: new Date(), // Trust SSO verification
            role: 'STUDENT' // Default role, can be updated based on attributes
          }
        });
      }

      // Create or update SSO user record
      await prisma.sSOUser.upsert({
        where: {
          providerId_externalId: {
            providerId: this.config.id,
            externalId: ssoUser.externalId
          }
        },
        create: {
          providerId: this.config.id,
          userId: user.id,
          externalId: ssoUser.externalId,
          attributes: ssoUser.attributes,
          lastLoginAt: new Date()
        },
        update: {
          attributes: ssoUser.attributes,
          lastLoginAt: new Date()
        }
      });

      return user;
    } catch (error) {
      throw new IntegrationError(`Failed to create/update user: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Parse SAML response (simplified)
   */
  private parseSAMLResponse(samlResponse: string): SSOUser {
    // This is a simplified parser - in production, use a proper SAML library
    const emailMatch = samlResponse.match(/<saml:AttributeValue[^>]*>([^<]*@[^<]*)<\/saml:AttributeValue>/);
    const nameMatch = samlResponse.match(/<saml:NameID[^>]*>([^<]*)<\/saml:NameID>/);
    
    const email = emailMatch?.[1] || '';
    const nameId = nameMatch?.[1] || '';
    
    return {
      externalId: nameId,
      email: email || nameId,
      firstName: '',
      lastName: '',
      attributes: {
        nameId,
        email
      }
    };
  }

  /**
   * Validate SAML signature (simplified)
   */
  private validateSAMLSignature(samlResponse: string, certificate: string): boolean {
    // This is a placeholder - in production, use a proper SAML library
    // for signature validation
    return true;
  }

  /**
   * Test SSO connection
   */
  async testConnection(): Promise<boolean> {
    try {
      switch (this.config.type) {
        case 'saml':
          // Test SAML metadata endpoint
          const metadataResponse = await fetch(`${this.config.settings.ssoUrl}/metadata`);
          return metadataResponse.ok;
        
        case 'oauth2':
          // Test OAuth2 discovery endpoint
          const discoveryResponse = await fetch(`${this.config.settings.ssoUrl}/.well-known/openid_configuration`);
          return discoveryResponse.ok;
        
        case 'ldap':
          // Test LDAP connection
          const ldap = require('ldapjs');
          const client = ldap.createClient({
            url: this.config.settings.ldapUrl
          });
          
          return new Promise((resolve) => {
            client.bind(this.config.settings.ldapBindDn, this.config.settings.ldapBindPassword, (err: any) => {
              client.unbind();
              resolve(!err);
            });
          });
        
        case 'cas':
          // Test CAS login endpoint
          const casResponse = await fetch(`${this.config.settings.ssoUrl}/login`);
          return casResponse.ok;
        
        default:
          return false;
      }
    } catch (error) {
      return false;
    }
  }
}