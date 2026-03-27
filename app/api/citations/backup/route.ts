import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const backupSchema = z.object({
  projectId: z.string(),
  includeAnnotations: z.boolean().default(true),
  includeCollections: z.boolean().default(true),
  format: z.enum(['json', 'zip']).default('json'),
});

const restoreSchema = z.object({
  projectId: z.string(),
  data: z.object({
    citations: z.array(z.any()),
    collections: z.array(z.any()).optional(),
    annotations: z.array(z.any()).optional(),
  }),
  mergeStrategy: z.enum(['replace', 'merge', 'skip_duplicates']).default('skip_duplicates'),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const includeAnnotations = searchParams.get('includeAnnotations') !== 'false';
    const includeCollections = searchParams.get('includeCollections') !== 'false';
    const format = searchParams.get('format') || 'json';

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

    // Get citations
    const citations = await prisma.citation.findMany({
      where: { projectId },
      include: includeAnnotations ? {
        annotations: {
          where: {
            OR: [
              { userId: session.user.id },
              { isPrivate: false },
            ],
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
        },
      } : undefined,
      orderBy: { createdAt: 'desc' },
    });

    let collections: any[] = [];
    if (includeCollections) {
      collections = await prisma.citationCollection.findMany({
        where: {
          projectId,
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

    const backupData = {
      metadata: {
        projectId,
        projectTitle: project.title,
        exportedAt: new Date().toISOString(),
        exportedBy: {
          id: session.user.id,
          email: session.user.email,
        },
        version: '1.0',
        includeAnnotations,
        includeCollections,
      },
      citations,
      collections: includeCollections ? collections : undefined,
      statistics: {
        totalCitations: citations.length,
        totalCollections: collections.length,
        totalAnnotations: citations.reduce((sum, c) => sum + (c.annotations?.length || 0), 0),
      },
    };

    if (format === 'zip') {
      // For ZIP format, we would need to implement compression
      // For now, return JSON with appropriate headers
      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      headers.set('Content-Disposition', `attachment; filename="citations-backup-${projectId}-${new Date().toISOString().split('T')[0]}.json"`);
      
      return new NextResponse(JSON.stringify(backupData, null, 2), { headers });
    }

    return NextResponse.json(backupData);
  } catch (error) {
    console.error('Error creating backup:', error);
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
    const { projectId, data, mergeStrategy } = restoreSchema.parse(body);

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

    const results = {
      citations: { created: 0, updated: 0, skipped: 0 },
      collections: { created: 0, updated: 0, skipped: 0 },
      annotations: { created: 0, updated: 0, skipped: 0 },
    };

    // Restore citations
    for (const citationData of data.citations) {
      try {
        // Check for existing citation
        const existingCitation = await prisma.citation.findFirst({
          where: {
            projectId,
            OR: [
              { doi: citationData.doi },
              {
                AND: [
                  { title: citationData.title },
                  { year: citationData.year },
                ],
              },
            ],
          },
        });

        if (existingCitation) {
          if (mergeStrategy === 'skip_duplicates') {
            results.citations.skipped++;
            continue;
          } else if (mergeStrategy === 'replace') {
            await prisma.citation.update({
              where: { id: existingCitation.id },
              data: {
                title: citationData.title,
                authors: citationData.authors,
                publication: citationData.publication,
                year: citationData.year,
                doi: citationData.doi,
                url: citationData.url,
                citationType: citationData.citationType,
                citationStyle: citationData.citationStyle,
                notes: citationData.notes,
                tags: citationData.tags,
                volume: citationData.volume,
                issue: citationData.issue,
                pages: citationData.pages,
                publisher: citationData.publisher,
                location: citationData.location,
              },
            });
            results.citations.updated++;
          }
        } else {
          // Create new citation
          const newCitation = await prisma.citation.create({
            data: {
              projectId,
              title: citationData.title,
              authors: citationData.authors,
              publication: citationData.publication,
              year: citationData.year,
              doi: citationData.doi,
              url: citationData.url,
              citationType: citationData.citationType,
              citationStyle: citationData.citationStyle,
              notes: citationData.notes,
              tags: citationData.tags,
              volume: citationData.volume,
              issue: citationData.issue,
              pages: citationData.pages,
              publisher: citationData.publisher,
              location: citationData.location,
            },
          });

          // Restore annotations if included
          if (citationData.annotations && Array.isArray(citationData.annotations)) {
            for (const annotationData of citationData.annotations) {
              try {
                await prisma.citationAnnotation.create({
                  data: {
                    citationId: newCitation.id,
                    userId: session.user.id, // Assign to current user
                    content: annotationData.content,
                    isPrivate: annotationData.isPrivate,
                  },
                });
                results.annotations.created++;
              } catch (error) {
                console.error('Error restoring annotation:', error);
              }
            }
          }

          results.citations.created++;
        }
      } catch (error) {
        console.error('Error restoring citation:', error);
        results.citations.skipped++;
      }
    }

    // Restore collections if included
    if (data.collections && Array.isArray(data.collections)) {
      for (const collectionData of data.collections) {
        try {
          // Check for existing collection
          const existingCollection = await prisma.citationCollection.findFirst({
            where: {
              projectId,
              name: collectionData.name,
              createdById: session.user.id,
            },
          });

          if (existingCollection) {
            if (mergeStrategy === 'skip_duplicates') {
              results.collections.skipped++;
              continue;
            }
          }

          // Create new collection
          const newCollection = await prisma.citationCollection.create({
            data: {
              projectId,
              createdById: session.user.id,
              name: collectionData.name,
              description: collectionData.description,
              isPublic: collectionData.isPublic || false,
              tags: collectionData.tags,
            },
          });

          results.collections.created++;
        } catch (error) {
          console.error('Error restoring collection:', error);
          results.collections.skipped++;
        }
      }
    }

    return NextResponse.json({
      message: 'Backup restored successfully',
      results,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error restoring backup:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Sync endpoint for real-time synchronization
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const lastSync = searchParams.get('lastSync');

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

    const syncDate = lastSync ? new Date(lastSync) : new Date(0);

    // Get changes since last sync
    const [updatedCitations, updatedCollections, updatedAnnotations] = await Promise.all([
      prisma.citation.findMany({
        where: {
          projectId,
          updatedAt: { gt: syncDate },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.citationCollection.findMany({
        where: {
          projectId,
          updatedAt: { gt: syncDate },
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
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.citationAnnotation.findMany({
        where: {
          updatedAt: { gt: syncDate },
          citation: {
            projectId,
          },
          OR: [
            { userId: session.user.id },
            { isPrivate: false },
          ],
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
          citation: {
            select: {
              id: true,
              title: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    return NextResponse.json({
      lastSync: new Date().toISOString(),
      changes: {
        citations: updatedCitations,
        collections: updatedCollections,
        annotations: updatedAnnotations,
      },
      hasChanges: updatedCitations.length > 0 || updatedCollections.length > 0 || updatedAnnotations.length > 0,
    });
  } catch (error) {
    console.error('Error syncing data:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}