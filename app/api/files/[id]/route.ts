import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { unlink } from 'fs/promises';
import { join } from 'path';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const fileId = params.id;

    // Get file details
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: {
        project: true,
      },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Check permissions
    const canDelete = 
      session.user.role === 'ADMIN' ||
      file.uploaderId === session.user.id ||
      (session.user.role === 'STUDENT' && file.project.studentId === session.user.student?.id) ||
      (session.user.role === 'LECTURER' && file.project.lecturerId === session.user.lecturer?.id);

    if (!canDelete) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Delete file from filesystem
    try {
      const filePath = join(process.cwd(), file.path);
      await unlink(filePath);
    } catch (error) {
      console.error('Error deleting file from filesystem:', error);
      // Continue with database deletion even if file deletion fails
    }

    // Delete file record from database
    await prisma.file.delete({
      where: { id: fileId },
    });

    return NextResponse.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Error deleting file:', error);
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
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const fileId = params.id;
    const body = await request.json();
    const { metadata, tags, isPublic } = body;

    // Get file details
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: {
        project: true,
      },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Check permissions
    const canUpdate = 
      session.user.role === 'ADMIN' ||
      file.uploaderId === session.user.id ||
      (session.user.role === 'STUDENT' && file.project.studentId === session.user.student?.id) ||
      (session.user.role === 'LECTURER' && file.project.lecturerId === session.user.lecturer?.id);

    if (!canUpdate) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Update file metadata
    const updatedFile = await prisma.file.update({
      where: { id: fileId },
      data: {
        metadata: metadata || file.metadata,
        tags: tags || file.tags,
        isPublic: isPublic !== undefined ? isPublic : file.isPublic,
      },
      include: {
        uploader: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return NextResponse.json(updatedFile);
  } catch (error) {
    console.error('Error updating file:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}