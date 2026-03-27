import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const addCollaboratorSchema = z.object({
  email: z.string().email('Valid email is required'),
  permission: z.enum(['read', 'write', 'admin']).default('read'),
});

const updateCollaboratorSchema = z.object({
  permission: z.enum(['read', 'write', 'admin']),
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

    // Check if user has access to the collection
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

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or access denied' }, { status: 404 });
    }

    return NextResponse.json({ collaborators: collection.collaborators });
  } catch (error) {
    console.error('Error fetching collaborators:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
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

    const body = await request.json();
    const { email, permission } = addCollaboratorSchema.parse(body);

    // Check if user is the owner or has admin permission
    const collection = await prisma.citationCollection.findFirst({
      where: {
        id: params.id,
        OR: [
          { createdById: session.user.id },
          {
            collaborators: {
              some: {
                userId: session.user.id,
                permission: 'admin',
              },
            },
          },
        ],
      },
    });

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or insufficient permissions' }, { status: 404 });
    }

    // Find the user to add as collaborator
    const userToAdd = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
      },
    });

    if (!userToAdd) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if user is already a collaborator
    const existingCollaborator = await prisma.collectionCollaborator.findUnique({
      where: {
        collectionId_userId: {
          collectionId: params.id,
          userId: userToAdd.id,
        },
      },
    });

    if (existingCollaborator) {
      return NextResponse.json({ error: 'User is already a collaborator' }, { status: 409 });
    }

    // Add collaborator
    const collaborator = await prisma.collectionCollaborator.create({
      data: {
        collectionId: params.id,
        userId: userToAdd.id,
        permission,
        acceptedAt: new Date(), // Auto-accept for now
      },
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
    });

    return NextResponse.json({ collaborator }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error adding collaborator:', error);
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
    const { userId, permission } = updateCollaboratorSchema.extend({
      userId: z.string(),
    }).parse(body);

    // Check if user is the owner or has admin permission
    const collection = await prisma.citationCollection.findFirst({
      where: {
        id: params.id,
        OR: [
          { createdById: session.user.id },
          {
            collaborators: {
              some: {
                userId: session.user.id,
                permission: 'admin',
              },
            },
          },
        ],
      },
    });

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or insufficient permissions' }, { status: 404 });
    }

    // Update collaborator permission
    const collaborator = await prisma.collectionCollaborator.update({
      where: {
        collectionId_userId: {
          collectionId: params.id,
          userId,
        },
      },
      data: { permission },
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
    });

    return NextResponse.json({ collaborator });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error updating collaborator:', error);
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

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Check if user is the owner or has admin permission
    const collection = await prisma.citationCollection.findFirst({
      where: {
        id: params.id,
        OR: [
          { createdById: session.user.id },
          {
            collaborators: {
              some: {
                userId: session.user.id,
                permission: 'admin',
              },
            },
          },
        ],
      },
    });

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or insufficient permissions' }, { status: 404 });
    }

    // Remove collaborator
    await prisma.collectionCollaborator.delete({
      where: {
        collectionId_userId: {
          collectionId: params.id,
          userId,
        },
      },
    });

    return NextResponse.json({ message: 'Collaborator removed successfully' });
  } catch (error) {
    console.error('Error removing collaborator:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}