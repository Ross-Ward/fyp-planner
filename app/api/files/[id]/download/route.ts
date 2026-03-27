import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { readFile } from 'fs/promises';
import { join } from 'path';

export async function GET(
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
    const canDownload = 
      session.user.role === 'ADMIN' ||
      file.isPublic ||
      file.uploaderId === session.user.id ||
      (session.user.role === 'STUDENT' && file.project.studentId === session.user.student?.id) ||
      (session.user.role === 'LECTURER' && file.project.lecturerId === session.user.lecturer?.id);

    if (!canDownload) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Read file from filesystem
    const filePath = join(process.cwd(), file.path);
    const fileBuffer = await readFile(filePath);

    // Return file with appropriate headers
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `attachment; filename="${file.originalName}"`,
        'Content-Length': file.size.toString(),
      },
    });
  } catch (error) {
    console.error('Error downloading file:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}