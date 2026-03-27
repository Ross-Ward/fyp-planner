import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@/lib/generated/prisma';
import prisma from '@/lib/prisma';
import { hashPassword, isValidEmail, isStrongPassword } from '@/lib/auth';
import { handleApiError, ValidationError, ConflictError } from '@/lib/errors';
import logger from '@/lib/logger';

interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  studentNumber?: string;
  employeeNumber?: string;
  department: string;
  program?: string;
  year?: string;
  title?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: RegisterRequest = await request.json();

    // Validate required fields
    const {
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
      role,
      department,
    } = body;

    if (!firstName?.trim()) {
      throw new ValidationError('First name is required');
    }

    if (!lastName?.trim()) {
      throw new ValidationError('Last name is required');
    }

    if (!email?.trim()) {
      throw new ValidationError('Email is required');
    }

    if (!isValidEmail(email)) {
      throw new ValidationError('Please enter a valid email address');
    }

    if (!password) {
      throw new ValidationError('Password is required');
    }

    if (!isStrongPassword(password)) {
      throw new ValidationError(
        'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number'
      );
    }

    if (password !== confirmPassword) {
      throw new ValidationError('Passwords do not match');
    }

    if (!role || !Object.values(UserRole).includes(role)) {
      throw new ValidationError('Please select a valid role');
    }

    if (!department?.trim()) {
      throw new ValidationError('Department is required');
    }

    // Role-specific validation
    if (role === UserRole.STUDENT) {
      if (!body.studentNumber?.trim()) {
        throw new ValidationError('Student number is required');
      }
      if (!body.program?.trim()) {
        throw new ValidationError('Program is required');
      }
      if (!body.year?.trim()) {
        throw new ValidationError('Year is required');
      }
    }

    if (role === UserRole.LECTURER) {
      if (!body.employeeNumber?.trim()) {
        throw new ValidationError('Employee number is required');
      }
      if (!body.title?.trim()) {
        throw new ValidationError('Title is required');
      }
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictError('A user with this email already exists');
    }

    // Check for duplicate student/employee numbers
    if (role === UserRole.STUDENT && body.studentNumber) {
      const existingStudent = await prisma.student.findUnique({
        where: { studentNumber: body.studentNumber },
      });
      if (existingStudent) {
        throw new ConflictError('A student with this number already exists');
      }
    }

    if (role === UserRole.LECTURER && body.employeeNumber) {
      const existingLecturer = await prisma.lecturer.findUnique({
        where: { employeeNumber: body.employeeNumber },
      });
      if (existingLecturer) {
        throw new ConflictError('A lecturer with this employee number already exists');
      }
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user and role-specific record in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          password: hashedPassword,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          role,
          isActive: true,
        },
      });

      // Create role-specific record
      if (role === UserRole.STUDENT) {
        await tx.student.create({
          data: {
            userId: user.id,
            studentNumber: body.studentNumber!,
            program: body.program!,
            year: body.year!,
            department: department.trim(),
            enrollmentDate: new Date(),
          },
        });
      } else if (role === UserRole.LECTURER) {
        await tx.lecturer.create({
          data: {
            userId: user.id,
            employeeNumber: body.employeeNumber!,
            department: department.trim(),
            title: body.title!,
            maxStudents: 15, // Default value
          },
        });
      }

      return user;
    });

    // Log successful registration
    logger.info('User registered successfully:', {
      userId: result.id,
      email: result.email,
      role: result.role,
    });

    // Track registration event
    await prisma.analytics.create({
      data: {
        userId: result.id,
        event: 'user_registration',
        data: {
          role: result.role,
          registrationMethod: 'email',
          timestamp: new Date().toISOString(),
        },
      },
    }).catch(error => {
      logger.error('Error tracking registration event:', error);
    });

    // Return success response (don't include sensitive data)
    return NextResponse.json(
      {
        message: 'Account created successfully',
        user: {
          id: result.id,
          email: result.email,
          firstName: result.firstName,
          lastName: result.lastName,
          role: result.role,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    logger.error('Registration error:', error);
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