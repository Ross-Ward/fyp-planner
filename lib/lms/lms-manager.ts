// LMS Integration Manager

import { prisma } from '../prisma';
import { BaseLMSClient } from './base-lms-client';
import { CanvasClient } from './clients/canvas-client';
import { MoodleClient } from './clients/moodle-client';
import { LTIService } from './lti-service';
import { 
  LMSConfig, 
  LMSType, 
  LMSUser, 
  LMSCourse, 
  LMSAssignment, 
  LMSEnrollment,
  SyncResult,
  LMSIntegrationError
} from './types';

export class LMSManager {
  private clients: Map<string, BaseLMSClient> = new Map();
  private ltiServices: Map<string, LTIService> = new Map();

  /**
   * Initialize LMS client for a specific integration
   */
  async initializeClient(integrationId: string): Promise<BaseLMSClient> {
    try {
      const integration = await prisma.lMSIntegration.findUnique({
        where: { id: integrationId }
      });

      if (!integration || !integration.isActive) {
        throw new Error('LMS integration not found or inactive');
      }

      const config: LMSConfig = {
        id: integration.id,
        name: integration.name,
        type: integration.type as LMSType,
        baseUrl: integration.baseUrl,
        credentials: {
          clientId: integration.clientId || undefined,
          clientSecret: integration.clientSecret || undefined,
          apiKey: integration.apiKey || undefined,
          apiSecret: integration.apiSecret || undefined,
          ltiKey: integration.ltiKey || undefined,
          ltiSecret: integration.ltiSecret || undefined
        },
        settings: integration.settings as Record<string, any> || {}
      };

      const client = this.createClient(config);
      await client.authenticate();
      
      this.clients.set(integrationId, client);
      
      // Initialize LTI service if LTI credentials are available
      if (config.credentials.ltiKey && config.credentials.ltiSecret) {
        const ltiService = new LTIService(
          config.credentials.ltiKey,
          config.credentials.ltiSecret
        );
        this.ltiServices.set(integrationId, ltiService);
      }

      return client;
    } catch (error) {
      throw new LMSIntegrationError(`Failed to initialize LMS client: ${error.message}`);
    }
  }

  /**
   * Create LMS client based on type
   */
  private createClient(config: LMSConfig): BaseLMSClient {
    switch (config.type) {
      case 'canvas':
        return new CanvasClient(config);
      case 'moodle':
        return new MoodleClient(config);
      case 'blackboard':
        // TODO: Implement BlackboardClient
        throw new Error('Blackboard integration not yet implemented');
      case 'brightspace':
        // TODO: Implement BrightspaceClient
        throw new Error('Brightspace integration not yet implemented');
      default:
        throw new Error(`Unsupported LMS type: ${config.type}`);
    }
  }

  /**
   * Get or initialize LMS client
   */
  async getClient(integrationId: string): Promise<BaseLMSClient> {
    if (this.clients.has(integrationId)) {
      return this.clients.get(integrationId)!;
    }
    return await this.initializeClient(integrationId);
  }

  /**
   * Get LTI service for integration
   */
  getLTIService(integrationId: string): LTIService | null {
    return this.ltiServices.get(integrationId) || null;
  }

  /**
   * Sync users from LMS to our database
   */
  async syncUsers(integrationId: string, courseId?: string): Promise<SyncResult> {
    try {
      const client = await this.getClient(integrationId);
      const lmsUsers = await client.getUsers(courseId);
      
      let succeeded = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const lmsUser of lmsUsers) {
        try {
          await this.upsertLMSUser(integrationId, lmsUser);
          succeeded++;
        } catch (error) {
          failed++;
          errors.push(`Failed to sync user ${lmsUser.id}: ${error.message}`);
        }
      }

      // Log sync operation
      await this.logSyncOperation(integrationId, 'syncUsers', {
        recordsProcessed: lmsUsers.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      });

      return {
        operation: 'syncUsers',
        status: failed === 0 ? 'completed' : (succeeded > 0 ? 'partial' : 'failed'),
        recordsProcessed: lmsUsers.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      throw new LMSIntegrationError(`User sync failed: ${error.message}`);
    }
  }

