import { getSocketIO } from './socket';
import logger from './logger';

export interface RealtimeUpdate {
  type: 'project_updated' | 'task_updated' | 'submission_updated' | 'feedback_updated' | 'notification_created';
  data: any;
  userId?: string;
  projectId?: string;
}

export class RealtimeService {
  static async emitUpdate(update: RealtimeUpdate) {
    try {
      const io = getSocketIO();
      
      if (update.userId) {
        // Send to specific user
        io.to(`user:${update.userId}`).emit(update.type, update.data);
      }
      
      if (update.projectId) {
        // Send to project participants
        io.to(`project:${update.projectId}`).emit(update.type, update.data);
      }
      
      logger.info('Realtime update emitted:', { type: update.type, userId: update.userId, projectId: update.projectId });
    } catch (error) {
      logger.error('Failed to emit realtime update:', error);
    }
  }

  static async notifyProjectUpdate(projectId: string, updateData: any, updatedBy: string) {
    await this.emitUpdate({
      type: 'project_updated',
      data: {
        projectId,
        updateType: 'updated',
        updateData,
        updatedBy,
        timestamp: new Date().toISOString(),
      },
      projectId,
    });
  }

  static async notifyTaskUpdate(taskId: string, projectId: string, updateType: 'created' | 'updated' | 'deleted', updateData: any, updatedBy: string) {
    await this.emitUpdate({
      type: 'task_updated',
      data: {
        taskId,
        projectId,
        updateType,
        updateData,
        updatedBy,
        timestamp: new Date().toISOString(),
      },
      projectId,
    });
  }

  static async notifySubmissionUpdate(submissionId: string, projectId: string, updateType: 'created' | 'updated', updateData: any, updatedBy: string) {
    await this.emitUpdate({
      type: 'submission_updated',
      data: {
        submissionId,
        projectId,
        updateType,
        updateData,
        updatedBy,
        timestamp: new Date().toISOString(),
      },
      projectId,
    });
  }

  static async notifyFeedbackUpdate(submissionId: string, projectId: string, feedback: any, updatedBy: string) {
    await this.emitUpdate({
      type: 'feedback_updated',
      data: {
        submissionId,
        projectId,
        feedback,
        updatedBy,
        timestamp: new Date().toISOString(),
      },
      projectId,
    });
  }

  static async notifyUser(userId: string, notification: any) {
    await this.emitUpdate({
      type: 'notification_created',
      data: notification,
      userId,
    });
  }
}

export default RealtimeService;