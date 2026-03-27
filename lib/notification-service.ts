import { prisma } from './prisma';
import { socketHelpers } from './socket';
import logger from './logger';

export interface NotificationData {
  userId: string;
  title: string;
  content: string;
  type: 'TASK_ASSIGNED' | 'TASK_COMPLETED' | 'SUBMISSION_RECEIVED' | 'FEEDBACK_PROVIDED' | 
        'MEETING_SCHEDULED' | 'MEETING_REMINDER' | 'DEADLINE_APPROACHING' | 'SYSTEM_ANNOUNCEMENT';
  data?: any;
  expiresAt?: Date;
}

export interface NotificationPreferences {
  inApp: boolean;
  email: boolean;
  push: boolean;
  sms: boolean;
}

export class NotificationService {
  // Create and send notification
  static async createNotification(notificationData: NotificationData) {
    try {
      // Create notification in database
      const notification = await prisma.notification.create({
        data: {
          userId: notificationData.userId,
          title: notificationData.title,
          content: notificationData.content,
          type: notificationData.type,
          data: notificationData.data || null,
          expiresAt: notificationData.expiresAt || null
        }
      });

      // Get user preferences
      const user = await prisma.user.findUnique({
        where: { id: notificationData.userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          preferences: true
        }
      });

      if (!user) {
        logger.error('User not found for notification:', notificationData.userId);
        return null;
      }

      const preferences = this.getUserNotificationPreferences(user.preferences as any);

      // Send in-app notification
      if (preferences.inApp) {
        await this.sendInAppNotification(notification);
      }

      // Send email notification
      if (preferences.email) {
        await this.sendEmailNotification(user, notification);
      }

      // Send push notification
      if (preferences.push) {
        await this.sendPushNotification(user, notification);
      }

      // Send SMS notification (if enabled and urgent)
      if (preferences.sms && this.isUrgentNotification(notificationData.type)) {
        await this.sendSMSNotification(user, notification);
      }

      logger.info(`Notification created and sent to user ${notificationData.userId}`);
      return notification;

    } catch (error) {
      logger.error('Error creating notification:', error);
      throw error;
    }
  }

  // Send bulk notifications
  static async createBulkNotifications(notifications: NotificationData[]) {
    try {
      const results = await Promise.allSettled(
        notifications.map(notification => this.createNotification(notification))
      );

      const successful = results.filter(result => result.status === 'fulfilled').length;
      const failed = results.filter(result => result.status === 'rejected').length;

      logger.info(`Bulk notifications: ${successful} successful, ${failed} failed`);
      return { successful, failed };

    } catch (error) {
      logger.error('Error creating bulk notifications:', error);
      throw error;
    }
  }

  // Send in-app notification via socket
  private static async sendInAppNotification(notification: any) {
    try {
      await socketHelpers.sendNotification(notification.userId, {
        id: notification.id,
        title: notification.title,
        content: notification.content,
        type: notification.type,
        data: notification.data,
        createdAt: notification.createdAt
      });
    } catch (error) {
      logger.error('Error sending in-app notification:', error);
    }
  }

  // Send email notification
  private static async sendEmailNotification(user: any, notification: any) {
    try {
      // In a real app, you'd use a service like Resend, SendGrid, or AWS SES
      // For now, we'll just log the email that would be sent
      
      const emailData = {
        to: user.email,
        subject: notification.title,
        html: this.generateEmailTemplate(user, notification)
      };

      // TODO: Implement actual email sending
      logger.info('Email notification would be sent:', emailData);

      // You could integrate with email services here:
      // await emailService.send(emailData);

    } catch (error) {
      logger.error('Error sending email notification:', error);
    }
  }