  /**
   * Sync courses from LMS to our database
   */
  async syncCourses(integrationId: string): Promise<SyncResult> {
    try {
      const client = await this.getClient(integrationId);
      const lmsCourses = await client.getCourses();
      
      let succeeded = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const lmsCourse of lmsCourses) {
        try {
          await this.upsertLMSCourse(integrationId, lmsCourse);
          succeeded++;
        } catch (error) {
          failed++;
          errors.push(`Failed to sync course ${lmsCourse.id}: ${error.message}`);
        }
      }

      await this.logSyncOperation(integrationId, 'syncCourses', {
        recordsProcessed: lmsCourses.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      });

      return {
        operation: 'syncCourses',
        status: failed === 0 ? 'completed' : (succeeded > 0 ? 'partial' : 'failed'),
        recordsProcessed: lmsCourses.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      throw new LMSIntegrationError(`Course sync failed: ${error.message}`);
    }
  }

  /**
   * Sync enrollments for a specific course
   */
  async syncEnrollments(integrationId: string, courseId: string): Promise<SyncResult> {
    try {
      const client = await this.getClient(integrationId);
      const enrollments = await client.getEnrollments(courseId);
      
      let succeeded = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const enrollment of enrollments) {
        try {
          await this.upsertLMSEnrollment(integrationId, enrollment);
          succeeded++;
        } catch (error) {
          failed++;
          errors.push(`Failed to sync enrollment ${enrollment.userId}: ${error.message}`);
        }
      }

      await this.logSyncOperation(integrationId, 'syncEnrollments', {
        recordsProcessed: enrollments.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      });

      return {
        operation: 'syncEnrollments',
        status: failed === 0 ? 'completed' : (succeeded > 0 ? 'partial' : 'failed'),
        recordsProcessed: enrollments.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      throw new LMSIntegrationError(`Enrollment sync failed: ${error.message}`);
    }
  }

  /**
   * Send grade back to LMS
   */
  async sendGradePassback(
    integrationId: string,
    assignmentId: string,
    userId: string,
    grade: number,
    maxGrade: number,
    comment?: string
  ): Promise<boolean> {
    try {
      // First try LTI grade passback
      const ltiService = this.getLTIService(integrationId);
      if (ltiService) {
        const gradePassback = await prisma.lMSGradePassback.findFirst({
          where: {
            integrationId,
            assignmentId,
            userId
          }
        });

        if (gradePassback && gradePassback.status === 'pending') {
          // Use LTI grade passback
          const assignment = await prisma.lMSAssignment.findUnique({
            where: { id: assignmentId }
          });

          if (assignment?.metadata?.outcomeServiceUrl && assignment?.metadata?.sourcedId) {
            const normalizedScore = grade / maxGrade; // LTI expects 0-1 scale
            const success = await ltiService.sendGradePassback(
              assignment.metadata.outcomeServiceUrl,
              assignment.metadata.sourcedId,
              normalizedScore,
              comment ? { text: comment } : undefined
            );

            if (success) {
              await prisma.lMSGradePassback.update({
                where: { id: gradePassback.id },
                data: {
                  status: 'sent',
                  lastAttemptAt: new Date()
                }
              });
              return true;
            }
          }
        }
      }

      // Fallback to direct LMS API
      const client = await this.getClient(integrationId);
      const lmsGrade = await client.setGrade(assignmentId, userId, {
        grade,
        maxGrade,
        comment
      });

      // Update our grade passback record
      await prisma.lMSGradePassback.upsert({
        where: {
          assignmentId_userId: {
            assignmentId,
            userId
          }
        },
        create: {
          integrationId,
          assignmentId,
          userId,
          lmsUserId: userId, // Assuming same ID
          grade,
          maxGrade,
          comment,
          status: 'sent',
          lastAttemptAt: new Date()
        },
        update: {
          grade,
          maxGrade,
          comment,
          status: 'sent',
          lastAttemptAt: new Date(),
          attempts: { increment: 1 }
        }
      });

      return true;
    } catch (error) {
      // Update grade passback record with error
      await prisma.lMSGradePassback.upsert({
        where: {
          assignmentId_userId: {
            assignmentId,
            userId
          }
        },
        create: {
          integrationId,
          assignmentId,
          userId,
          lmsUserId: userId,
          grade,
          maxGrade,
          comment,
          status: 'failed',
          attempts: 1,
          lastAttemptAt: new Date(),
          errorMessage: error.message
        },
        update: {
          status: 'failed',
          attempts: { increment: 1 },
          lastAttemptAt: new Date(),
          errorMessage: error.message
        }
      });

      throw new LMSIntegrationError(`Grade passback failed: ${error.message}`);
    }
  }

