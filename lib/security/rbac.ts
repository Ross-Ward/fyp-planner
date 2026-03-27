import { UserRole } from '../generated/prisma';
import prisma from '../prisma';
import logger from '../logger';

export interface Permission {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  isSystemRole: boolean;
}

export interface AccessContext {
  userId: string;
  userRole: UserRole;
  resource: string;
  action: string;
  resourceId?: string;
  additionalContext?: Record<string, any>;
}

export interface AccessResult {
  granted: boolean;
  reason?: string;
  requiredPermissions?: string[];
}

export class RBACService {
  private static readonly SYSTEM_PERMISSIONS = {
    // User management
    'users.read': { resource: 'users', action: 'read', description: 'View user information' },
    'users.write': { resource: 'users', action: 'write', description: 'Create and update users' },
    'users.delete': { resource: 'users', action: 'delete', description: 'Delete users' },
    'users.manage_roles': { resource: 'users', action: 'manage_roles', description: 'Assign roles to users' },

    // Project management
    'projects.read': { resource: 'projects', action: 'read', description: 'View projects' },
    'projects.write': { resource: 'projects', action: 'write', description: 'Create and update projects' },
    'projects.delete': { resource: 'projects', action: 'delete', description: 'Delete projects' },
    'projects.supervise': { resource: 'projects', action: 'supervise', description: 'Supervise student projects' },

    // Task management
    'tasks.read': { resource: 'tasks', action: 'read', description: 'View tasks' },
    'tasks.write': { resource: 'tasks', action: 'write', description: 'Create and update tasks' },
    'tasks.delete': { resource: 'tasks', action: 'delete', description: 'Delete tasks' },
    'tasks.assign': { resource: 'tasks', action: 'assign', description: 'Assign tasks to users' },

    // Submission management
    'submissions.read': { resource: 'submissions', action: 'read', description: 'View submissions' },
    'submissions.write': { resource: 'submissions', action: 'write', description: 'Create and update submissions' },
    'submissions.delete': { resource: 'submissions', action: 'delete', description: 'Delete submissions' },
    'submissions.grade': { resource: 'submissions', action: 'grade', description: 'Grade submissions' },

    // File management
    'files.read': { resource: 'files', action: 'read', description: 'View files' },
    'files.write': { resource: 'files', action: 'write', description: 'Upload and update files' },
    'files.delete': { resource: 'files', action: 'delete', description: 'Delete files' },
    'files.share': { resource: 'files', action: 'share', description: 'Share files with others' },

    // Communication
    'messages.read': { resource: 'messages', action: 'read', description: 'View messages' },
    'messages.write': { resource: 'messages', action: 'write', description: 'Send messages' },
    'messages.delete': { resource: 'messages', action: 'delete', description: 'Delete messages' },

    // Meetings
    'meetings.read': { resource: 'meetings', action: 'read', description: 'View meetings' },
    'meetings.write': { resource: 'meetings', action: 'write', description: 'Schedule and update meetings' },
    'meetings.delete': { resource: 'meetings', action: 'delete', description: 'Cancel meetings' },
    'meetings.join': { resource: 'meetings', action: 'join', description: 'Join meetings' },

    // Analytics and reporting
    'analytics.read': { resource: 'analytics', action: 'read', description: 'View analytics' },
    'analytics.export': { resource: 'analytics', action: 'export', description: 'Export analytics data' },
    'reports.generate': { resource: 'reports', action: 'generate', description: 'Generate reports' },

    // System administration
    'system.read': { resource: 'system', action: 'read', description: 'View system information' },
    'system.write': { resource: 'system', action: 'write', description: 'Modify system settings' },
    'system.backup': { resource: 'system', action: 'backup', description: 'Create system backups' },
    'system.restore': { resource: 'system', action: 'restore', description: 'Restore system from backup' },

    // Security
    'security.read': { resource: 'security', action: 'read', description: 'View security logs' },
    'security.write': { resource: 'security', action: 'write', description: 'Modify security settings' },
    'security.audit': { resource: 'security', action: 'audit', description: 'Perform security audits' },
  };

