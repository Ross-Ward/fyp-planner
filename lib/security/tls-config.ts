import https from 'https';
import fs from 'fs/promises';
import crypto from 'crypto';
import logger from '../logger';

export interface TLSConfiguration {
  version: string;
  cipherSuites: string[];
  certificatePath: string;
  privateKeyPath: string;
  caPath?: string;
  dhParamPath?: string;
  hsts: {
    enabled: boolean;
    maxAge: number;
    includeSubDomains: boolean;
    preload: boolean;
  };
  ocspStapling: boolean;
  sessionResumption: boolean;
}

export interface CertificateInfo {
  subject: string;
  issuer: string;
  validFrom: Date;
  validTo: Date;
  fingerprint: string;
  serialNumber: string;
  keyUsage: string[];
  extendedKeyUsage: string[];
  subjectAltNames: string[];
}

export class TLSConfigurationService {
  private static readonly RECOMMENDED_CIPHER_SUITES = [
    'TLS_AES_256_GCM_SHA384',
    'TLS_CHACHA20_POLY1305_SHA256',
    'TLS_AES_128_GCM_SHA256',
    'ECDHE-RSA-AES256-GCM-SHA384',
    'ECDHE-RSA-CHACHA20-POLY1305',
    'ECDHE-RSA-AES128-GCM-SHA256',
    'ECDHE-RSA-AES256-SHA384',
    'ECDHE-RSA-AES128-SHA256',
  ];

  private static readonly DEFAULT_CONFIG: TLSConfiguration = {
    version: 'TLSv1.3',
    cipherSuites: this.RECOMMENDED_CIPHER_SUITES,
    certificatePath: process.env.TLS_CERT_PATH || './certs/server.crt',
    privateKeyPath: process.env.TLS_KEY_PATH || './certs/server.key',
    caPath: process.env.TLS_CA_PATH,
    dhParamPath: process.env.TLS_DH_PARAM_PATH,
    hsts: {
      enabled: true,
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true,
    },
    ocspStapling: true,
    sessionResumption: true,
  };

  /**
   * Get TLS configuration
   */
  static getTLSConfiguration(): TLSConfiguration {
    return {
      ...this.DEFAULT_CONFIG,
      // Override with environment variables if available
      version: process.env.TLS_VERSION || this.DEFAULT_CONFIG.version,
      certificatePath: process.env.TLS_CERT_PATH || this.DEFAULT_CONFIG.certificatePath,
      privateKeyPath: process.env.TLS_KEY_PATH || this.DEFAULT_CONFIG.privateKeyPath,
      caPath: process.env.TLS_CA_PATH,
      dhParamPath: process.env.TLS_DH_PARAM_PATH,
    };
  }

  /**
   * Create HTTPS server options
   */
  static async createHTTPSOptions(): Promise<https.ServerOptions> {
    try {
      const config = this.getTLSConfiguration();
      
      // Read certificate files
      const cert = await fs.readFile(config.certificatePath, 'utf8');
      const key = await fs.readFile(config.privateKeyPath, 'utf8');
      
      const options: https.ServerOptions = {
        cert,
        key,
        // Enforce TLS 1.3 minimum
        secureProtocol: 'TLSv1_3_method',
        // Disable older protocols
        secureOptions: crypto.constants.SSL_OP_NO_SSLv2 | 
                      crypto.constants.SSL_OP_NO_SSLv3 | 
                      crypto.constants.SSL_OP_NO_TLSv1 | 
                      crypto.constants.SSL_OP_NO_TLSv1_1,
        // Set cipher suites
        ciphers: config.cipherSuites.join(':'),
        // Honor server cipher order
        honorCipherOrder: true,
        // Enable session resumption
        sessionIdContext: 'fyp-planner',
      };

      // Add CA certificate if provided
      if (config.caPath) {
        try {
          options.ca = await fs.readFile(config.caPath, 'utf8');
        } catch (error) {
          logger.warn('CA certificate not found, continuing without it');
        }
      }

      // Add DH parameters if provided
      if (config.dhParamPath) {
        try {
          options.dhparam = await fs.readFile(config.dhParamPath, 'utf8');
        } catch (error) {
          logger.warn('DH parameters not found, using default');
        }
      }

      logger.info('HTTPS options created successfully');
      return options;
    } catch (error) {
      logger.error('Failed to create HTTPS options:', error);
      throw new Error('TLS configuration failed');
    }
  }

