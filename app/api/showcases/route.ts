import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PresentationShowcaseService } from '@/lib/presentation-showcase';
import { z } from 'zod';

const createShowcaseSchema = z.object({
  projectId: z.string().min(1, 'Project ID is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  tags: z.array(z.string()).optional(),
  mediaUrls: z.array(z.string()).optional(),
  demoUrl: z.string().optional(),
  repoUrl: z.string().optional(),
  isPublic: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createShowcaseSchema.parse(body);

    const showcase = await PresentationShowcaseService.createProjectShowcase(validatedData);
    return NextResponse.json(showcase);
  } catch (error) {
    console.error('Error creating project showcase:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create showcase' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || undefined;
    const isPublic = searchParams.get('public') === 'true' ? true : undefined;
    const isFeatured = searchParams.get('featured') === 'true' ? true : undefined;
    const search = searchParams.get('search') || undefined;

    const showcases = await PresentationShowcaseService.getProjectShowcases({
      category,
      isPublic,
      isFeatured,
      search,
    });

    return NextResponse.json(showcases);
  } catch (error) {
    console.error('Error fetching project showcases:', error);
    return NextResponse.json(
      { error: 'Failed to fetch showcases' },
      { status: 500 }
    );
  }
}