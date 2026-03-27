import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { handleApiError, ValidationError, NotFoundError } from '@/lib/errors';
import { generateVerificationToken, isValidEmail } from '@/lib/auth';
import logger from '@/lib/logger';

interface ForgotPasswordRequest {
  email: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ForgotPasswordRequest = await request.json();
    const { email } = body;

    // Validate email
    if (!email?.trim()) {
      throw new ValidationError('Email is required');
    }

    if (!isValidEmail(email)) {
      throw new ValidationError('Please enter a valid email address');
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // For security reasons, we don't reveal if the email exists or not
    // Always return success, but only send email if user exists
    if (user && user.isActive) {
      // Generate reset token
      const resetToken = generateVerificationToken();
      const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

      // Store reset token in database
      await prisma.verificationToken.create({
        data: {
          identifier: user.email,
          token: resetToken,
          expires: resetTokenExpiry,
        },
      });

      // TODO: Send password reset email
      // This would typically use a service like Resend, SendGrid, or AWS SES
      // For now, we'll just log the reset link
      const resetUrl = `${process.env.NEXTAUTH_URL}/auth/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`;
      
      logger.info('Password reset requested:', {
        userId: user.id,
        email: user.email,
        resetUrl, // In production, don't log this
      });

      // In a real application, you would send an email here
      // await sendPasswordResetEmail(user.email, resetUrl);

      // Track password reset request
      await prisma.analytics.create({
        data: {
          userId: user.id,
          event: 'password_reset_requested',
          data: {
            timestamp: new Date().toISOString(),
          },
        },
      }).catch(error => {
        logger.error('Error tracking password reset event:', error);
      });
    } else {
      // Log attempt for non-existent or inactive user
      logger.warn('Password reset attempted for non-existent or inactive user:', {
        email: email.toLowerCase(),
      });
    }

    // Always return success for security
    return NextResponse.json(
      {
        message: 'If an account with that email exists, we have sent a password reset link.',
      },
      { status: 200 }
    );

  } catch (error) {
    logger.error('Forgot password error:', error);
    return handleApiError(error);
  }
}

// Handle unsupported methods
export async function GET() {
  return NextResponse.json(
    { error: { message: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' } },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    { error: { message: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' } },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: { message: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' } },
    { status: 405 }
  );
}