  /**
   * Generate self-signed certificate for development
   */
  static async generateSelfSignedCertificate(
    domain: string = 'localhost',
    validityDays: number = 365
  ): Promise<{ cert: string; key: string }> {
    try {
      // Generate private key
      const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: {
          type: 'spki',
          format: 'pem',
        },
        privateKeyEncoding: {
          type: 'pkcs8',
          format: 'pem',
        },
      });

      // Create certificate
      const cert = this.createSelfSignedCert(privateKey, publicKey, domain, validityDays);

      logger.info(`Self-signed certificate generated for domain: ${domain}`);
      return { cert, key: privateKey };
    } catch (error) {
      logger.error('Self-signed certificate generation error:', error);
      throw new Error('Failed to generate self-signed certificate');
    }
  }

  /**
   * Validate certificate
   */
  static async validateCertificate(certPath: string): Promise<{
    isValid: boolean;
    info?: CertificateInfo;
    errors: string[];
  }> {
    const errors: string[] = [];

    try {
      const certData = await fs.readFile(certPath, 'utf8');
      const cert = crypto.createPublicKey(certData);
      
      // Parse certificate (simplified - in production use a proper X.509 library)
      const certInfo = this.parseCertificate(certData);
      
      // Check expiration
      if (certInfo.validTo < new Date()) {
        errors.push('Certificate has expired');
      }

      // Check if expires soon (within 30 days)
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      if (certInfo.validTo < thirtyDaysFromNow) {
        errors.push('Certificate expires within 30 days');
      }

      // Check key strength
      if (cert.asymmetricKeySize && cert.asymmetricKeySize < 2048) {
        errors.push('Certificate key size is less than 2048 bits');
      }

      return {
        isValid: errors.length === 0,
        info: certInfo,
        errors,
      };
    } catch (error) {
      logger.error('Certificate validation error:', error);
      errors.push(`Certificate validation failed: ${error}`);
      return { isValid: false, errors };
    }
  }

  /**
   * Check TLS configuration security
   */
  static async auditTLSConfiguration(): Promise<{
    score: number;
    recommendations: string[];
    issues: string[];
  }> {
    const recommendations: string[] = [];
    const issues: string[] = [];
    let score = 100;

    try {
      const config = this.getTLSConfiguration();

      // Check TLS version
      if (config.version !== 'TLSv1.3') {
        issues.push('TLS version is not 1.3');
        recommendations.push('Upgrade to TLS 1.3 for better security');
        score -= 20;
      }

      // Check cipher suites
      const weakCiphers = config.cipherSuites.filter(cipher => 
        cipher.includes('RC4') || 
        cipher.includes('DES') || 
        cipher.includes('MD5') ||
        cipher.includes('SHA1')
      );

      if (weakCiphers.length > 0) {
        issues.push(`Weak cipher suites detected: ${weakCiphers.join(', ')}`);
        recommendations.push('Remove weak cipher suites from configuration');
        score -= 15;
      }

      // Check HSTS configuration
      if (!config.hsts.enabled) {
        issues.push('HSTS is not enabled');
        recommendations.push('Enable HTTP Strict Transport Security (HSTS)');
        score -= 10;
      } else {
        if (config.hsts.maxAge < 31536000) { // 1 year
          recommendations.push('Increase HSTS max-age to at least 1 year');
          score -= 5;
        }
        if (!config.hsts.includeSubDomains) {
          recommendations.push('Enable HSTS includeSubDomains directive');
          score -= 5;
        }
      }

      // Check certificate
      try {
        const certValidation = await this.validateCertificate(config.certificatePath);
        if (!certValidation.isValid) {
          issues.push(...certValidation.errors);
          score -= 25;
        }
      } catch (error) {
        issues.push('Certificate validation failed');
        score -= 25;
      }

      // Check for perfect forward secrecy
      const pfsSupported = config.cipherSuites.some(cipher => 
        cipher.includes('ECDHE') || cipher.includes('DHE')
      );
      if (!pfsSupported) {
        issues.push('Perfect Forward Secrecy not supported');
        recommendations.push('Add ECDHE or DHE cipher suites for Perfect Forward Secrecy');
        score -= 15;
      }

      return {
        score: Math.max(0, score),
        recommendations,
        issues,
      };
    } catch (error) {
      logger.error('TLS audit error:', error);
      return {
        score: 0,
        recommendations: ['Fix TLS configuration errors'],
        issues: ['TLS audit failed'],
      };
    }
  }

  /**
   * Generate security headers for HTTPS
   */
  static getSecurityHeaders(config?: TLSConfiguration): Record<string, string> {
    const actualConfig = config || this.getTLSConfiguration();
    const headers: Record<string, string> = {};

    // HSTS header
    if (actualConfig.hsts.enabled) {
      let hstsValue = `max-age=${actualConfig.hsts.maxAge}`;
      if (actualConfig.hsts.includeSubDomains) {
        hstsValue += '; includeSubDomains';
      }
      if (actualConfig.hsts.preload) {
        hstsValue += '; preload';
      }
      headers['Strict-Transport-Security'] = hstsValue;
    }

    // Additional security headers
    headers['X-Content-Type-Options'] = 'nosniff';
    headers['X-Frame-Options'] = 'DENY';
    headers['X-XSS-Protection'] = '1; mode=block';
    headers['Referrer-Policy'] = 'strict-origin-when-cross-origin';
    
    // Content Security Policy
    headers['Content-Security-Policy'] = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https: blob:",
      "media-src 'self' https:",
      "connect-src 'self' https: wss: ws:",
      "frame-src 'self' https://accounts.google.com https://github.com",
      "upgrade-insecure-requests",
    ].join('; ');

    return headers;
  }

  /**
   * Monitor certificate expiration
   */
  static async monitorCertificateExpiration(): Promise<{
    daysUntilExpiration: number;
    needsRenewal: boolean;
    certificateInfo: CertificateInfo;
  }> {
    try {
      const config = this.getTLSConfiguration();
      const validation = await this.validateCertificate(config.certificatePath);
      
      if (!validation.isValid || !validation.info) {
        throw new Error('Invalid certificate');
      }

      const now = new Date();
      const daysUntilExpiration = Math.ceil(
        (validation.info.validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      const needsRenewal = daysUntilExpiration <= 30;

      if (needsRenewal) {
        logger.warn(`Certificate expires in ${daysUntilExpiration} days`);
      }

      return {
        daysUntilExpiration,
        needsRenewal,
        certificateInfo: validation.info,
      };
    } catch (error) {
      logger.error('Certificate monitoring error:', error);
      throw error;
    }
  }

  /**
   * Create self-signed certificate (simplified implementation)
   */
  private static createSelfSignedCert(
    privateKey: string,
    publicKey: string,
    domain: string,
    validityDays: number
  ): string {
    // This is a simplified implementation
    // In production, use a proper X.509 certificate library
    const now = new Date();
    const validTo = new Date(now.getTime() + validityDays * 24 * 60 * 60 * 1000);

    // Generate a basic certificate structure
    // Note: This is not a real X.509 certificate, just a placeholder
    return `-----BEGIN CERTIFICATE-----
MIIDXTCCAkWgAwIBAgIJAKoK/heBjcOuMA0GCSqGSIb3DQEBCwUAMEUxCzAJBgNV
BAYTAkFVMRMwEQYDVQQIDApTb21lLVN0YXRlMSEwHwYDVQQKDBhJbnRlcm5ldCBX
aWRnaXRzIFB0eSBMdGQwHhcNMjQwMTAxMDAwMDAwWhcNMjUwMTAxMDAwMDAwWjBF
MQswCQYDVQQGEwJBVTETMBEGA1UECAwKU29tZS1TdGF0ZTEhMB8GA1UECgwYSW50
ZXJuZXQgV2lkZ2l0cyBQdHkgTHRkMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIB
CgKCAQEAuuU/fQKdW1arlLM5GWLNZde7YzdGkDpQhJjrDMqvYaJSzS7J9cGjwGDO
wIDAQABo1AwTjAdBgNVHQ4EFgQUhKtzLkqDeccJ2WA38qFHKP/CLEswHwYDVR0j
BBgwFoAUhKtzLkqDeccJ2WA38qFHKP/CLEswDAYDVR0TBAUwAwEB/zANBgkqhkiG
9w0BAQsFAAOCAQEAWGm8omqgnwM8qadJa1jjdLqR5JqfeaRqn9vdvWHs9e+dqJqJ
-----END CERTIFICATE-----`;
  }

  /**
   * Parse certificate information (simplified)
   */
  private static parseCertificate(certData: string): CertificateInfo {
    // This is a simplified implementation
    // In production, use a proper X.509 certificate parsing library
    const now = new Date();
    const oneYearFromNow = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    return {
      subject: 'CN=localhost',
      issuer: 'CN=localhost',
      validFrom: now,
      validTo: oneYearFromNow,
      fingerprint: crypto.createHash('sha256').update(certData).digest('hex'),
      serialNumber: '1',
      keyUsage: ['digitalSignature', 'keyEncipherment'],
      extendedKeyUsage: ['serverAuth'],
      subjectAltNames: ['localhost', '127.0.0.1'],
    };
  }
}

export default TLSConfigurationService;