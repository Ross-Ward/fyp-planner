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

    // Get detailed student information
    const project = await prisma.project.findFirst({
      where: {
        id: params.id,
        lecturerId: lecturer.id
      },
      include: {
        student: {
          include: {
            user: true,
            projects: {
              select: {
                id: true,
                title: true,
                status: true,
                startDate: true,
                endDate: true,
                progressPercentage: true
              }
            }
          }
        },
        tasks: {
          include: {
            _count: {
              select: {
                id: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        submissions: {
          include: {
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
              }
            }
          },
          orderBy: {
            submittedAt: 'desc'
          }
        },
        meetings: {
          include: {
            participants: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            }
          },
          orderBy: {
            scheduledAt: 'desc'
          }
        },
        files: {
          select: {
            id: true,
            filename: true,
            originalName: true,
            size: true,
            uploadedAt: true,
            uploader: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: {
            uploadedAt: 'desc'
          },
          take: 10
        }
      }
    });

    if (!project) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    // Calculate detailed metrics
    const taskMetrics = {
      total: project.tasks.length,
      completed: project.tasks.filter(t => t.status === 'COMPLETED').length,
      inProgress: project.tasks.filter(t => t.status === 'IN_PROGRESS').length,
      todo: project.tasks.filter(t => t.status === 'TODO').length,
      overdue: project.tasks.filter(t => 
        t.dueDate && t.dueDate < new Date() && t.status !== 'COMPLETED'
      ).length,
      highPriority: project.tasks.filter(t => 
        t.priority === 'HIGH' || t.priority === 'URGENT'
      ).length
    };

    const submissionMetrics = {
      total: project.submissions.length,
      pending: project.submissions.filter(s => 
        s.status === 'SUBMITTED' || s.status === 'UNDER_REVIEW'
      ).length,
      approved: project.submissions.filter(s => s.status === 'APPROVED').length,
      needsRevision: project.submissions.filter(s => s.status === 'NEEDS_REVISION').length,
      averageGrade: project.submissions
        .filter(s => s.grade !== null)
        .reduce((acc, s, _, arr) => acc + (s.grade || 0) / arr.length, 0) || null,
      gradedSubmissions: project.submissions.filter(s => s.grade !== null).length
    };

    const meetingMetrics = {
      total: project.meetings.length,
      completed: project.meetings.filter(m => m.status === 'COMPLETED').length,
      scheduled: project.meetings.filter(m => m.status === 'SCHEDULED').length,
      cancelled: project.meetings.filter(m => m.status === 'CANCELLED').length,
      lastMeeting: project.meetings.find(m => m.status === 'COMPLETED'),
      nextMeeting: project.meetings.find(m => 
        m.status === 'SCHEDULED' && m.scheduledAt > new Date()
      )
    };

    // Calculate progress over time (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentTasks = project.tasks.filter(t => 
      t.completedAt && t.completedAt >= thirtyDaysAgo
    );
    const recentSubmissions = project.submissions.filter(s => 
      s.submittedAt && s.submittedAt >= thirtyDaysAgo
    );

    // Performance comparison with other students
    const allProjects = await prisma.project.findMany({
      where: {
        lecturerId: lecturer.id,
        student: {
          program: project.student.program,
          year: project.student.year
        }
      },
      select: {
        progressPercentage: true,
        tasks: {
          select: {
            status: true
          }
        },
        submissions: {
          select: {
            grade: true
          },
          where: {
            grade: {
              not: null
            }
          }
        }
      }
    });

    const cohortMetrics = {
      averageProgress: allProjects.reduce((acc, p) => acc + p.progressPercentage, 0) / allProjects.length,
      averageTaskCompletion: allProjects.reduce((acc, p) => {
        const completed = p.tasks.filter(t => t.status === 'COMPLETED').length;
        return acc + (completed / p.tasks.length || 0);
      }, 0) / allProjects.length,
      averageGrade: allProjects.reduce((acc, p) => {
        const grades = p.submissions.map(s => s.grade).filter(g => g !== null) as number[];
        const avg = grades.length > 0 ? grades.reduce((sum, g) => sum + g, 0) / grades.length : 0;
        return acc + avg;
      }, 0) / allProjects.length
    };

    const studentDetail = {
      id: project.id,
      student: {
        id: project.student.id,
        name: `${project.student.user.firstName} ${project.student.user.lastName}`,
        email: project.student.user.email,
        avatar: project.student.user.avatar,
        studentNumber: project.student.studentNumber,
        program: project.student.program,
        year: project.student.year,
        department: project.student.department,
        enrollmentDate: project.student.enrollmentDate,
        gpa: project.student.gpa,
        projectHistory: project.student.projects
      },
      project: {
        title: project.title,
        description: project.description,
        status: project.status,
        progress: project.progressPercentage,
        startDate: project.startDate,
        endDate: project.endDate,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt
      },
      metrics: {
        tasks: taskMetrics,
        submissions: submissionMetrics,
        meetings: meetingMetrics
      },
      recentActivity: {
        tasks: recentTasks.map(t => ({
          id: t.id,
          title: t.title,
          completedAt: t.completedAt,
          status: t.status
        })),
        submissions: recentSubmissions.map(s => ({
          id: s.id,
          title: s.title,
          submittedAt: s.submittedAt,
          status: s.status,
          grade: s.grade
        }))
      },
      comparison: {
        cohort: cohortMetrics,
        studentRanking: {
          progressRank: allProjects.filter(p => p.progressPercentage > project.progressPercentage).length + 1,
          totalStudents: allProjects.length
        }
      },
      tasks: project.tasks.slice(0, 10), // Latest 10 tasks
      submissions: project.submissions.slice(0, 5), // Latest 5 submissions
      meetings: project.meetings.slice(0, 5), // Latest 5 meetings
      files: project.files
    };

    return NextResponse.json(studentDetail);
  } catch (error) {
    console.error('Error fetching student details:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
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

    const body = await request.json();
    const { action, data } = body;

    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    // Verify the project belongs to this lecturer
    const project = await prisma.project.findFirst({
      where: {
        id: params.id,
        lecturerId: lecturer.id
      }
    });

    if (!project) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    switch (action) {
      case 'update_project':
        await prisma.project.update({
          where: { id: params.id },
          data: {
            title: data.title,
            description: data.description,
            status: data.status,
            endDate: data.endDate ? new Date(data.endDate) : undefined
          }
        });
        return NextResponse.json({ message: 'Project updated successfully' });

      case 'add_note':
        // This would typically be stored in a notes table
        // For now, we'll use the project metadata field
        const currentMetadata = project.metadata as any || {};
        const notes = currentMetadata.notes || [];
        notes.push({
          id: Date.now().toString(),
          content: data.note,
          createdAt: new Date().toISOString(),
          createdBy: session.user.id
        });

        await prisma.project.update({
          where: { id: params.id },
          data: {
            metadata: {
              ...currentMetadata,
              notes
            }
          }
        });
        return NextResponse.json({ message: 'Note added successfully' });

      case 'schedule_meeting':
        await prisma.meeting.create({
          data: {
            organizerId: session.user.id,
            projectId: params.id,
            title: data.title,
            description: data.description,
            scheduledAt: new Date(data.scheduledAt),
            duration: data.duration || 60
          }
        });
        return NextResponse.json({ message: 'Meeting scheduled successfully' });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error updating student:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}