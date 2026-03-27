import prisma from '../prisma';
import logger from '../logger';
import AuditLogger from './audit-logger';

export interface ComplianceFramework {
  id: string;
  name: string;
  description: string;
  requirements: ComplianceRequirement[];
  isActive: boolean;
}

export interface ComplianceRequirement {
  id: string;
  frameworkId: string;
  title: string;
  description: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  controls: ComplianceControl[];
  status: 'compliant' | 'non_compliant' | 'partial' | 'not_assessed';
  lastAssessed?: Date;
  evidence?: string[];
}

export interface ComplianceControl {
  id: string;
  requirementId: string;
  title: string;
  description: string;
  controlType: 'preventive' | 'detective' | 'corrective';
  implementation: 'manual' | 'automated' | 'hybrid';
  status: 'implemented' | 'not_implemented' | 'partial';
  testResults?: ComplianceTestResult[];
}

export interface ComplianceTestResult {
  id: string;
  controlId: string;
  testDate: Date;
  testType: 'automated' | 'manual' | 'review';
  result: 'pass' | 'fail' | 'warning';
  findings: string[];
  evidence: string[];
  tester: string;
}

export interface DataRetentionPolicy {
  id: string;
  name: string;
  description: string;
  dataType: string;
  retentionPeriod: number; // in days
  retentionUnit: 'days' | 'months' | 'years';
  disposalMethod: 'delete' | 'anonymize' | 'archive';
  legalBasis: string;
  isActive: boolean;
  lastReviewed: Date;
}

export interface PrivacyImpactAssessment {
  id: string;
  title: string;
  description: string;
  dataTypes: string[];
  processingPurpose: string;
  legalBasis: string;
  riskLevel: 'low' | 'medium' | 'high';
  mitigationMeasures: string[];
  status: 'draft' | 'under_review' | 'approved' | 'rejected';
  assessor: string;
  reviewDate: Date;
  approvalDate?: Date;
}

export class ComplianceService {
  private static readonly FRAMEWORKS: ComplianceFramework[] = [
    {
      id: 'gdpr',
      name: 'General Data Protection Regulation (GDPR)',
      description: 'EU regulation on data protection and privacy',
      requirements: [],
      isActive: true,
    },
    {
      id: 'ferpa',
      name: 'Family Educational Rights and Privacy Act (FERPA)',
      description: 'US federal law protecting student education records',
      requirements: [],
      isActive: true,
    },
    {
      id: 'hipaa',
      name: 'Health Insurance Portability and Accountability Act (HIPAA)',
      description: 'US law protecting health information',
      requirements: [],
      isActive: false,
    },
    {
      id: 'sox',
      name: 'Sarbanes-Oxley Act (SOX)',
      description: 'US law on corporate financial reporting',
      requirements: [],
      isActive: false,
    },
  ];

  /**
   * Initialize compliance frameworks
   */
  static async initializeFrameworks(): Promise<void> {
    try {
      for (const framework of this.FRAMEWORKS) {
        await prisma.complianceFramework.upsert({
          where: { id: framework.id },
          create: {
            id: framework.id,
            name: framework.name,
            description: framework.description,
            isActive: framework.isActive,
          },
          update: {
            name: framework.name,
            description: framework.description,
            isActive: framework.isActive,
          },
        });

        // Initialize requirements for each framework
        if (framework.id === 'gdpr') {
          await this.initializeGDPRRequirements();
        } else if (framework.id === 'ferpa') {
          await this.initializeFERPARequirements();
        }
      }

      logger.info('Compliance frameworks initialized');
    } catch (error) {
      logger.error('Compliance framework initialization error:', error);
      throw error;
    }
  }

