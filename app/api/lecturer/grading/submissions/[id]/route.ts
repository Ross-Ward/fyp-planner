import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { UserRole } from '@/lib/generated/prisma';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== UserRole.LECTURER) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    // Get submission with all related data
    const submission = await prisma.submission.findFirst({
      where: {
        id: params.id,
        project: {
          lecturerId: lecturer.id
        }
      },
      include: {
        project: {
          include: {
            student: {
              include: {
                user: true
              }
            }
          }
        },
        feedback: {
          include: {
            lecturer: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true
                  }
                }
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    if (!submission) {
      return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    }

    // Get files associated with the submission
    const files = await prisma.file.findMany({
      where: {
        projectId: submission.projectId,
        uploadedAt: {
          lte: submission.submittedAt || new Date()
        }
      },
      orderBy: {
        uploadedAt: 'desc'
      },
      take: 10
    });

    // Get previous submissions for comparison
    const previousSubmissions = await prisma.submission.findMany({
      where: {
        projectId: submission.projectId,
        submittedAt: {
          lt: submission.submittedAt || new Date()
        }
      },
      select: {
        id: true,
        title: true,
        submittedAt: true,
        grade: true,
        status: true
      },
      orderBy: {
        submittedAt: 'desc'
      },
      take: 5
    });

    const gradingData = {
      submission: {
        id: submission.id,
        title: submission.title,
        description: submission.description,
        status: submission.status,
        submittedAt: submission.submittedAt,
        grade: submission.grade,
        maxGrade: submission.maxGrade,
        files: submission.files,
        metadata: submission.metadata
      },
      student: {
        id: submission.project.student.id,
        name: `${submission.project.student.user.firstName} ${submission.project.student.user.lastName}`,
        email: submission.project.student.user.email,
        studentNumber: submission.project.student.studentNumber
      },
      project: {
        id: submission.project.id,
        title: submission.project.title,
        status: submission.project.status
      },
      feedback: submission.feedback,
      files,
      previousSubmissions,
      gradingHistory: submission.feedback.map(f => ({
        id: f.id,
        grade: f.score,
        feedback: f.content,
        createdAt: f.createdAt,
        lecturer: `${f.lecturer.user.firstName} ${f.lecturer.user.lastName}`
      }))
    };

    return NextResponse.json(gradingData);
  } catch (error) {
    console.error('Error fetching submission for grading:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== UserRole.LECTURER) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    const body = await request.json();
    const { 
      grade, 
      maxGrade, 
      feedback, 
      rubricData, 
      annotations, 
      status, 
      isPublished,
      feedbackType 
    } = body;

    // Verify submission belongs to this lecturer
    const submission = await prisma.submission.findFirst({
      where: {
        id: params.id,
        project: {
          lecturerId: lecturer.id
        }
      }
    });

    if (!submission) {
      return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    }

    // Calculate final grade if rubric data is provided
    let finalGrade = grade;
    if (rubricData && rubricData.criteria) {
      finalGrade = rubricData.criteria.reduce((total: number, criterion: any) => {
        return total + (criterion.selectedPoints || 0);
      }, 0);
    }

    // Update submission with grade and status
    const updatedSubmission = await prisma.submission.update({
      where: { id: params.id },
      data: {
        grade: finalGrade,
        maxGrade: maxGrade || 100,
        status: status || (isPublished ? 'APPROVED' : 'UNDER_REVIEW')
      }
    });

    // Create feedback record
    const feedbackRecord = await prisma.feedback.create({
      data: {
        submissionId: params.id,
        lecturerId: lecturer.id,
        type: feedbackType || 'GENERAL',
        content: feedback,
        annotations: annotations || null,
        score: finalGrade,
        rubric: rubricData || null,
        isPublished: isPublished || false
      }
    });

    // Create notification for student
    await prisma.notification.create({
      data: {
        userId: submission.project.studentId,
        title: 'New Feedback Received',
        content: `You have received feedback for your submission: ${submission.title}`,
        type: 'FEEDBACK_PROVIDED',
        data: {
          submissionId: params.id,
          grade: finalGrade,
          maxGrade: maxGrade || 100
        }
      }
    });

    // Update template usage count if template was used
    if (body.templateId) {
      const templateKey = `feedback_template_${lecturer.id}_${body.templateId}`;
      const template = await prisma.systemSetting.findUnique({
        where: { key: templateKey }
      });
      
      if (template) {
        const templateData = template.value as any;
        templateData.usageCount = (templateData.usageCount || 0) + 1;
        
        await prisma.systemSetting.update({
          where: { key: templateKey },
          data: { value: templateData }
        });
      }
    }

    return NextResponse.json({
      message: 'Grading completed successfully',
      submission: updatedSubmission,
      feedback: feedbackRecord
    });
  } catch (error) {
    console.error('Error grading submission:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}