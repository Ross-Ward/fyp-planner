import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const profileSchema = z.object({
  role: z.enum(['STUDENT', 'LECTURER']),
  department: z.string().min(1, 'Department is required'),
  studentNumber: z.string().optional(),
  employeeNumber: z.string().optional(),
  program: z.string().optional(),
  year: z.string().optional(),
  title: z.string().optional(),
}).refine((data) => {
  if (data.role === 'STUDENT') {
    return data.studentNumber && data.program && data.year;
  }
  if (data.role === 'LECTURER') {
    return data.employeeNumber && data.title;
  }
  return true;
}, {
  message: 'Missing required fields for selected role',
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: 'Unauthorized' } },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = profileSchema.parse(body);

    // Start a transaction to update user and create role-specific record
    const result = await prisma.$transaction(async (tx) => {
      // Update user with role
      const updatedUser = await tx.user.update({
        where: { id: session.user.id },
        data: { role: validatedData.role },
      });

      // Create role-specific record
      if (validatedData.role === 'STUDENT') {
        await tx.student.create({
          data: {
            userId: session.user.id,
            studentNumber: validatedData.studentNumber!,
            program: validatedData.program!,
            year: validatedData.year!,
            department: validatedData.department,
            enrollmentDate: new Date(),
          },
        });
      } else if (validatedData.role === 'LECTURER') {
        await tx.lecturer.create({
          data: {
            userId: session.user.id,
            employeeNumber: validatedData.employeeNumber!,
            department: validatedData.department,
            title: validatedData.title!,
            specializations: [],
            maxStudents: 10, // Default value
          },
        });
      }

      return updatedUser;
    });

    return NextResponse.json({
      message: 'Profile completed successfully',
      user: result,
    });

  } catch (error) {
    console.error('Complete profile error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: { message: error.errors[0].message } },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: { message: 'Failed to complete profile' } },
      { status: 500 }
    );
  }
}