  private static readonly DEFAULT_ROLE_PERMISSIONS = {
    [UserRole.STUDENT]: [
      'projects.read', 'projects.write', // Own projects only
      'tasks.read', 'tasks.write', // Own tasks only
      'submissions.read', 'submissions.write', // Own submissions only
      'files.read', 'files.write', 'files.delete', 'files.share', // Own files only
      'messages.read', 'messages.write',
      'meetings.read', 'meetings.join',
    ],
    [UserRole.LECTURER]: [
      'projects.read', 'projects.write', 'projects.supervise', // Supervised projects
      'tasks.read', 'tasks.write', 'tasks.assign', // Tasks in supervised projects
      'submissions.read', 'submissions.grade', // Submissions in supervised projects
      'files.read', 'files.write', 'files.delete', 'files.share',
      'messages.read', 'messages.write',
      'meetings.read', 'meetings.write', 'meetings.delete', 'meetings.join',
      'analytics.read', 'reports.generate', // For supervised students
      'users.read', // Limited to supervised students
    ],
    [UserRole.ADMIN]: [
      // All permissions
      ...Object.keys(RBACService.SYSTEM_PERMISSIONS),
    ],
  };

  /**
   * Check if user has permission to perform action
   */
  static async checkPermission(context: AccessContext): Promise<AccessResult> {
    try {
      const { userId, userRole, resource, action, resourceId, additionalContext } = context;

      // Get user's permissions
      const userPermissions = await this.getUserPermissions(userId, userRole);
      const permissionKey = `${resource}.${action}`;

      // Check if user has the required permission
      if (!userPermissions.includes(permissionKey)) {
        return {
          granted: false,
          reason: `Missing permission: ${permissionKey}`,
          requiredPermissions: [permissionKey],
        };
      }

      // Apply resource-specific access control
      const resourceAccess = await this.checkResourceAccess(
        userId,
        userRole,
        resource,
        action,
        resourceId,
        additionalContext
      );

      if (!resourceAccess.granted) {
        return resourceAccess;
      }

      // Log access grant
      await this.logAccessEvent(userId, resource, action, true, resourceId);

      return { granted: true };
    } catch (error) {
      logger.error('Permission check error:', error);
      return {
        granted: false,
        reason: 'Permission check failed',
      };
    }
  }

  /**
   * Check multiple permissions at once
   */
  static async checkMultiplePermissions(
    userId: string,
    userRole: UserRole,
    permissions: Array<{ resource: string; action: string; resourceId?: string }>
  ): Promise<Record<string, AccessResult>> {
    const results: Record<string, AccessResult> = {};

    for (const permission of permissions) {
      const key = `${permission.resource}.${permission.action}`;
      results[key] = await this.checkPermission({
        userId,
        userRole,
        resource: permission.resource,
        action: permission.action,
        resourceId: permission.resourceId,
      });
    }

    return results;
  }

  /**
   * Get all permissions for a user
   */
  static async getUserPermissions(userId: string, userRole: UserRole): Promise<string[]> {
    try {
      // Get default role permissions
      const defaultPermissions = this.DEFAULT_ROLE_PERMISSIONS[userRole] || [];

      // Get custom permissions from database
      const customPermissions = await prisma.userPermission.findMany({
        where: { userId },
        include: { permission: true },
      });

      const customPermissionKeys = customPermissions.map(
        up => `${up.permission.resource}.${up.permission.action}`
      );

      // Combine and deduplicate
      const allPermissions = [...new Set([...defaultPermissions, ...customPermissionKeys])];

      return allPermissions;
    } catch (error) {
      logger.error('Get user permissions error:', error);
      return this.DEFAULT_ROLE_PERMISSIONS[userRole] || [];
    }
  }

  /**
   * Grant custom permission to user
   */
  static async grantPermission(
    userId: string,
    resource: string,
    action: string,
    grantedBy: string,
    expiresAt?: Date
  ): Promise<void> {
    try {
      // Check if permission exists
      let permission = await prisma.permission.findUnique({
        where: { resource_action: { resource, action } },
      });

      if (!permission) {
        // Create permission if it doesn't exist
        const permissionKey = `${resource}.${action}`;
        const systemPermission = this.SYSTEM_PERMISSIONS[permissionKey as keyof typeof this.SYSTEM_PERMISSIONS];
        
        permission = await prisma.permission.create({
          data: {
            name: permissionKey,
            description: systemPermission?.description || `${action} on ${resource}`,
            resource,
            action,
          },
        });
      }

      // Grant permission to user
      await prisma.userPermission.upsert({
        where: {
          userId_permissionId: {
            userId,
            permissionId: permission.id,
          },
        },
        create: {
          userId,
          permissionId: permission.id,
          grantedBy,
          expiresAt,
        },
        update: {
          grantedBy,
          expiresAt,
          updatedAt: new Date(),
        },
      });

      // Log security event
      await this.logSecurityEvent(userId, 'PERMISSION_GRANTED', {
        permission: `${resource}.${action}`,
        grantedBy,
        expiresAt: expiresAt?.toISOString(),
        timestamp: new Date().toISOString(),
      });

      logger.info(`Permission granted: ${resource}.${action} to user ${userId} by ${grantedBy}`);
    } catch (error) {
      logger.error('Grant permission error:', error);
      throw new Error('Failed to grant permission');
    }
  }

