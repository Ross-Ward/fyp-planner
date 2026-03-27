// Email Service Integration

import nodemailer from 'nodemailer';
import { EmailConfig, EmailMessage, EmailAttachment, IntegrationError } from '../calendar/types';

export class EmailService {
  private config: EmailConfig;
  private transporter: any;

  constructor(config: EmailConfig) {
    this.config = config;
    this.initializeTransporter();
  }

  /**
   * Initialize email transporter based on provider
   */
  private initializeTransporter(): void {
    switch (this.config.provider) {
      case 'smtp':
        this.transporter = nodemailer.createTransporter({
          host: this.config.credentials.host,
          port: this.config.credentials.port || 587,
          secure: this.config.credentials.secure || false,
          auth: {
            user: this.config.credentials.username,
            pass: this.config.credentials.password
          }
        });
        break;

      case 'sendgrid':
        this.transporter = nodemailer.createTransporter({
          service: 'SendGrid',
          auth: {
            user: 'apikey',
            pass: this.config.credentials.apiKey
          }
        });
        break;

      case 'ses':
        this.transporter = nodemailer.createTransporter({
          SES: {
            aws: {
              accessKeyId: this.config.credentials.accessKeyId,
              secretAccessKey: this.config.credentials.secretAccessKey,
              region: this.config.credentials.region || 'us-east-1'
            }
          }
        });
        break;

      default:
        throw new IntegrationError(`Unsupported email provider: ${this.config.provider}`) as IntegrationError;
    }
  }

  /**
   * Send email
   */
  async sendEmail(message: EmailMessage): Promise<void> {
    try {
      const mailOptions = {
        from: message.from,
        to: message.to.join(', '),
        cc: message.cc?.join(', '),
        bcc: message.bcc?.join(', '),
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html,
        attachments: message.attachments?.map(this.mapAttachment),
        headers: message.headers
      };

      await this.transporter.sendMail(mailOptions);
    } catch (error) {
      throw new IntegrationError(`Failed to send email: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Send bulk emails
   */
  async sendBulkEmails(messages: EmailMessage[]): Promise<void> {
    try {
      const promises = messages.map(message => this.sendEmail(message));
      await Promise.all(promises);
    } catch (error) {
      throw new IntegrationError(`Failed to send bulk emails: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Send template email (for providers that support it)
   */
  async sendTemplateEmail(
    templateId: string,
    to: string[],
    templateData: Record<string, any>,
    from?: string
  ): Promise<void> {
    try {
      if (this.config.provider === 'sendgrid') {
        await this.sendSendGridTemplate(templateId, to, templateData, from);
      } else {
        throw new Error('Template emails not supported for this provider');
      }
    } catch (error) {
      throw new IntegrationError(`Failed to send template email: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Send SendGrid template email
   */
  private async sendSendGridTemplate(
    templateId: string,
    to: string[],
    templateData: Record<string, any>,
    from?: string
  ): Promise<void> {
    const sgMail = require('@sendgrid/mail');
    sgMail.setApiKey(this.config.credentials.apiKey);

    const msg = {
      to,
      from: from || this.config.settings?.defaultFrom,
      templateId,
      dynamicTemplateData: templateData
    };

    await sgMail.send(msg);
  }

  /**
   * Verify email configuration
   */
  async verifyConfiguration(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Test connection
   */
  async testConnection(): Promise<boolean> {
    return await this.verifyConfiguration();
  }

  /**
   * Map attachment to nodemailer format
   */
  private mapAttachment(attachment: EmailAttachment): any {
    return {
      filename: attachment.filename,
      content: attachment.content,
      contentType: attachment.contentType,
      encoding: attachment.encoding
    };
  }

  /**
   * Create meeting invitation email
   */
  createMeetingInvitation(
    meetingTitle: string,
    startTime: Date,
    endTime: Date,
    location: string,
    description?: string,
    joinUrl?: string
  ): { subject: string; html: string; text: string } {
    const subject = `Meeting Invitation: ${meetingTitle}`;
    
    const formatDate = (date: Date) => {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
      });
    };

    const text = `
You're invited to a meeting!

Meeting: ${meetingTitle}
Date & Time: ${formatDate(startTime)} - ${formatDate(endTime)}
Location: ${location}
${joinUrl ? `Join URL: ${joinUrl}` : ''}

${description ? `Description:\n${description}` : ''}

Please confirm your attendance.
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Meeting Invitation</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .meeting-details { background: #fff; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; }
        .detail-row { margin-bottom: 15px; }
        .label { font-weight: bold; color: #495057; }
        .value { margin-top: 5px; }
        .join-button { 
            display: inline-block; 
            background: #007bff; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 4px; 
            margin: 20px 0; 
        }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; color: #6c757d; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 style="margin: 0; color: #495057;">Meeting Invitation</h1>
        </div>
        
        <div class="meeting-details">
            <div class="detail-row">
                <div class="label">Meeting:</div>
                <div class="value">${meetingTitle}</div>
            </div>
            
            <div class="detail-row">
                <div class="label">Date & Time:</div>
                <div class="value">${formatDate(startTime)} - ${formatDate(endTime)}</div>
            </div>
            
            <div class="detail-row">
                <div class="label">Location:</div>
                <div class="value">${location}</div>
            </div>
            
            ${joinUrl ? `
            <div class="detail-row">
                <a href="${joinUrl}" class="join-button">Join Meeting</a>
            </div>
            ` : ''}
            
            ${description ? `
            <div class="detail-row">
                <div class="label">Description:</div>
                <div class="value">${description}</div>
            </div>
            ` : ''}
        </div>
        
        <div class="footer">
            <p>Please confirm your attendance by responding to this email.</p>
        </div>
    </div>
</body>
</html>
    `.trim();

    return { subject, html, text };
  }

  /**
   * Create notification email
   */
  createNotificationEmail(
    title: string,
    message: string,
    actionUrl?: string,
    actionText?: string
  ): { subject: string; html: string; text: string } {
    const subject = title;
    
    const text = `
${title}

${message}

${actionUrl ? `${actionText || 'View Details'}: ${actionUrl}` : ''}
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>${title}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .content { background: #fff; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; }
        .action-button { 
            display: inline-block; 
            background: #28a745; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 4px; 
            margin: 20px 0; 
        }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; color: #6c757d; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 style="margin: 0; color: #495057;">${title}</h1>
        </div>
        
        <div class="content">
            <p>${message}</p>
            
            ${actionUrl ? `
            <a href="${actionUrl}" class="action-button">${actionText || 'View Details'}</a>
            ` : ''}
        </div>
        
        <div class="footer">
            <p>This is an automated notification from FYP Planner.</p>
        </div>
    </div>
</body>
</html>
    `.trim();

    return { subject, html, text };
  }
}