  // Send push notification
  private static async sendPushNotification(user: any, notification: any) {
    try {
      // In a real app, you'd use a service like Firebase Cloud Messaging or OneSignal
      // For now, we'll just log the push notification that would be sent
      
      const pushData = {
        userId: user.id,
        title: notification.title,
        body: notification.content,
        data: notification.data,
        icon: '/icons/notification-icon.png',
        badge: '/icons/badge-icon.png'
      };

      // TODO: Implement actual push notification sending
      logger.info('Push notification would be sent:', pushData);

      // You could integrate with push services here:
      // await pushService.send(pushData);

    } catch (error) {
      logger.error('Error sending push notification:', error);
    }
  }

  // Send SMS notification
  private static async sendSMSNotification(user: any, notification: any) {
    try {
      // In a real app, you'd use a service like Twilio or AWS SNS
      // For now, we'll just log the SMS that would be sent
      
      const smsData = {
        to: user.phone, // Assuming phone number is stored
        message: `${notification.title}: ${notification.content}`
      };

      // TODO: Implement actual SMS sending
      logger.info('SMS notification would be sent:', smsData);

      // You could integrate with SMS services here:
      // await smsService.send(smsData);

    } catch (error) {
      logger.error('Error sending SMS notification:', error);
    }
  }

  // Get user notification preferences
  private static getUserNotificationPreferences(userPreferences: any): NotificationPreferences {
    const defaultPreferences: NotificationPreferences = {
      inApp: true,
      email: true,
      push: true,
      sms: false
    };

    if (!userPreferences?.notifications) {
      return defaultPreferences;
    }

    return {
      inApp: userPreferences.notifications.inApp ?? defaultPreferences.inApp,
      email: userPreferences.notifications.email ?? defaultPreferences.email,
      push: userPreferences.notifications.push ?? defaultPreferences.push,
      sms: userPreferences.notifications.sms ?? defaultPreferences.sms
    };
  }

  // Check if notification type is urgent
  private static isUrgentNotification(type: string): boolean {
    const urgentTypes = [
      'DEADLINE_APPROACHING',
      'MEETING_REMINDER',
      'SYSTEM_ANNOUNCEMENT'
    ];
    return urgentTypes.includes(type);
  }