  /**
   * Revoke permission from user
   */
  static async revokePermission(
    userId: string,
    resource: string,
    action: string,
    revokedBy: string
  ): Promise<void> {
    try {
      const permission = await prisma.permission.findUnique({
        where: { resource_action: { resource, action } },
      });

      if (!permission) {
        return; // Permission doesn't exist
      }

      await prisma.userPermission.delete({
        where: {
          userId_permissionId: {
            userId,
            permissionId: permission.id,
          },
        },
      });

      // Log security event
      await this.logSecurityEvent(userId, 'PERMISSION_REVOKED', {
        permission: `${resource}.${action}`,
        revokedBy,
        timestamp: new Date().toISOString(),
      });

      logger.info(`Permission revoked: ${resource}.${action} from user ${userId} by ${revokedBy}`);
    } catch (error) {
      logger.error('Revoke permission error:', error);
      throw new Error('Failed to revoke permission');
    }
  }

  /**
   * Check resource-specific access control
   */
  private static async checkResourceAccess(
    userId: string,
    userRole: UserRole,
    resource: string,
    action: string,
    resourceId?: string,
    additionalContext?: Record<string, any>
  ): Promise<AccessResult> {
    try {
      switch (resource) {
        case 'projects':
          return await this.checkProjectAccess(userId, userRole, action, resourceId);
        
        case 'tasks':
          return await this.checkTaskAccess(userId, userRole, action, resourceId);
        
        case 'submissions':
          return await this.checkSubmissionAccess(userId, userRole, action, resourceId);
        
        case 'files':
          return await this.checkFileAccess(userId, userRole, action, resourceId);
        
        case 'messages':
          return await this.checkMessageAccess(userId, userRole, action, resourceId);
        
        case 'meetings':
          return await this.checkMeetingAccess(userId, userRole, action, resourceId);
        
        default:
          // For system resources, admin role is required
          if (['system', 'security', 'analytics'].includes(resource)) {
            return {
              granted: userRole === UserRole.ADMIN,
              reason: userRole !== UserRole.ADMIN ? 'Admin role required' : undefined,
            };
          }
          
          return { granted: true };
      }
    } catch (error) {
      logger.error('Resource access check error:', error);
      return { granted: false, reason: 'Access check failed' };
    }
  }

