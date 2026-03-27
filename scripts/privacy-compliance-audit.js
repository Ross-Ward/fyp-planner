#!/usr/bin/env node

/**
 * Privacy Compliance Audit Script
 * Tests GDPR, FERPA, and other privacy regulation compliance
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');

class PrivacyComplianceAuditor {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.results = {
      timestamp: new Date().toISOString(),
      gdprCompliance: {},
      ferpaCompliance: {},
      dataProtection: {},
      consentManagement: {},
      dataRetention: {},
      summary: {}
    };
    this.reportPath = path.join(__dirname, '../security-reports/privacy');
  }

  async runPrivacyAudit() {
    console.log('🛡️ Starting privacy compliance audit...\n');
    
    try {
      // Ensure reports directory exists
      if (!fs.existsSync(this.reportPath)) {
        fs.mkdirSync(this.reportPath, { recursive: true });
      }

      // Run privacy compliance tests
      await this.auditGDPRCompliance();
      await this.auditFERPACompliance();
      await this.auditDataProtection();
      await this.auditConsentManagement();
      await this.auditDataRetention();
      await this.auditDataMinimization();
      await this.auditRightToBeForgotten();
      await this.auditDataPortability();
      await this.auditPrivacyByDesign();
      
      await this.generatePrivacyReport();
      
      console.log('\n✅ Privacy compliance audit completed!');
      console.log(`📊 Report saved to: ${this.reportPath}/privacy-audit-${Date.now()}.json`);
      
    } catch (error) {
      console.error('❌ Privacy compliance audit failed:', error.message);
      process.exit(1);
    }
  }

  async auditGDPRCompliance() {
    console.log('🇪🇺 Auditing GDPR compliance...');
    
    const gdprRequirements = {
      lawfulBasis: await this.checkLawfulBasis(),
      consentManagement: await this.checkConsentManagement(),
      dataSubjectRights: await this.checkDataSubjectRights(),
      dataProtectionOfficer: await this.checkDataProtectionOfficer(),
      privacyNotice: await this.checkPrivacyNotice(),
      dataBreachNotification: await this.checkDataBreachNotification(),
      dataProtectionImpactAssessment: await this.checkDPIA(),
      recordsOfProcessing: await this.checkRecordsOfProcessing()
    };

    this.results.gdprCompliance = {
      requirements: gdprRequirements,
      compliant: Object.values(gdprRequirements).every(req => req.compliant),
      score: this.calculateComplianceScore(gdprRequirements)
    };
  }

  async checkLawfulBasis() {
    // Check if lawful basis for processing is documented
    const privacyFiles = [
      'lib/privacy/lawful-basis.ts',
      'lib/privacy/data-processing.ts',
      'components/privacy/privacy-notice.tsx'
    ];

    let documented = false;
    let details = [];

    for (const file of privacyFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        const lawfulBasisKeywords = [
          'consent',
          'contract',
          'legal obligation',
          'vital interests',
          'public task',
          'legitimate interests'
        ];

        const foundBasis = lawfulBasisKeywords.filter(keyword => 
          content.toLowerCase().includes(keyword.toLowerCase())
        );

        if (foundBasis.length > 0) {
          documented = true;
          details.push({
            file,
            lawfulBasis: foundBasis
          });
        }
      }
    }

    return {
      compliant: documented,
      details,
      recommendation: documented ? 
        'Lawful basis for processing is documented' : 
        'Document lawful basis for all data processing activities'
    };
  }

  async checkConsentManagement() {
    // Check for consent management implementation
    const consentFiles = [
      'components/privacy/consent-banner.tsx',
      'lib/privacy/consent-manager.ts',
      'app/api/privacy/consent/route.ts'
    ];

    let implemented = false;
    let features = [];

    for (const file of consentFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        const consentFeatures = [
          'granular consent',
          'withdraw consent',
          'consent preferences',
          'cookie consent',
          'marketing consent'
        ];

        const foundFeatures = consentFeatures.filter(feature => 
          content.toLowerCase().includes(feature.toLowerCase())
        );

        if (foundFeatures.length > 0) {
          implemented = true;
          features.push(...foundFeatures);
        }
      }
    }

    return {
      compliant: implemented && features.length >= 3,
      details: { features },
      recommendation: implemented ? 
        'Consent management is implemented' : 
        'Implement comprehensive consent management system'
    };
  }

  async checkDataSubjectRights() {
    // Check implementation of data subject rights
    const rightsEndpoints = [
      '/api/privacy/data-export',
      '/api/privacy/data-deletion',
      '/api/privacy/data-rectification',
      '/api/privacy/data-portability'
    ];

    let implementedRights = [];

    for (const endpoint of rightsEndpoints) {
      const filePath = path.join(__dirname, '..', 'app', endpoint, 'route.ts');
      if (fs.existsSync(filePath)) {
        implementedRights.push(endpoint);
      }
    }

    return {
      compliant: implementedRights.length >= 3,
      details: { implementedRights },
      recommendation: implementedRights.length >= 3 ? 
        'Data subject rights are implemented' : 
        'Implement all required data subject rights'
    };
  }

  async checkDataProtectionOfficer() {
    // Check for DPO contact information
    const dpoFiles = [
      'components/privacy/dpo-contact.tsx',
      'lib/privacy/dpo-info.ts'
    ];

    let dpoContactExists = false;

    for (const file of dpoFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('dpo') || content.includes('data protection officer')) {
          dpoContactExists = true;
          break;
        }
      }
    }

    return {
      compliant: dpoContactExists,
      details: { dpoContactExists },
      recommendation: dpoContactExists ? 
        'DPO contact information is available' : 
        'Provide Data Protection Officer contact information'
    };
  }

  async checkPrivacyNotice() {
    // Check for comprehensive privacy notice
    const privacyNoticePath = path.join(__dirname, '..', 'app', 'privacy', 'page.tsx');
    
    if (!fs.existsSync(privacyNoticePath)) {
      return {
        compliant: false,
        details: { exists: false },
        recommendation: 'Create comprehensive privacy notice'
      };
    }

    const content = fs.readFileSync(privacyNoticePath, 'utf8');
    
    const requiredSections = [
      'data controller',
      'data processing purposes',
      'legal basis',
      'data retention',
      'data subject rights',
      'contact information'
    ];

    const foundSections = requiredSections.filter(section => 
      content.toLowerCase().includes(section.toLowerCase())
    );

    return {
      compliant: foundSections.length >= 4,
      details: { foundSections, requiredSections },
      recommendation: foundSections.length >= 4 ? 
        'Privacy notice contains required information' : 
        'Enhance privacy notice with missing sections'
    };
  }

  async checkDataBreachNotification() {
    // Check for data breach notification procedures
    const breachFiles = [
      'lib/security/breach-notification.ts',
      'components/admin/incident-response.tsx'
    ];

    let proceduresExist = false;

    for (const file of breachFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('breach') || content.includes('incident')) {
          proceduresExist = true;
          break;
        }
      }
    }

    return {
      compliant: proceduresExist,
      details: { proceduresExist },
      recommendation: proceduresExist ? 
        'Data breach notification procedures exist' : 
        'Implement data breach notification procedures'
    };
  }

  async checkDPIA() {
    // Check for Data Protection Impact Assessment documentation
    const dpiaPath = path.join(__dirname, '..', 'docs', 'DPIA.md');
    
    return {
      compliant: fs.existsSync(dpiaPath),
      details: { exists: fs.existsSync(dpiaPath) },
      recommendation: fs.existsSync(dpiaPath) ? 
        'DPIA documentation exists' : 
        'Conduct and document Data Protection Impact Assessment'
    };
  }

  async checkRecordsOfProcessing() {
    // Check for records of processing activities
    const recordsPath = path.join(__dirname, '..', 'docs', 'processing-records.md');
    
    return {
      compliant: fs.existsSync(recordsPath),
      details: { exists: fs.existsSync(recordsPath) },
      recommendation: fs.existsSync(recordsPath) ? 
        'Records of processing activities exist' : 
        'Maintain records of processing activities'
    };
  }

  async auditFERPACompliance() {
    console.log('🎓 Auditing FERPA compliance...');
    
    const ferpaRequirements = {
      educationalRecords: await this.checkEducationalRecords(),
      accessControls: await this.checkFERPAAccessControls(),
      disclosureLogging: await this.checkDisclosureLogging(),
      parentalRights: await this.checkParentalRights(),
      directoryInformation: await this.checkDirectoryInformation(),
      auditTrail: await this.checkFERPAAuditTrail()
    };

    this.results.ferpaCompliance = {
      requirements: ferpaRequirements,
      compliant: Object.values(ferpaRequirements).every(req => req.compliant),
      score: this.calculateComplianceScore(ferpaRequirements)
    };
  }

  async checkEducationalRecords() {
    // Check protection of educational records
    const educationFiles = [
      'lib/ferpa/educational-records.ts',
      'components/student/academic-records.tsx'
    ];

    let protectionImplemented = false;

    for (const file of educationFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('educational') || content.includes('academic')) {
          protectionImplemented = true;
          break;
        }
      }
    }

    return {
      compliant: protectionImplemented,
      details: { protectionImplemented },
      recommendation: protectionImplemented ? 
        'Educational records protection implemented' : 
        'Implement educational records protection'
    };
  }

  async checkFERPAAccessControls() {
    // Check FERPA-specific access controls
    const accessControlPath = path.join(__dirname, '..', 'lib', 'security', 'ferpa-access.ts');
    
    return {
      compliant: fs.existsSync(accessControlPath),
      details: { exists: fs.existsSync(accessControlPath) },
      recommendation: fs.existsSync(accessControlPath) ? 
        'FERPA access controls implemented' : 
        'Implement FERPA-specific access controls'
    };
  }

  async checkDisclosureLogging() {
    // Check logging of educational record disclosures
    const loggingPath = path.join(__dirname, '..', 'lib', 'ferpa', 'disclosure-logging.ts');
    
    return {
      compliant: fs.existsSync(loggingPath),
      details: { exists: fs.existsSync(loggingPath) },
      recommendation: fs.existsSync(loggingPath) ? 
        'Disclosure logging implemented' : 
        'Implement disclosure logging for educational records'
    };
  }

  async checkParentalRights() {
    // Check implementation of parental rights (for students under 18)
    const parentalRightsPath = path.join(__dirname, '..', 'lib', 'ferpa', 'parental-rights.ts');
    
    return {
      compliant: fs.existsSync(parentalRightsPath),
      details: { exists: fs.existsSync(parentalRightsPath) },
      recommendation: fs.existsSync(parentalRightsPath) ? 
        'Parental rights implementation exists' : 
        'Implement parental rights for eligible students'
    };
  }

  async checkDirectoryInformation() {
    // Check directory information handling
    const directoryPath = path.join(__dirname, '..', 'lib', 'ferpa', 'directory-info.ts');
    
    return {
      compliant: fs.existsSync(directoryPath),
      details: { exists: fs.existsSync(directoryPath) },
      recommendation: fs.existsSync(directoryPath) ? 
        'Directory information handling implemented' : 
        'Implement directory information handling'
    };
  }

  async checkFERPAAuditTrail() {
    // Check FERPA audit trail implementation
    const auditPath = path.join(__dirname, '..', 'lib', 'ferpa', 'audit-trail.ts');
    
    return {
      compliant: fs.existsSync(auditPath),
      details: { exists: fs.existsSync(auditPath) },
      recommendation: fs.existsSync(auditPath) ? 
        'FERPA audit trail implemented' : 
        'Implement FERPA audit trail'
    };
  }

  async auditDataProtection() {
    console.log('🔒 Auditing data protection measures...');
    
    const dataProtectionMeasures = {
      encryptionAtRest: await this.checkEncryptionAtRest(),
      encryptionInTransit: await this.checkEncryptionInTransit(),
      accessLogging: await this.checkAccessLogging(),
      dataBackups: await this.checkDataBackups(),
      secureDataDeletion: await this.checkSecureDataDeletion(),
      dataAnonymization: await this.checkDataAnonymization()
    };

    this.results.dataProtection = {
      measures: dataProtectionMeasures,
      compliant: Object.values(dataProtectionMeasures).every(measure => measure.compliant),
      score: this.calculateComplianceScore(dataProtectionMeasures)
    };
  }

  async checkEncryptionAtRest() {
    const encryptionPath = path.join(__dirname, '..', 'lib', 'security', 'database-encryption.ts');
    
    if (!fs.existsSync(encryptionPath)) {
      return {
        compliant: false,
        details: { implemented: false },
        recommendation: 'Implement database encryption at rest'
      };
    }

    const content = fs.readFileSync(encryptionPath, 'utf8');
    const hasStrongEncryption = content.includes('aes-256') || content.includes('AES-256');

    return {
      compliant: hasStrongEncryption,
      details: { hasStrongEncryption },
      recommendation: hasStrongEncryption ? 
        'Strong encryption at rest implemented' : 
        'Implement AES-256 encryption for data at rest'
    };
  }

  async checkEncryptionInTransit() {
    const tlsConfigPath = path.join(__dirname, '..', 'lib', 'security', 'tls-config.ts');
    
    return {
      compliant: fs.existsSync(tlsConfigPath),
      details: { exists: fs.existsSync(tlsConfigPath) },
      recommendation: fs.existsSync(tlsConfigPath) ? 
        'TLS configuration implemented' : 
        'Implement TLS 1.3 for encryption in transit'
    };
  }

  async checkAccessLogging() {
    const auditLogPath = path.join(__dirname, '..', 'lib', 'security', 'audit-logger.ts');
    
    return {
      compliant: fs.existsSync(auditLogPath),
      details: { exists: fs.existsSync(auditLogPath) },
      recommendation: fs.existsSync(auditLogPath) ? 
        'Access logging implemented' : 
        'Implement comprehensive access logging'
    };
  }

  async checkDataBackups() {
    const backupPath = path.join(__dirname, '..', 'lib', 'backup', 'backup-service.ts');
    
    return {
      compliant: fs.existsSync(backupPath),
      details: { exists: fs.existsSync(backupPath) },
      recommendation: fs.existsSync(backupPath) ? 
        'Data backup system implemented' : 
        'Implement secure data backup system'
    };
  }

  async checkSecureDataDeletion() {
    const deletionPath = path.join(__dirname, '..', 'lib', 'privacy', 'secure-deletion.ts');
    
    return {
      compliant: fs.existsSync(deletionPath),
      details: { exists: fs.existsSync(deletionPath) },
      recommendation: fs.existsSync(deletionPath) ? 
        'Secure data deletion implemented' : 
        'Implement secure data deletion procedures'
    };
  }

  async checkDataAnonymization() {
    const anonymizationPath = path.join(__dirname, '..', 'lib', 'privacy', 'anonymization.ts');
    
    return {
      compliant: fs.existsSync(anonymizationPath),
      details: { exists: fs.existsExists(anonymizationPath) },
      recommendation: fs.existsSync(anonymizationPath) ? 
        'Data anonymization implemented' : 
        'Implement data anonymization for analytics'
    };
  }

  async auditConsentManagement() {
    console.log('✅ Auditing consent management...');
    
    const consentFeatures = {
      granularConsent: await this.checkGranularConsent(),
      consentWithdrawal: await this.checkConsentWithdrawal(),
      consentRecords: await this.checkConsentRecords(),
      cookieConsent: await this.checkCookieConsent(),
      marketingConsent: await this.checkMarketingConsent()
    };

    this.results.consentManagement = {
      features: consentFeatures,
      compliant: Object.values(consentFeatures).every(feature => feature.compliant),
      score: this.calculateComplianceScore(consentFeatures)
    };
  }

  async checkGranularConsent() {
    const consentPath = path.join(__dirname, '..', 'components', 'privacy', 'consent-preferences.tsx');
    
    if (!fs.existsSync(consentPath)) {
      return {
        compliant: false,
        details: { implemented: false },
        recommendation: 'Implement granular consent preferences'
      };
    }

    const content = fs.readFileSync(consentPath, 'utf8');
    const hasGranularOptions = content.includes('analytics') && 
                              content.includes('marketing') && 
                              content.includes('functional');

    return {
      compliant: hasGranularOptions,
      details: { hasGranularOptions },
      recommendation: hasGranularOptions ? 
        'Granular consent options implemented' : 
        'Implement granular consent categories'
    };
  }

  async checkConsentWithdrawal() {
    const withdrawalPath = path.join(__dirname, '..', 'app', 'api', 'privacy', 'withdraw-consent', 'route.ts');
    
    return {
      compliant: fs.existsSync(withdrawalPath),
      details: { exists: fs.existsSync(withdrawalPath) },
      recommendation: fs.existsSync(withdrawalPath) ? 
        'Consent withdrawal mechanism implemented' : 
        'Implement consent withdrawal functionality'
    };
  }

  async checkConsentRecords() {
    const recordsPath = path.join(__dirname, '..', 'lib', 'privacy', 'consent-records.ts');
    
    return {
      compliant: fs.existsSync(recordsPath),
      details: { exists: fs.existsSync(recordsPath) },
      recommendation: fs.existsSync(recordsPath) ? 
        'Consent records management implemented' : 
        'Implement consent records management'
    };
  }

  async checkCookieConsent() {
    const cookiePath = path.join(__dirname, '..', 'components', 'privacy', 'cookie-banner.tsx');
    
    return {
      compliant: fs.existsSync(cookiePath),
      details: { exists: fs.existsSync(cookiePath) },
      recommendation: fs.existsSync(cookiePath) ? 
        'Cookie consent banner implemented' : 
        'Implement cookie consent banner'
    };
  }

  async checkMarketingConsent() {
    const marketingPath = path.join(__dirname, '..', 'lib', 'privacy', 'marketing-consent.ts');
    
    return {
      compliant: fs.existsSync(marketingPath),
      details: { exists: fs.existsSync(marketingPath) },
      recommendation: fs.existsSync(marketingPath) ? 
        'Marketing consent management implemented' : 
        'Implement marketing consent management'
    };
  }

  async auditDataRetention() {
    console.log('📅 Auditing data retention policies...');
    
    const retentionPolicies = {
      retentionSchedule: await this.checkRetentionSchedule(),
      automaticDeletion: await this.checkAutomaticDeletion(),
      retentionNotices: await this.checkRetentionNotices(),
      legalHolds: await this.checkLegalHolds()
    };

    this.results.dataRetention = {
      policies: retentionPolicies,
      compliant: Object.values(retentionPolicies).every(policy => policy.compliant),
      score: this.calculateComplianceScore(retentionPolicies)
    };
  }

  async checkRetentionSchedule() {
    const schedulePath = path.join(__dirname, '..', 'lib', 'privacy', 'retention-schedule.ts');
    
    return {
      compliant: fs.existsSync(schedulePath),
      details: { exists: fs.existsSync(schedulePath) },
      recommendation: fs.existsSync(schedulePath) ? 
        'Data retention schedule implemented' : 
        'Implement data retention schedule'
    };
  }

  async checkAutomaticDeletion() {
    const deletionPath = path.join(__dirname, '..', 'lib', 'privacy', 'automatic-deletion.ts');
    
    return {
      compliant: fs.existsSync(deletionPath),
      details: { exists: fs.existsSync(deletionPath) },
      recommendation: fs.existsSync(deletionPath) ? 
        'Automatic deletion implemented' : 
        'Implement automatic data deletion'
    };
  }

  async checkRetentionNotices() {
    const noticesPath = path.join(__dirname, '..', 'components', 'privacy', 'retention-notices.tsx');
    
    return {
      compliant: fs.existsSync(noticesPath),
      details: { exists: fs.existsSync(noticesPath) },
      recommendation: fs.existsSync(noticesPath) ? 
        'Retention notices implemented' : 
        'Implement data retention notices'
    };
  }

  async checkLegalHolds() {
    const holdsPath = path.join(__dirname, '..', 'lib', 'privacy', 'legal-holds.ts');
    
    return {
      compliant: fs.existsSync(holdsPath),
      details: { exists: fs.existsSync(holdsPath) },
      recommendation: fs.existsSync(holdsPath) ? 
        'Legal holds system implemented' : 
        'Implement legal holds system'
    };
  }

  async auditDataMinimization() {
    console.log('📊 Auditing data minimization practices...');
    
    // Check database schema for unnecessary fields
    const schemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
    
    if (!fs.existsSync(schemaPath)) {
      return {
        compliant: false,
        details: { schemaExists: false },
        recommendation: 'Database schema not found'
      };
    }

    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Check for potentially unnecessary sensitive fields
    const sensitiveFields = [
      'ssn',
      'socialSecurityNumber',
      'creditCard',
      'bankAccount',
      'passport',
      'driverLicense'
    ];

    const foundSensitiveFields = sensitiveFields.filter(field => 
      schema.toLowerCase().includes(field.toLowerCase())
    );

    return {
      compliant: foundSensitiveFields.length === 0,
      details: { foundSensitiveFields },
      recommendation: foundSensitiveFields.length === 0 ? 
        'No unnecessary sensitive fields found' : 
        'Remove unnecessary sensitive data fields'
    };
  }

  async auditRightToBeForgotten() {
    console.log('🗑️ Auditing right to be forgotten implementation...');
    
    const deletionEndpoint = path.join(__dirname, '..', 'app', 'api', 'privacy', 'delete-account', 'route.ts');
    
    if (!fs.existsSync(deletionEndpoint)) {
      return {
        compliant: false,
        details: { implemented: false },
        recommendation: 'Implement account deletion endpoint'
      };
    }

    const content = fs.readFileSync(deletionEndpoint, 'utf8');
    
    // Check for comprehensive deletion
    const deletionFeatures = [
      'cascade delete',
      'anonymize',
      'backup cleanup',
      'third party deletion'
    ];

    const implementedFeatures = deletionFeatures.filter(feature => 
      content.toLowerCase().includes(feature.toLowerCase().replace(' ', ''))
    );

    return {
      compliant: implementedFeatures.length >= 2,
      details: { implementedFeatures },
      recommendation: implementedFeatures.length >= 2 ? 
        'Right to be forgotten properly implemented' : 
        'Enhance account deletion to include all data sources'
    };
  }

  async auditDataPortability() {
    console.log('📦 Auditing data portability implementation...');
    
    const exportEndpoint = path.join(__dirname, '..', 'app', 'api', 'privacy', 'export-data', 'route.ts');
    
    if (!fs.existsSync(exportEndpoint)) {
      return {
        compliant: false,
        details: { implemented: false },
        recommendation: 'Implement data export endpoint'
      };
    }

    const content = fs.readFileSync(exportEndpoint, 'utf8');
    
    // Check for comprehensive export
    const exportFormats = ['json', 'csv', 'xml'];
    const supportedFormats = exportFormats.filter(format => 
      content.toLowerCase().includes(format)
    );

    return {
      compliant: supportedFormats.length >= 1,
      details: { supportedFormats },
      recommendation: supportedFormats.length >= 1 ? 
        'Data portability implemented' : 
        'Implement data export in machine-readable format'
    };
  }

  async auditPrivacyByDesign() {
    console.log('🏗️ Auditing privacy by design principles...');
    
    const privacyFiles = [
      'lib/privacy/privacy-config.ts',
      'lib/security/default-settings.ts',
      'components/privacy/privacy-settings.tsx'
    ];

    let privacyByDesignScore = 0;
    const maxScore = privacyFiles.length;

    for (const file of privacyFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for privacy-friendly defaults
        const privacyDefaults = [
          'privacy: true',
          'analytics: false',
          'marketing: false',
          'minimal data',
          'opt-in'
        ];

        const foundDefaults = privacyDefaults.filter(setting => 
          content.toLowerCase().includes(setting.toLowerCase())
        );

        if (foundDefaults.length > 0) {
          privacyByDesignScore++;
        }
      }
    }

    return {
      compliant: privacyByDesignScore >= maxScore / 2,
      details: { score: privacyByDesignScore, maxScore },
      recommendation: privacyByDesignScore >= maxScore / 2 ? 
        'Privacy by design principles implemented' : 
        'Implement privacy-friendly default settings'
    };
  }

  calculateComplianceScore(requirements) {
    const total = Object.keys(requirements).length;
    const compliant = Object.values(requirements).filter(req => req.compliant).length;
    return Math.round((compliant / total) * 100);
  }

  async generatePrivacyReport() {
    console.log('📊 Generating privacy compliance report...');
    
    // Calculate overall compliance score
    const scores = [
      this.results.gdprCompliance.score,
      this.results.ferpaCompliance.score,
      this.results.dataProtection.score,
      this.results.consentManagement.score,
      this.results.dataRetention.score
    ];

    const overallScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

    this.results.summary = {
      overallScore,
      gdprScore: this.results.gdprCompliance.score,
      ferpaScore: this.results.ferpaCompliance.score,
      dataProtectionScore: this.results.dataProtection.score,
      consentScore: this.results.consentManagement.score,
      retentionScore: this.results.dataRetention.score,
      compliant: overallScore >= 80,
      recommendations: this.generateRecommendations()
    };

    // Save detailed report
    const reportFile = path.join(this.reportPath, `privacy-audit-${Date.now()}.json`);
    fs.writeFileSync(reportFile, JSON.stringify(this.results, null, 2));

    // Generate summary report
    this.generatePrivacySummary();
  }

  generateRecommendations() {
    const recommendations = [];
    
    // Collect all recommendations from audit results
    const auditSections = [
      this.results.gdprCompliance.requirements,
      this.results.ferpaCompliance.requirements,
      this.results.dataProtection.measures,
      this.results.consentManagement.features,
      this.results.dataRetention.policies
    ];

    auditSections.forEach(section => {
      Object.values(section).forEach(item => {
        if (!item.compliant && item.recommendation) {
          recommendations.push(item.recommendation);
        }
      });
    });

    return recommendations;
  }

  generatePrivacySummary() {
    const summary = `
🛡️ PRIVACY COMPLIANCE AUDIT SUMMARY
====================================

📊 Overall Compliance Score: ${this.results.summary.overallScore}/100

📋 Regulation Compliance:
- GDPR: ${this.results.summary.gdprScore}/100
- FERPA: ${this.results.summary.ferpaScore}/100
- Data Protection: ${this.results.summary.dataProtectionScore}/100
- Consent Management: ${this.results.summary.consentScore}/100
- Data Retention: ${this.results.summary.retentionScore}/100

${this.results.summary.compliant ? '✅ COMPLIANT' : '⚠️  COMPLIANCE IMPROVEMENTS NEEDED'}

🔧 Key Recommendations:
${this.results.summary.recommendations.slice(0, 5).map(rec => `- ${rec}`).join('\n')}

📁 Detailed report saved to: ${this.reportPath}/
    `;

    console.log(summary);
    
    // Save summary to file
    const summaryFile = path.join(this.reportPath, 'latest-privacy-summary.txt');
    fs.writeFileSync(summaryFile, summary);
  }
}

// Run privacy audit if called directly
if (require.main === module) {
  const auditor = new PrivacyComplianceAuditor();
  auditor.runPrivacyAudit().catch(console.error);
}

module.exports = PrivacyComplianceAuditor;