  /**
   * Test LMS connection
   */
  async testConnection(integrationId: string): Promise<boolean> {
    try {
      const client = await this.getClient(integrationId);
      return await client.healthCheck();
    } catch (error) {
      return false;
    }
  }

  /**
   * Get sync status for integration
   */
  async getSyncStatus(integrationId: string): Promise<any> {
    const logs = await prisma.systemSyncLog.findMany({
      where: { systemId: integrationId },
      orderBy: { startedAt: 'desc' },
      take: 10
    });

    const integration = await prisma.lMSIntegration.findUnique({
      where: { id: integrationId },
      select: { lastSyncAt: true, isActive: true }
    });

    return {
      integration,
      recentLogs: logs,
      isHealthy: await this.testConnection(integrationId)
    };
  }

  // Private helper methods

  private async upsertLMSUser(integrationId: string, lmsUser: LMSUser): Promise<void> {
    await prisma.lMSUser.upsert({
      where: {
        integrationId_lmsId: {
          integrationId,
          lmsId: lmsUser.id
        }
      },
      create: {
        integrationId,
        lmsId: lmsUser.id,
        email: lmsUser.email,
        firstName: lmsUser.firstName,
        lastName: lmsUser.lastName,
        role: lmsUser.role,
        isActive: lmsUser.isActive,
        metadata: lmsUser.metadata,
        lastSyncAt: new Date()
      },
      update: {
        email: lmsUser.email,
        firstName: lmsUser.firstName,
        lastName: lmsUser.lastName,
        role: lmsUser.role,
        isActive: lmsUser.isActive,
        metadata: lmsUser.metadata,
        lastSyncAt: new Date()
      }
    });
  }

  private async upsertLMSCourse(integrationId: string, lmsCourse: LMSCourse): Promise<void> {
    await prisma.lMSCourse.upsert({
      where: {
        integrationId_lmsId: {
          integrationId,
          lmsId: lmsCourse.id
        }
      },
      create: {
        integrationId,
        lmsId: lmsCourse.id,
        name: lmsCourse.name,
        code: lmsCourse.code,
        description: lmsCourse.description,
        startDate: lmsCourse.startDate,
        endDate: lmsCourse.endDate,
        isActive: lmsCourse.isActive,
        metadata: lmsCourse.metadata,
        lastSyncAt: new Date()
      },
      update: {
        name: lmsCourse.name,
        code: lmsCourse.code,
        description: lmsCourse.description,
        startDate: lmsCourse.startDate,
        endDate: lmsCourse.endDate,
        isActive: lmsCourse.isActive,
        metadata: lmsCourse.metadata,
        lastSyncAt: new Date()
      }
    });
  }

  private async upsertLMSEnrollment(integrationId: string, enrollment: LMSEnrollment): Promise<void> {
    // Find the course and user records
    const course = await prisma.lMSCourse.findFirst({
      where: {
        integrationId,
        lmsId: enrollment.courseId
      }
    });

    const user = await prisma.lMSUser.findFirst({
      where: {
        integrationId,
        lmsId: enrollment.userId
      }
    });

    if (!course || !user) {
      throw new Error('Course or user not found for enrollment');
    }

    await prisma.lMSEnrollment.upsert({
      where: {
        courseId_userId: {
          courseId: course.id,
          userId: user.id
        }
      },
      create: {
        courseId: course.id,
        userId: user.id,
        role: enrollment.role,
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt,
        metadata: {}
      },
      update: {
        role: enrollment.role,
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt
      }
    });
  }

  private async logSyncOperation(
    integrationId: string,
    operation: string,
    result: Partial<SyncResult>
  ): Promise<void> {
    await prisma.systemSyncLog.create({
      data: {
        systemId: integrationId,
        operation,
        status: result.status || 'completed',
        recordsProcessed: result.recordsProcessed || 0,
        recordsSucceeded: result.recordsSucceeded || 0,
        recordsFailed: result.recordsFailed || 0,
        startedAt: new Date(),
        completedAt: new Date(),
        errorMessage: result.errors?.join('; '),
        details: result.details
      }
    });

    // Update integration last sync time
    await prisma.lMSIntegration.update({
      where: { id: integrationId },
      data: { lastSyncAt: new Date() }
    });
  }
}