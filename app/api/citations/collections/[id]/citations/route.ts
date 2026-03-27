import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const addCitationsSchema = z.object({
  citationIds: z.array(z.string()).min(1, 'At least one citation ID is required'),
});

const removeCitationsSchema = z.object({
  citationIds: z.array(z.string()).min(1, 'At least one citation ID is required'),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { citationIds } = addCitationsSchema.parse(body);

    // Check if user has permission to modify the collection
    const collection = await prisma.citationCollection.findFirst({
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

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or insufficient permissions' }, { status: 404 });
    }

    // Verify all citations belong to the same project as the collection
    const citations = await prisma.citation.findMany({
      where: {
        id: { in: citationIds },
        projectId: collection.projectId,
      },
    });

    if (citations.length !== citationIds.length) {
      return NextResponse.json({ error: 'Some citations not found or belong to different project' }, { status: 400 });
    }

    // Add citations to collection (ignore duplicates)
    const citationsToAdd = citationIds.map(citationId => ({
      collectionId: params.id,
      citationId,
      addedById: session.user.id,
    }));

    await prisma.citationInCollection.createMany({
      data: citationsToAdd,
      skipDuplicates: true,
    });

    // Return updated collection
    const updatedCollection = await prisma.citationCollection.findUnique({
      where: { id: params.id },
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

    return NextResponse.json({ collection: updatedCollection });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error adding citations to collection:', error);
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

    const body = await request.json();
    const { citationIds } = removeCitationsSchema.parse(body);

    // Check if user has permission to modify the collection
    const collection = await prisma.citationCollection.findFirst({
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

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or insufficient permissions' }, { status: 404 });
    }

    // Remove citations from collection
    await prisma.citationInCollection.deleteMany({
      where: {
        collectionId: params.id,
        citationId: { in: citationIds },
      },
    });

    // Return updated collection
    const updatedCollection = await prisma.citationCollection.findUnique({
      where: { id: params.id },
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

    return NextResponse.json({ collection: updatedCollection });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error removing citations from collection:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}