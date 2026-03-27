import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createCollectionSchema = z.object({
  name: z.string().min(1, 'Collection name is required'),
  description: z.string().optional(),
  isPublic: z.boolean().default(false),
  tags: z.array(z.string()).optional(),
  citationIds: z.array(z.string()).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const includeShared = searchParams.get('includeShared') === 'true';

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    // Verify user has access to the project
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { studentId: session.user.id },
          { lecturerId: session.user.id },
        ],
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found or access denied' }, { status: 404 });
    }

    // Get user's own collections
    const ownCollections = await prisma.citationCollection.findMany({
      where: {
        projectId,
        createdById: session.user.id,
      },
      include: {
        citations: {
          include: {
            citation: true,
          },
        },
        collaborators: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let sharedCollections: any[] = [];
    if (includeShared) {
      // Get collections shared with the user
      sharedCollections = await prisma.citationCollection.findMany({
        where: {
          projectId,
          OR: [
            { isPublic: true },
            {
              collaborators: {
                some: {
                  userId: session.user.id,
                },
              },
            },
          ],
          NOT: {
            createdById: session.user.id,
          },
        },
        include: {
          citations: {
            include: {
              citation: true,
            },
          },
          collaborators: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return NextResponse.json({
      ownCollections,
      sharedCollections,
    });
  } catch (error) {
    console.error('Error fetching citation collections:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { projectId, ...validatedData } = createCollectionSchema.extend({
      projectId: z.string(),
    }).parse({ ...body, projectId: body.projectId });

    // Verify user has access to the project
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { studentId: session.user.id },
          { lecturerId: session.user.id },
        ],
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found or access denied' }, { status: 404 });
    }

    // Create the collection
    const collection = await prisma.citationCollection.create({
      data: {
        ...validatedData,
        projectId,
        createdById: session.user.id,
      },
      include: {
        citations: {
          include: {
            citation: true,
          },
        },
        collaborators: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Add citations to the collection if provided
    if (validatedData.citationIds && validatedData.citationIds.length > 0) {
      await prisma.citationInCollection.createMany({
        data: validatedData.citationIds.map(citationId => ({
          collectionId: collection.id,
          citationId,
        })),
      });

      // Fetch the updated collection with citations
      const updatedCollection = await prisma.citationCollection.findUnique({
        where: { id: collection.id },
        include: {
          citations: {
            include: {
              citation: true,
            },
          },
          collaborators: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      return NextResponse.json({ collection: updatedCollection }, { status: 201 });
    }

    return NextResponse.json({ collection }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error creating citation collection:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}