  // Generate email template
  private static generateEmailTemplate(user: any, notification: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${notification.title}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #007bff; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
          .button { display: inline-block; padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>FYP Planner</h1>
          </div>
          <div class="content">
            <h2>Hello ${user.firstName},</h2>
            <h3>${notification.title}</h3>
            <p>${notification.content}</p>
            ${notification.data?.actionUrl ? `
              <p>
                <a href="${notification.data.actionUrl}" class="button">View Details</a>
              </p>
            ` : ''}
          </div>
          <div class="footer">
            <p>This is an automated message from FYP Planner. Please do not reply to this email.</p>
            <p>To manage your notification preferences, visit your account settings.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Mark notification as read
  static async markAsRead(notificationId: string, userId: string) {
    try {
      const notification = await prisma.notification.updateMany({
        where: {
          id: notificationId,
          userId: userId
        },
        data: {
          read: true,
          readAt: new Date()
        }
      });

      return notification.count > 0;
    } catch (error) {
      logger.error('Error marking notification as read:', error);
      return false;
    }
  }

  // Mark all notifications as read for user
  static async markAllAsRead(userId: string) {
    try {
      const result = await prisma.notification.updateMany({
        where: {
          userId: userId,
          read: false
        },
        data: {
          read: true,
          readAt: new Date()
        }
      });

      return result.count;
    } catch (error) {
      logger.error('Error marking all notifications as read:', error);
      return 0;
    }
  }

  // Delete notification
  static async deleteNotification(notificationId: string, userId: string) {
    try {
      const result = await prisma.notification.deleteMany({
        where: {
          id: notificationId,
          userId: userId
        }
      });

      return result.count > 0;
    } catch (error) {
      logger.error('Error deleting notification:', error);
      return false;
    }
  }

  // Clean up expired notifications
  static async cleanupExpiredNotifications() {
    try {
      const result = await prisma.notification.deleteMany({
        where: {
          expiresAt: {
            lt: new Date()
          }
        }
      });

      logger.info(`Cleaned up ${result.count} expired notifications`);
      return result.count;
    } catch (error) {
      logger.error('Error cleaning up expired notifications:', error);
      return 0;
    }
  }

  // Get notification statistics
  static async getNotificationStats(userId: string) {
    try {
      const [total, unread, byType] = await Promise.all([
        prisma.notification.count({
          where: { userId }
        }),
        prisma.notification.count({
          where: { userId, read: false }
        }),
        prisma.notification.groupBy({
          by: ['type'],
          where: { userId },
          _count: { type: true }
        })
      ]);

      return {
        total,
        unread,
        byType: byType.reduce((acc, item) => {
          acc[item.type] = item._count.type;
          return acc;
        }, {} as Record<string, number>)
      };
    } catch (error) {
      logger.error('Error getting notification stats:', error);
      return { total: 0, unread: 0, byType: {} };
    }
  }
}

// Convenience functions for common notification types
export const NotificationHelpers = {
  // Task notifications
  async taskAssigned(userId: string, taskTitle: string, assignedBy: string, taskId: string) {
    return NotificationService.createNotification({
      userId,
      title: 'New Task Assigned',
      content: `You have been assigned a new task: "${taskTitle}" by ${assignedBy}`,
      type: 'TASK_ASSIGNED',
      data: { taskId, assignedBy }
    });
  },

  async taskCompleted(userId: string, taskTitle: string, completedBy: string, taskId: string) {
    return NotificationService.createNotification({
      userId,
      title: 'Task Completed',
      content: `Task "${taskTitle}" has been completed by ${completedBy}`,
      type: 'TASK_COMPLETED',
      data: { taskId, completedBy }
    });
  },

  // Submission notifications
  async submissionReceived(userId: string, studentName: string, submissionTitle: string, submissionId: string) {
    return NotificationService.createNotification({
      userId,
      title: 'New Submission Received',
      content: `${studentName} has submitted "${submissionTitle}" for review`,
      type: 'SUBMISSION_RECEIVED',
      data: { submissionId, studentName }
    });
  },

  async feedbackProvided(userId: string, lecturerName: string, submissionTitle: string, submissionId: string) {
    return NotificationService.createNotification({
      userId,
      title: 'Feedback Received',
      content: `${lecturerName} has provided feedback on your submission "${submissionTitle}"`,
      type: 'FEEDBACK_PROVIDED',
      data: { submissionId, lecturerName }
    });
  },

  // Meeting notifications
  async meetingScheduled(userId: string, organizerName: string, meetingTitle: string, meetingTime: Date, meetingId: string) {
    return NotificationService.createNotification({
      userId,
      title: 'Meeting Scheduled',
      content: `${organizerName} has scheduled a meeting "${meetingTitle}" for ${meetingTime.toLocaleString()}`,
      type: 'MEETING_SCHEDULED',
      data: { meetingId, organizerName, meetingTime: meetingTime.toISOString() }
    });
  },

  async meetingReminder(userId: string, meetingTitle: string, meetingTime: Date, meetingId: string) {
    return NotificationService.createNotification({
      userId,
      title: 'Meeting Reminder',
      content: `Your meeting "${meetingTitle}" is starting in 15 minutes`,
      type: 'MEETING_REMINDER',
      data: { meetingId, meetingTime: meetingTime.toISOString() },
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // Expire after 24 hours
    });
  },

  // Deadline notifications
  async deadlineApproaching(userId: string, itemTitle: string, deadline: Date, itemId: string, itemType: string) {
    const daysUntil = Math.ceil((deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return NotificationService.createNotification({
      userId,
      title: 'Deadline Approaching',
      content: `"${itemTitle}" is due in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}`,
      type: 'DEADLINE_APPROACHING',
      data: { itemId, itemType, deadline: deadline.toISOString(), daysUntil }
    });
  },

  // System notifications
  async systemAnnouncement(userId: string, title: string, content: string, data?: any) {
    return NotificationService.createNotification({
      userId,
      title,
      content,
      type: 'SYSTEM_ANNOUNCEMENT',
      data
    });
  }
};