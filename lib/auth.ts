import { NextAuthOptions } from 'next-auth';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import GitHubProvider from 'next-auth/providers/github';
import bcrypt from 'bcryptjs';
import { UserRole } from './generated/prisma';
import prisma from './prisma';
import logger from './logger';
import redis from './redis';

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    // Email/Password Provider
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required');
        }

        try {
          // Find user by email
          const user = await prisma.user.findUnique({
            where: { email: credentials.email.toLowerCase() },
            include: {
              student: true,
              lecturer: true,
            },
          });

          if (!user) {
            logger.warn(`Login attempt with non-existent email: ${credentials.email}`);
            throw new Error('Invalid email or password');
          }

          if (!user.isActive) {
            logger.warn(`Login attempt with inactive account: ${credentials.email}`);
            throw new Error('Account is deactivated. Please contact support.');
          }

          if (!user.password) {
            logger.warn(`Login attempt with OAuth-only account: ${credentials.email}`);
            throw new Error('Please sign in with your social account');
          }

          // Verify password
          const isValidPassword = await bcrypt.compare(credentials.password, user.password);
          if (!isValidPassword) {
            logger.warn(`Invalid password attempt for: ${credentials.email}`);
            throw new Error('Invalid email or password');
          }

          // Update last login
          await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });

          logger.info(`Successful login: ${user.email}`);

          return {
            id: user.id,
            email: user.email,
            name: `${user.firstName} ${user.lastName}`,
            image: user.avatar,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
            emailVerified: user.emailVerified,
            student: user.student,
            lecturer: user.lecturer,
          };
        } catch (error) {
          logger.error('Authentication error:', error);
          throw error;
        }
      },
    }),

    // Google OAuth Provider
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),

    // GitHub OAuth Provider
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },

  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  pages: {
    signIn: '/auth/signin',
    signUp: '/auth/signup',
    error: '/auth/error',
    verifyRequest: '/auth/verify-request',
    newUser: '/auth/welcome',
  },

  callbacks: {
    async signIn({ user, account, profile, email, credentials }) {
      try {
        // Allow credentials sign in
        if (account?.provider === 'credentials') {
          return true;
        }

        // Handle OAuth sign in
        if (account?.provider === 'google' || account?.provider === 'github') {
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email! },
          });

          // If user exists, update their information
          if (existingUser) {
            await prisma.user.update({
              where: { id: existingUser.id },
              data: {
                lastLoginAt: new Date(),
                avatar: user.image,
                emailVerified: new Date(),
              },
            });
            return true;
          }

          // Create new user for OAuth
          const names = user.name?.split(' ') || ['', ''];
          const firstName = names[0] || '';
          const lastName = names.slice(1).join(' ') || '';

          await prisma.user.create({
            data: {
              email: user.email!,
              firstName,
              lastName,
              avatar: user.image,
              role: UserRole.STUDENT, // Default role
              emailVerified: new Date(),
              isActive: true,
            },
          });

          logger.info(`New OAuth user created: ${user.email}`);
          return true;
        }

        return false;
      } catch (error) {
        logger.error('Sign in callback error:', error);
        return false;
      }
    },

    async jwt({ token, user, account, profile, trigger, session }) {
      // Initial sign in
      if (user) {
        token.role = user.role;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        token.emailVerified = user.emailVerified;
        token.student = user.student;
        token.lecturer = user.lecturer;
      }

      // Update token on session update
      if (trigger === 'update' && session) {
        token = { ...token, ...session };
      }

      // Refresh user data periodically
      if (token.sub && Date.now() - (token.iat || 0) * 1000 > 24 * 60 * 60 * 1000) {
        try {
          const refreshedUser = await prisma.user.findUnique({
            where: { id: token.sub },
            include: {
              student: true,
              lecturer: true,
            },
          });

          if (refreshedUser) {
            token.role = refreshedUser.role;
            token.firstName = refreshedUser.firstName;
            token.lastName = refreshedUser.lastName;
            token.emailVerified = refreshedUser.emailVerified;
            token.student = refreshedUser.student;
            token.lecturer = refreshedUser.lecturer;
            token.picture = refreshedUser.avatar;
          }
        } catch (error) {
          logger.error('Token refresh error:', error);
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!;
        session.user.role = token.role as UserRole;
        session.user.firstName = token.firstName as string;
        session.user.lastName = token.lastName as string;
        session.user.emailVerified = token.emailVerified as Date;
        session.user.student = token.student as any;
        session.user.lecturer = token.lecturer as any;
      }

      // Store session in Redis for real-time features
      if (session.user.id) {
        await redisHelpers.setSession(
          `user:${session.user.id}`,
          {
            userId: session.user.id,
            email: session.user.email,
            role: session.user.role,
            lastActive: new Date().toISOString(),
          },
          3600 // 1 hour
        );
      }

      return session;
    },

    async redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    },
  },

  events: {
    async signIn({ user, account, profile, isNewUser }) {
      logger.info('User signed in:', {
        userId: user.id,
        email: user.email,
        provider: account?.provider,
        isNewUser,
      });

      // Track sign in event
      if (user.id) {
        await prisma.analytics.create({
          data: {
            userId: user.id,
            event: 'user_signin',
            data: {
              provider: account?.provider,
              isNewUser,
              timestamp: new Date().toISOString(),
            },
          },
        }).catch(error => {
          logger.error('Error tracking sign in event:', error);
        });
      }
    },

    async signOut({ session, token }) {
      const userId = session?.user?.id || token?.sub;
      
      if (userId) {
        logger.info('User signed out:', { userId });

        // Remove session from Redis
        await redisHelpers.deleteSession(`user:${userId}`);

        // Track sign out event
        await prisma.analytics.create({
          data: {
            userId,
            event: 'user_signout',
            data: {
              timestamp: new Date().toISOString(),
            },
          },
        }).catch(error => {
          logger.error('Error tracking sign out event:', error);
        });
      }
    },

    async createUser({ user }) {
      logger.info('New user created:', {
        userId: user.id,
        email: user.email,
      });
    },

    async updateUser({ user }) {
      logger.info('User updated:', {
        userId: user.id,
        email: user.email,
      });
    },

    async linkAccount({ user, account, profile }) {
      logger.info('Account linked:', {
        userId: user.id,
        provider: account.provider,
      });
    },

    async session({ session, token }) {
      // Update last active timestamp
      if (session.user.id) {
        await redisHelpers.setSession(
          `user:${session.user.id}:lastActive`,
          new Date().toISOString(),
          3600
        );
      }
    },
  },

  debug: process.env.NODE_ENV === 'development',
  logger: {
    error(code, metadata) {
      logger.error('NextAuth Error:', { code, metadata });
    },
    warn(code) {
      logger.warn('NextAuth Warning:', { code });
    },
    debug(code, metadata) {
      if (process.env.NODE_ENV === 'development') {
        logger.debug('NextAuth Debug:', { code, metadata });
      }
    },
  },
};

// Helper functions for authentication
export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, 12);
};

export const verifyPassword = async (password: string, hashedPassword: string): Promise<boolean> => {
  return await bcrypt.compare(password, hashedPassword);
};

export const generateVerificationToken = (): string => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isStrongPassword = (password: string): boolean => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};