  /**
   * Check project access
   */
  private static async checkProjectAccess(
    userId: string,
    userRole: UserRole,
    action: string,
    projectId?: string
  ): Promise<AccessResult> {
    if (!projectId) {
      return { granted: true }; // Allow listing projects
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        student: { include: { user: true } },
        lecturer: { include: { user: true } },
      },
    });

    if (!project) {
      return { granted: false, reason: 'Project not found' };
    }

    // Admin can access all projects
    if (userRole === UserRole.ADMIN) {
      return { granted: true };
    }

    // Students can only access their own projects
    if (userRole === UserRole.STUDENT) {
      return {
        granted: project.student.userId === userId,
        reason: project.student.userId !== userId ? 'Can only access own projects' : undefined,
      };
    }

    // Lecturers can access projects they supervise
    if (userRole === UserRole.LECTURER) {
      return {
        granted: project.lecturer.userId === userId,
        reason: project.lecturer.userId !== userId ? 'Can only access supervised projects' : undefined,
      };
    }

    return { granted: false, reason: 'Insufficient permissions' };
  }

  /**
   * Check task access
   */
  private static async checkTaskAccess(
    userId: string,
    userRole: UserRole,
    action: string,
    taskId?: string
  ): Promise<AccessResult> {
    if (!taskId) {
      return { granted: true }; // Allow listing tasks
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          include: {
            student: { include: { user: true } },
            lecturer: { include: { user: true } },
          },
        },
      },
    });

    if (!task) {
      return { granted: false, reason: 'Task not found' };
    }

    // Use project access logic
    return await this.checkProjectAccess(userId, userRole, action, task.projectId);
  }

  /**
   * Check submission access
   */
  private static async checkSubmissionAccess(
    userId: string,
    userRole: UserRole,
    action: string,
    submissionId?: string
  ): Promise<AccessResult> {
    if (!submissionId) {
      return { granted: true }; // Allow listing submissions
    }

    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        project: {
          include: {
            student: { include: { user: true } },
            lecturer: { include: { user: true } },
          },
        },
        student: { include: { user: true } },
      },
    });

    if (!submission) {
      return { granted: false, reason: 'Submission not found' };
    }

    // Admin can access all submissions
    if (userRole === UserRole.ADMIN) {
      return { granted: true };
    }

    // Students can access their own submissions
    if (userRole === UserRole.STUDENT) {
      return {
        granted: submission.student.userId === userId,
        reason: submission.student.userId !== userId ? 'Can only access own submissions' : undefined,
      };
    }

    // Lecturers can access submissions from supervised projects
    if (userRole === UserRole.LECTURER) {
      return {
        granted: submission.project.lecturer.userId === userId,
        reason: submission.project.lecturer.userId !== userId ? 'Can only access submissions from supervised projects' : undefined,
      };
    }

    return { granted: false, reason: 'Insufficient permissions' };
  }

  /**
   * Check file access
   */
  private static async checkFileAccess(
    userId: string,
    userRole: UserRole,
    action: string,
    fileId?: string
  ): Promise<AccessResult> {
    if (!fileId) {
      return { granted: true }; // Allow listing files
    }

    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: {
        uploader: true,
        project: {
          include: {
            student: { include: { user: true } },
            lecturer: { include: { user: true } },
          },
        },
      },
    });

    if (!file) {
      return { granted: false, reason: 'File not found' };
    }

    // Admin can access all files
    if (userRole === UserRole.ADMIN) {
      return { granted: true };
    }

    // Check if user is the uploader
    if (file.uploaderId === userId) {
      return { granted: true };
    }

    // Check if file is public
    if (file.isPublic && action === 'read') {
      return { granted: true };
    }

    // Check project access if file belongs to a project
    if (file.projectId) {
      return await this.checkProjectAccess(userId, userRole, action, file.projectId);
    }

    return { granted: false, reason: 'Insufficient permissions' };
  }

  /**
   * Check message access
   */
  private static async checkMessageAccess(
    userId: string,
    userRole: UserRole,
    action: string,
    messageId?: string
  ): Promise<AccessResult> {
    if (!messageId) {
      return { granted: true }; // Allow listing messages
    }

    const message = await prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      return { granted: false, reason: 'Message not found' };
    }

    // Admin can access all messages
    if (userRole === UserRole.ADMIN) {
      return { granted: true };
    }

    // Users can access messages they sent or received
    return {
      granted: message.senderId === userId || message.receiverId === userId,
      reason: (message.senderId !== userId && message.receiverId !== userId) 
        ? 'Can only access own messages' : undefined,
    };
  }

  /**
   * Check meeting access
   */
  private static async checkMeetingAccess(
    userId: string,
    userRole: UserRole,
    action: string,
    meetingId?: string
  ): Promise<AccessResult> {
    if (!meetingId) {
      return { granted: true }; // Allow listing meetings
    }

    const meeting = await prisma.meeting.findUnique({
      where: { id: meetingId },
      include: {
        participants: true,
      },
    });

    if (!meeting) {
      return { granted: false, reason: 'Meeting not found' };
    }

    // Admin can access all meetings
    if (userRole === UserRole.ADMIN) {
      return { granted: true };
    }

    // Check if user is organizer
    if (meeting.organizerId === userId) {
      return { granted: true };
    }

    // Check if user is a participant
    const isParticipant = meeting.participants.some(p => p.userId === userId);
    return {
      granted: isParticipant,
      reason: !isParticipant ? 'Must be meeting organizer or participant' : undefined,
    };
  }

  /**
   * Log access events
   */
  private static async logAccessEvent(
    userId: string,
    resource: string,
    action: string,
    granted: boolean,
    resourceId?: string
  ): Promise<void> {
    try {
      await prisma.accessLog.create({
        data: {
          userId,
          resource,
          action,
          resourceId,
          granted,
          timestamp: new Date(),
        },
      });
    } catch (error) {
      logger.error('Access event logging error:', error);
    }
  }

  /**
   * Log security events
   */
  private static async logSecurityEvent(
    userId: string,
    event: string,
    data: Record<string, any>
  ): Promise<void> {
    try {
      await prisma.securityEvent.create({
        data: {
          userId,
          event,
          data,
          createdAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Security event logging error:', error);
    }
  }
}

export default RBACService;