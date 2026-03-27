import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { NextApiRequest, NextApiResponse } from 'next';
import { getToken } from 'next-auth/jwt';
import logger from './logger';
import redis from './redis';
import { prisma } from './prisma';

export interface SocketWithAuth extends Socket {
  userId?: string;
  userRole?: string;
}

let io: SocketIOServer | null = null;

export const initializeSocket = (server: HTTPServer) => {
  if (io) {
    return io;
  }

  io = new SocketIOServer(server, {
    path: '/api/socket',
    cors: {
      origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware
  io.use(async (socket: any, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      // Verify JWT token
      const decoded = await getToken({ 
        token, 
        secret: process.env.NEXTAUTH_SECRET 
      });
      
      if (!decoded) {
        return next(new Error('Invalid token'));
      }

      socket.userId = decoded.sub;
      socket.userRole = decoded.role;
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication error'));
    }
  });

  // Connection handling
  io.on('connection', (socket: SocketWithAuth) => {
    logger.info(`User ${socket.userId} connected with socket ${socket.id}`);

    // Join user-specific room
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      
      // Store user socket mapping in Redis
      redis.setex(`socket:${socket.userId}`, 3600, socket.id);
      
      // Update user online status
      updateUserOnlineStatus(socket.userId, true);
    }

    // Handle chat messages
    socket.on('send_message', async (data) => {
      try {
        const { recipientId, content, conversationId, type = 'TEXT', attachments } = data;
        
        if (!socket.userId || !recipientId || !content || !conversationId) {
          socket.emit('error', { message: 'Invalid message data' });
          return;
        }

        // Store message in database
        const message = await prisma.message.create({
          data: {
            senderId: socket.userId,
            receiverId: recipientId,
            conversationId,
            content,
            type,
            attachments: attachments || null
          },
          include: {
            sender: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
                role: true
              }
            }
          }
        });

        // Emit to recipient
        socket.to(`user:${recipientId}`).emit('new_message', {
          id: message.id,
          senderId: message.senderId,
          receiverId: message.receiverId,
          conversationId: message.conversationId,
          content: message.content,
          type: message.type,
          attachments: message.attachments,
          sentAt: message.sentAt,
          sender: message.sender
        });

        // Confirm to sender
        socket.emit('message_sent', {
          id: message.id,
          conversationId: message.conversationId,
          sentAt: message.sentAt
        });

        logger.info(`Message sent from ${socket.userId} to ${recipientId}`);
      } catch (error) {
        logger.error('Error handling send_message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', async (data) => {
      try {
        const { recipientId, conversationId } = data;
        
        if (!socket.userId || !recipientId || !conversationId) {
          return;
        }

        // Store typing status in Redis with expiration
        await redis.setex(`typing:${conversationId}:${socket.userId}`, 10, 'true');
        
        socket.to(`user:${recipientId}`).emit('user_typing', {
          userId: socket.userId,
          conversationId,
          isTyping: true,
        });
      } catch (error) {
        logger.error('Error handling typing_start:', error);
      }
    });

    socket.on('typing_stop', async (data) => {
      try {
        const { recipientId, conversationId } = data;
        
        if (!socket.userId || !recipientId || !conversationId) {
          return;
        }

        // Remove typing status from Redis
        await redis.del(`typing:${conversationId}:${socket.userId}`);
        
        socket.to(`user:${recipientId}`).emit('user_typing', {
          userId: socket.userId,
          conversationId,
          isTyping: false,
        });
      } catch (error) {
        logger.error('Error handling typing_stop:', error);
      }
    });

    // Handle video call signaling
    socket.on('call_offer', async (data) => {
      try {
        const { callId, recipientId, offer } = data;
        
        if (!socket.userId || !recipientId || !offer) {
          socket.emit('error', { message: 'Invalid call offer data' });
          return;
        }

        // Get caller info
        const caller = await prisma.user.findUnique({
          where: { id: socket.userId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true
          }
        });

        if (!caller) {
          socket.emit('error', { message: 'Caller not found' });
          return;
        }

        // Emit to recipient
        socket.to(`user:${recipientId}`).emit('incoming_call', {
          callId,
          callerId: socket.userId,
          callerName: `${caller.firstName} ${caller.lastName}`,
          callerAvatar: caller.avatar,
          offer
        });

        logger.info(`Call offer sent from ${socket.userId} to ${recipientId}`);
      } catch (error) {
        logger.error('Error handling call offer:', error);
        socket.emit('error', { message: 'Failed to initiate call' });
      }
    });

    socket.on('call_answer', (data) => {
      try {
        const { callId, answer } = data;
        
        if (!callId || !answer) {
          socket.emit('error', { message: 'Invalid call answer data' });
          return;
        }

        // Find the caller and send answer
        socket.broadcast.emit('call_answered', {
          callId,
          answer
        });

        logger.info(`Call answered for call ${callId}`);
      } catch (error) {
        logger.error('Error handling call answer:', error);
      }
    });

    socket.on('call_reject', (data) => {
      try {
        const { callId } = data;
        
        if (!callId) {
          return;
        }

        // Notify caller that call was rejected
        socket.broadcast.emit('call_rejected', {
          callId
        });

        logger.info(`Call rejected for call ${callId}`);
      } catch (error) {
        logger.error('Error handling call rejection:', error);
      }
    });

    socket.on('call_end', (data) => {
      try {
        const { callId } = data;
        
        if (!callId) {
          return;
        }

        // Notify other participants that call ended
        socket.broadcast.emit('call_ended', {
          callId
        });

        logger.info(`Call ended for call ${callId}`);
      } catch (error) {
        logger.error('Error handling call end:', error);
      }
    });

    socket.on('ice_candidate', (data) => {
      try {
        const { callId, candidate } = data;
        
        if (!callId || !candidate) {
          return;
        }

        // Forward ICE candidate to other participants
        socket.broadcast.emit('ice_candidate', {
          callId,
          candidate
        });
      } catch (error) {
        logger.error('Error handling ICE candidate:', error);
      }
    });

    // Handle project updates
    socket.on('project_update', async (data) => {
      try {
        const { projectId, updateType, updateData } = data;
        
        // Broadcast to project participants
        socket.to(`project:${projectId}`).emit('project_updated', {
          projectId,
          updateType,
          updateData,
          updatedBy: socket.userId,
          timestamp: new Date().toISOString(),
        });

        logger.info(`Project ${projectId} updated by ${socket.userId}`);
      } catch (error) {
        logger.error('Error handling project_update:', error);
      }
    });

    // Handle notifications
    socket.on('mark_notification_read', async (data) => {
      const { notificationId } = data;
      // This would typically update the database
      logger.info(`Notification ${notificationId} marked as read by ${socket.userId}`);
    });

    // Handle read receipts
    socket.on('mark_messages_read', async (data) => {
      try {
        const { conversationId } = data;
        
        if (!socket.userId || !conversationId) {
          return;
        }

        // Mark messages as read in database
        await prisma.message.updateMany({
          where: {
            conversationId,
            receiverId: socket.userId,
            readAt: null
          },
          data: {
            readAt: new Date()
          }
        });

        // Notify sender about read receipts
        const messages = await prisma.message.findMany({
          where: {
            conversationId,
            receiverId: socket.userId
          },
          select: {
            senderId: true
          },
          distinct: ['senderId']
        });

        messages.forEach(message => {
          if (message.senderId !== socket.userId) {
            socket.to(`user:${message.senderId}`).emit('messages_read', {
              conversationId,
              readBy: socket.userId,
              readAt: new Date().toISOString()
            });
          }
        });

      } catch (error) {
        logger.error('Error handling mark_messages_read:', error);
      }
    });

    // Handle join conversation
    socket.on('join_conversation', (data) => {
      const { conversationId } = data;
      if (conversationId) {
        socket.join(`conversation:${conversationId}`);
        logger.info(`User ${socket.userId} joined conversation ${conversationId}`);
      }
    });

    // Handle leave conversation
    socket.on('leave_conversation', (data) => {
      const { conversationId } = data;
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
        logger.info(`User ${socket.userId} left conversation ${conversationId}`);
      }
    });

    // Handle disconnection
    socket.on('disconnect', async (reason) => {
      logger.info(`User ${socket.userId} disconnected: ${reason}`);
      
      // Clean up Redis mapping
      if (socket.userId) {
        await redis.del(`socket:${socket.userId}`);
        
        // Update user online status
        updateUserOnlineStatus(socket.userId, false);
        
        // Clean up typing indicators
        const typingKeys = await redis.keys(`typing:*:${socket.userId}`);
        if (typingKeys.length > 0) {
          await redis.del(...typingKeys);
        }
      }
    });

    // Error handling
    socket.on('error', (error) => {
      logger.error('Socket error:', error);
    });
  });

  logger.info('Socket.IO server initialized');
  return io;
};

export const getSocketIO = () => {
  if (!io) {
    throw new Error('Socket.IO server not initialized');
  }
  return io;
};

// Helper functions for emitting events
export const socketHelpers = {
  // Send notification to specific user
  async sendNotification(userId: string, notification: any) {
    try {
      if (io) {
        io.to(`user:${userId}`).emit('new_notification', notification);
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Error sending notification:', error);
      return false;
    }
  },

  // Send message to specific user
  async sendMessage(userId: string, message: any) {
    try {
      if (io) {
        io.to(`user:${userId}`).emit('new_message', message);
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Error sending message:', error);
      return false;
    }
  },

  // Broadcast to project participants
  async broadcastToProject(projectId: string, event: string, data: any) {
    try {
      if (io) {
        io.to(`project:${projectId}`).emit(event, data);
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Error broadcasting to project:', error);
      return false;
    }
  },

  // Check if user is online
  async isUserOnline(userId: string): Promise<boolean> {
    try {
      const socketId = await redis.get(`socket:${userId}`);
      return !!socketId;
    } catch (error) {
      logger.error('Error checking user online status:', error);
      return false;
    }
  },

  // Get typing users in conversation
  async getTypingUsers(conversationId: string): Promise<string[]> {
    try {
      const keys = await redis.keys(`typing:${conversationId}:*`);
      return keys.map(key => key.split(':')[2]);
    } catch (error) {
      logger.error('Error getting typing users:', error);
      return [];
    }
  },

  // Send typing indicator
  async sendTypingIndicator(conversationId: string, userId: string, isTyping: boolean) {
    try {
      if (io) {
        io.to(`conversation:${conversationId}`).emit('user_typing', {
          userId,
          conversationId,
          isTyping
        });
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Error sending typing indicator:', error);
      return false;
    }
  },

  // Send read receipt
  async sendReadReceipt(conversationId: string, readBy: string) {
    try {
      if (io) {
        io.to(`conversation:${conversationId}`).emit('messages_read', {
          conversationId,
          readBy,
          readAt: new Date().toISOString()
        });
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Error sending read receipt:', error);
      return false;
    }
  },
};

// Helper function to update user online status
async function updateUserOnlineStatus(userId: string, isOnline: boolean) {
  try {
    const key = `user_online:${userId}`;
    if (isOnline) {
      await redis.setex(key, 300, 'true'); // 5 minutes expiry
    } else {
      await redis.del(key);
    }
    
    // Broadcast online status to relevant users
    if (io) {
      io.emit('user_status_changed', {
        userId,
        isOnline,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    logger.error('Error updating user online status:', error);
  }
}