  /**
   * Assess compliance status
   */
  static async assessCompliance(frameworkId: string): Promise<{
    overallStatus: 'compliant' | 'non_compliant' | 'partial';
    score: number;
    requirements: any[];
    recommendations: string[];
  }> {
    try {
      const requirements = await prisma.complianceRequirement.findMany({
        where: { frameworkId },
        include: {
          controls: {
            include: {
              testResults: {
                orderBy: { testDate: 'desc' },
                take: 1,
              },
            },
          },
        },
      });

      let totalScore = 0;
      let maxScore = 0;
      const recommendations: string[] = [];

      for (const requirement of requirements) {
        maxScore += 100;
        
        switch (requirement.status) {
          case 'compliant':
            totalScore += 100;
            break;
          case 'partial':
            totalScore += 50;
            recommendations.push(`Complete implementation of ${requirement.title}`);
            break;
          case 'non_compliant':
            totalScore += 0;
            recommendations.push(`Implement ${requirement.title} immediately`);
            break;
          case 'not_assessed':
            totalScore += 0;
            recommendations.push(`Assess ${requirement.title}`);
            break;
        }
      }

      const score = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
      let overallStatus: 'compliant' | 'non_compliant' | 'partial';

      if (score >= 90) {
        overallStatus = 'compliant';
      } else if (score >= 50) {
        overallStatus = 'partial';
      } else {
        overallStatus = 'non_compliant';
      }

      return {
        overallStatus,
        score,
        requirements,
        recommendations,
      };
    } catch (error) {
      logger.error('Compliance assessment error:', error);
      throw error;
    }
  }

  /**
   * Generate compliance report
   */
  static async generateComplianceReport(
    frameworkId: string,
    startDate: Date,
    endDate: Date
  ): Promise<any> {
    try {
      const assessment = await this.assessCompliance(frameworkId);
      const auditReport = await AuditLogger.generateComplianceReport(
        frameworkId as any,
        startDate,
        endDate
      );

      const framework = await prisma.complianceFramework.findUnique({
        where: { id: frameworkId },
      });

      return {
        framework,
        period: { startDate, endDate },
        assessment,
        auditMetrics: auditReport.metrics,
        violations: auditReport.violations,
        recommendations: [
          ...assessment.recommendations,
          ...auditReport.recommendations,
        ],
        generatedAt: new Date(),
      };
    } catch (error) {
      logger.error('Compliance report generation error:', error);
      throw error;
    }
  }

  /**
   * Implement data retention policies
   */
  static async implementDataRetention(): Promise<{
    policiesApplied: number;
    recordsProcessed: number;
    recordsDeleted: number;
    recordsAnonymized: number;
    errors: string[];
  }> {
    const results = {
      policiesApplied: 0,
      recordsProcessed: 0,
      recordsDeleted: 0,
      recordsAnonymized: 0,
      errors: [] as string[],
    };

    try {
      const policies = await prisma.dataRetentionPolicy.findMany({
        where: { isActive: true },
      });

      for (const policy of policies) {
        try {
          const cutoffDate = this.calculateCutoffDate(policy);
          
          switch (policy.dataType) {
            case 'audit_logs':
              await this.applyRetentionToAuditLogs(policy, cutoffDate, results);
              break;
            case 'user_sessions':
              await this.applyRetentionToSessions(policy, cutoffDate, results);
              break;
            case 'security_events':
              await this.applyRetentionToSecurityEvents(policy, cutoffDate, results);
              break;
            // Add more data types as needed
          }

          results.policiesApplied++;
        } catch (error) {
          results.errors.push(`Policy ${policy.id}: ${error}`);
        }
      }

      logger.info('Data retention policies applied:', results);
      return results;
    } catch (error) {
      logger.error('Data retention implementation error:', error);
      throw error;
    }
  }

  /**
   * Conduct Privacy Impact Assessment
   */
  static async conductPIA(
    title: string,
    description: string,
    dataTypes: string[],
    processingPurpose: string,
    assessorId: string
  ): Promise<PrivacyImpactAssessment> {
    try {
      // Calculate risk level based on data types and processing purpose
      const riskLevel = this.calculatePrivacyRisk(dataTypes, processingPurpose);
      
      // Generate mitigation measures
      const mitigationMeasures = this.generateMitigationMeasures(dataTypes, riskLevel);

      const pia = await prisma.privacyImpactAssessment.create({
        data: {
          title,
          description,
          dataTypes,
          processingPurpose,
          legalBasis: 'legitimate_interest', // Default, should be specified
          riskLevel,
          mitigationMeasures,
          status: 'draft',
          assessor: assessorId,
          reviewDate: new Date(),
        },
      });

      // Log PIA creation
      await AuditLogger.logEvent({
        userId: assessorId,
        action: 'pia_created',
        resource: 'privacy_impact_assessment',
        resourceId: pia.id,
        details: {
          title,
          riskLevel,
          dataTypes,
        },
        outcome: 'success',
        riskLevel: 'medium',
      });

      return pia as any;
    } catch (error) {
      logger.error('PIA creation error:', error);
      throw error;
    }
  }

