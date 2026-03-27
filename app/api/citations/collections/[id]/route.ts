import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateCollectionSchema = z.object({
  name: z.string().min(1, 'Collection name is required').optional(),
  description: z.string().optional(),
  isPublic: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const collection = await prisma.citationCollection.findFirst({
      where: {
        id: params.id,
        OR: [
          { createdById: session.user.id },
          { isPublic: true },
          {
            collaborators: {
              some: {
                userId: session.user.id,
              },
            },
          },
        ],
      },
      include: {
        citations: {
          include: {
            citation: true,
          },
          orderBy: { addedAt: 'desc' },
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
        project: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or access denied' }, { status: 404 });
    }

    return NextResponse.json({ collection });
  } catch (error) {
    console.error('Error fetching citation collection:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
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

    const body = await request.json();
    const validatedData = updateCollectionSchema.parse(body);

    // Check if user has permission to edit the collection
    const existingCollection = await prisma.citationCollection.findFirst({
      where: {
        id: params.id,
        OR: [
          { createdById: session.user.id },
          {
            collaborators: {
              some: {
                userId: session.user.id,
                permission: { in: ['write', 'admin'] },
              },
            },
          },
        ],
      },
    });

    if (!existingCollection) {
      return NextResponse.json({ error: 'Collection not found or insufficient permissions' }, { status: 404 });
    }

    const collection = await prisma.citationCollection.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        citations: {
          include: {
            citation: true,
          },
          orderBy: { addedAt: 'desc' },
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

    return NextResponse.json({ collection });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error updating citation collection:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is the owner of the collection
    const existingCollection = await prisma.citationCollection.findFirst({
      where: {
        id: params.id,
        createdById: session.user.id,
      },
    });

    if (!existingCollection) {
      return NextResponse.json({ error: 'Collection not found or insufficient permissions' }, { status: 404 });
    }

    await prisma.citationCollection.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: 'Collection deleted successfully' });
  } catch (error) {
    console.error('Error deleting citation collection:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}