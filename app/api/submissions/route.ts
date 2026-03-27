import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    // Verify user has access to the project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const canAccess = 
      session.user.role === 'ADMIN' ||
      (session.user.role === 'STUDENT' && project.studentId === session.user.student?.id) ||
      (session.user.role === 'LECTURER' && project.lecturerId === session.user.lecturer?.id);

    if (!canAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const submissions = await prisma.submission.findMany({
      where: { projectId },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        files: true,
        feedback: {
          include: {
            lecturer: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        project: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only students can create submissions
    if (session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Only students can create submissions' }, { status: 403 });
    }

    const formData = await request.formData();
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const projectId = formData.get('projectId') as string;
    const isDraft = formData.get('isDraft') === 'true';
    const files = formData.getAll('files') as File[];

    if (!title || !projectId) {
      return NextResponse.json({ error: 'Title and project ID are required' }, { status: 400 });
    }

    // Verify user has access to the project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (project.studentId !== session.user.student?.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Create submission
    const submission = await prisma.submission.create({
      data: {
        title,
        description: description || '',
        status: isDraft ? 'DRAFT' : 'SUBMITTED',
        submittedAt: isDraft ? null : new Date(),
        studentId: session.user.student!.id,
        projectId,
        version: 1,
        maxGrade: 100, // Default max grade
      },
    });

    // Handle file uploads
    const uploadedFiles = [];
    if (files.length > 0) {
      const uploadDir = join(process.cwd(), 'uploads', 'submissions', submission.id);
      await mkdir(uploadDir, { recursive: true });

      for (const file of files) {
        if (file.size > 0) {
          const fileExtension = file.name.split('.').pop();
          const uniqueFilename = `${uuidv4()}.${fileExtension}`;
          const filePath = join(uploadDir, uniqueFilename);
          
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
          await writeFile(filePath, buffer);

          const submissionFile = await prisma.submissionFile.create({
            data: {
              filename: uniqueFilename,
              originalName: file.name,
              mimeType: file.type,
              size: file.size,
              submissionId: submission.id,
            },
          });

          uploadedFiles.push(submissionFile);
        }
      }
    }

    // Fetch the complete submission with relations
    const completeSubmission = await prisma.submission.findUnique({
      where: { id: submission.id },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        files: true,
        feedback: {
          include: {
            lecturer: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
        },
        project: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    return NextResponse.json(completeSubmission, { status: 201 });
  } catch (error) {
    console.error('Error creating submission:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}