  /**
   * Handle data subject requests (GDPR Article 15-22)
   */
  static async handleDataSubjectRequest(
    requestType: 'access' | 'rectification' | 'erasure' | 'portability' | 'restriction',
    subjectId: string,
    requesterId: string,
    details?: Record<string, any>
  ): Promise<{
    requestId: string;
    status: 'pending' | 'processing' | 'completed' | 'rejected';
    estimatedCompletion: Date;
    data?: any;
  }> {
    try {
      const requestId = `dsr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const estimatedCompletion = new Date();
      estimatedCompletion.setDate(estimatedCompletion.getDate() + 30); // 30 days as per GDPR

      // Create request record
      await prisma.dataSubjectRequest.create({
        data: {
          id: requestId,
          type: requestType,
          subjectId,
          requesterId,
          status: 'pending',
          details: details || {},
          requestDate: new Date(),
          estimatedCompletion,
        },
      });

      let responseData: any = null;

      // Process request based on type
      switch (requestType) {
        case 'access':
          responseData = await this.processAccessRequest(subjectId);
          break;
        case 'erasure':
          responseData = await this.processErasureRequest(subjectId);
          break;
        case 'portability':
          responseData = await this.processPortabilityRequest(subjectId);
          break;
        // Add other request types
      }

      // Log the request
      await AuditLogger.logEvent({
        userId: requesterId,
        action: `data_subject_${requestType}`,
        resource: 'data_subject_request',
        resourceId: requestId,
        details: {
          subjectId,
          requestType,
        },
        outcome: 'success',
        riskLevel: 'medium',
      });

      return {
        requestId,
        status: 'processing',
        estimatedCompletion,
        data: responseData,
      };
    } catch (error) {
      logger.error('Data subject request error:', error);
      throw error;
    }
  }

  /**
   * Monitor compliance violations
   */
  static async monitorViolations(): Promise<{
    newViolations: any[];
    resolvedViolations: any[];
    pendingViolations: any[];
  }> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Detect new violations
      const suspiciousPatterns = await AuditLogger.detectSuspiciousPatterns();
      const newViolations = [];

      for (const pattern of suspiciousPatterns.patterns) {
        if (pattern.severity === 'high' || pattern.severity === 'critical') {
          newViolations.push({
            id: `violation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: pattern.type,
            severity: pattern.severity,
            description: pattern.description,
            affectedUsers: pattern.affectedUsers,
            detectedAt: now,
            status: 'new',
            events: pattern.events,
          });
        }
      }

      // Get existing violations
      const existingViolations = await prisma.complianceViolation.findMany({
        where: {
          createdAt: { gte: oneDayAgo },
        },
        orderBy: { createdAt: 'desc' },
      });

      const resolvedViolations = existingViolations.filter(v => v.status === 'resolved');
      const pendingViolations = existingViolations.filter(v => v.status === 'pending');

      return {
        newViolations,
        resolvedViolations,
        pendingViolations,
      };
    } catch (error) {
      logger.error('Compliance violation monitoring error:', error);
      throw error;
    }
  }

  /**
   * Initialize GDPR requirements
   */
  private static async initializeGDPRRequirements(): Promise<void> {
    const gdprRequirements = [
      {
        id: 'gdpr_lawful_basis',
        title: 'Lawful Basis for Processing',
        description: 'Ensure all data processing has a lawful basis under Article 6',
        category: 'Legal Basis',
        priority: 'critical' as const,
      },
      {
        id: 'gdpr_consent',
        title: 'Valid Consent',
        description: 'Obtain and manage valid consent where required',
        category: 'Consent',
        priority: 'high' as const,
      },
      {
        id: 'gdpr_data_minimization',
        title: 'Data Minimization',
        description: 'Process only necessary data for specified purposes',
        category: 'Data Processing',
        priority: 'high' as const,
      },
      {
        id: 'gdpr_retention',
        title: 'Data Retention',
        description: 'Implement appropriate data retention policies',
        category: 'Data Management',
        priority: 'high' as const,
      },
      {
        id: 'gdpr_security',
        title: 'Data Security',
        description: 'Implement appropriate technical and organizational measures',
        category: 'Security',
        priority: 'critical' as const,
      },
    ];

    for (const req of gdprRequirements) {
      await prisma.complianceRequirement.upsert({
        where: { id: req.id },
        create: {
          ...req,
          frameworkId: 'gdpr',
          status: 'not_assessed',
        },
        update: {
          title: req.title,
          description: req.description,
          category: req.category,
          priority: req.priority,
        },
      });
    }
  }

  /**
   * Initialize FERPA requirements
   */
  private static async initializeFERPARequirements(): Promise<void> {
    const ferpaRequirements = [
      {
        id: 'ferpa_directory_info',
        title: 'Directory Information',
        description: 'Properly handle directory information disclosure',
        category: 'Information Disclosure',
        priority: 'medium' as const,
      },
      {
        id: 'ferpa_consent',
        title: 'Parental/Student Consent',
        description: 'Obtain proper consent for education record disclosure',
        category: 'Consent',
        priority: 'high' as const,
      },
      {
        id: 'ferpa_access_rights',
        title: 'Access Rights',
        description: 'Provide students/parents access to education records',
        category: 'Access Rights',
        priority: 'high' as const,
      },
      {
        id: 'ferpa_record_keeping',
        title: 'Record Keeping',
        description: 'Maintain records of disclosures',
        category: 'Record Management',
        priority: 'medium' as const,
      },
    ];

    for (const req of ferpaRequirements) {
      await prisma.complianceRequirement.upsert({
        where: { id: req.id },
        create: {
          ...req,
          frameworkId: 'ferpa',
          status: 'not_assessed',
        },
        update: {
          title: req.title,
          description: req.description,
          category: req.category,
          priority: req.priority,
        },
      });
    }
  }

  /**
   * Calculate cutoff date for retention policy
   */
  private static calculateCutoffDate(policy: DataRetentionPolicy): Date {
    const now = new Date();
    const cutoff = new Date(now);

    switch (policy.retentionUnit) {
      case 'days':
        cutoff.setDate(cutoff.getDate() - policy.retentionPeriod);
        break;
      case 'months':
        cutoff.setMonth(cutoff.getMonth() - policy.retentionPeriod);
        break;
      case 'years':
        cutoff.setFullYear(cutoff.getFullYear() - policy.retentionPeriod);
        break;
    }

    return cutoff;
  }

  /**
   * Apply retention policy to audit logs
   */
  private static async applyRetentionToAuditLogs(
    policy: DataRetentionPolicy,
    cutoffDate: Date,
    results: any
  ): Promise<void> {
    const oldLogs = await prisma.auditLog.findMany({
      where: {
        timestamp: { lt: cutoffDate },
      },
    });

    results.recordsProcessed += oldLogs.length;

    if (policy.disposalMethod === 'delete') {
      await prisma.auditLog.deleteMany({
        where: {
          timestamp: { lt: cutoffDate },
        },
      });
      results.recordsDeleted += oldLogs.length;
    }
    // Add anonymization logic if needed
  }

  /**
   * Apply retention policy to user sessions
   */
  private static async applyRetentionToSessions(
    policy: DataRetentionPolicy,
    cutoffDate: Date,
    results: any
  ): Promise<void> {
    const oldSessions = await prisma.userSession.findMany({
      where: {
        createdAt: { lt: cutoffDate },
        isActive: false,
      },
    });

    results.recordsProcessed += oldSessions.length;

    if (policy.disposalMethod === 'delete') {
      await prisma.userSession.deleteMany({
        where: {
          createdAt: { lt: cutoffDate },
          isActive: false,
        },
      });
      results.recordsDeleted += oldSessions.length;
    }
  }

  /**
   * Apply retention policy to security events
   */
  private static async applyRetentionToSecurityEvents(
    policy: DataRetentionPolicy,
    cutoffDate: Date,
    results: any
  ): Promise<void> {
    const oldEvents = await prisma.securityEvent.findMany({
      where: {
        createdAt: { lt: cutoffDate },
      },
    });

    results.recordsProcessed += oldEvents.length;

    if (policy.disposalMethod === 'delete') {
      await prisma.securityEvent.deleteMany({
        where: {
          createdAt: { lt: cutoffDate },
        },
      });
      results.recordsDeleted += oldEvents.length;
    }
  }

  /**
   * Calculate privacy risk level
   */
  private static calculatePrivacyRisk(
    dataTypes: string[],
    processingPurpose: string
  ): 'low' | 'medium' | 'high' {
    let riskScore = 0;

    // High-risk data types
    const highRiskTypes = ['biometric', 'health', 'financial', 'criminal'];
    const mediumRiskTypes = ['personal', 'contact', 'behavioral'];

    for (const dataType of dataTypes) {
      if (highRiskTypes.includes(dataType)) {
        riskScore += 3;
      } else if (mediumRiskTypes.includes(dataType)) {
        riskScore += 2;
      } else {
        riskScore += 1;
      }
    }

    // High-risk processing purposes
    if (processingPurpose.includes('profiling') || processingPurpose.includes('automated')) {
      riskScore += 2;
    }

    if (riskScore >= 6) return 'high';
    if (riskScore >= 3) return 'medium';
    return 'low';
  }

  /**
   * Generate mitigation measures
   */
  private static generateMitigationMeasures(
    dataTypes: string[],
    riskLevel: 'low' | 'medium' | 'high'
  ): string[] {
    const measures: string[] = [];

    measures.push('Implement data minimization principles');
    measures.push('Apply appropriate technical and organizational measures');
    measures.push('Conduct regular security assessments');

    if (riskLevel === 'high') {
      measures.push('Implement data protection by design and by default');
      measures.push('Conduct regular compliance audits');
      measures.push('Implement enhanced access controls');
      measures.push('Consider data protection impact assessment');
    }

    if (dataTypes.includes('biometric') || dataTypes.includes('health')) {
      measures.push('Implement additional safeguards for special category data');
      measures.push('Obtain explicit consent where required');
    }

    return measures;
  }

  /**
   * Process data access request
   */
  private static async processAccessRequest(subjectId: string): Promise<any> {
    // Collect all data related to the subject
    const userData = await prisma.user.findUnique({
      where: { id: subjectId },
      include: {
        student: true,
        lecturer: true,
        sentMessages: true,
        receivedMessages: true,
        uploadedFiles: true,
        notifications: true,
        sessions: true,
        securityEvents: true,
      },
    });

    return {
      personalData: userData,
      processingPurposes: ['Educational services', 'Communication', 'Security'],
      retentionPeriods: ['7 years for academic records', '2 years for communication logs'],
      thirdPartySharing: 'None',
    };
  }

  /**
   * Process data erasure request
   */
  private static async processErasureRequest(subjectId: string): Promise<any> {
    // This would implement the "right to be forgotten"
    // Note: Some data may need to be retained for legal reasons
    
    const deletionPlan = {
      canDelete: [
        'Personal preferences',
        'Non-essential communication logs',
        'Temporary files',
      ],
      cannotDelete: [
        'Academic records (legal requirement)',
        'Financial transactions',
        'Audit logs (security requirement)',
      ],
      anonymize: [
        'Analytics data',
        'Usage statistics',
      ],
    };

    return deletionPlan;
  }

  /**
   * Process data portability request
   */
  private static async processPortabilityRequest(subjectId: string): Promise<any> {
    // Export data in a structured, machine-readable format
    const exportData = await this.processAccessRequest(subjectId);
    
    return {
      format: 'JSON',
      data: exportData,
      exportDate: new Date(),
      instructions: 'This data can be imported into compatible systems',
    };
  }
}

export default ComplianceService;