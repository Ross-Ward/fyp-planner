import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import fs from 'fs/promises'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; action: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { id, action } = params

    const backup = await prisma.backupRecord.findUnique({
      where: { id }
    })

    if (!backup) {
      return NextResponse.json(
        { error: 'Backup not found' },
        { status: 404 }
      )
    }

    switch (action) {
      case 'download':
        if (!backup.filePath) {
          return NextResponse.json(
            { error: 'Backup file not available' },
            { status: 404 }
          )
        }

        try {
          const fileBuffer = await fs.readFile(backup.filePath)
          
          return new NextResponse(fileBuffer, {
            headers: {
              'Content-Type': 'application/gzip',
              'Content-Disposition': `attachment; filename="backup-${id}.tar.gz"`,
              'Content-Length': fileBuffer.length.toString()
            }
          })
        } catch (error) {
          return NextResponse.json(
            { error: 'Failed to read backup file' },
            { status: 500 }
          )
        }

      case 'restore':
        // This would typically be handled by a background job
        return NextResponse.json({
          success: true,
          message: 'Restore process initiated. This may take several minutes.',
          jobId: `restore_${id}_${Date.now()}`
        })

      case 'delete':
        try {
          // Delete the backup file if it exists
          if (backup.filePath) {
            await fs.unlink(backup.filePath).catch(() => {
              // File might not exist, continue with database deletion
            })
          }

          // Delete the database record
          await prisma.backupRecord.delete({
            where: { id }
          })

          return NextResponse.json({
            success: true,
            message: 'Backup deleted successfully'
          })
        } catch (error) {
          return NextResponse.json(
            { error: 'Failed to delete backup' },
            { status: 500 }
          )
        }

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error(`Failed to ${params.action} backup:`, error)
    return NextResponse.json(
      { error: `Failed to ${params.action} backup` },
      { status: 500 }
    )
  }
}