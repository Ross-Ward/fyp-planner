import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { backupService } from '@/lib/backup/backup-service'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { type = 'full' } = body

    if (!['full', 'incremental'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid backup type' },
        { status: 400 }
      )
    }

    // Start backup asynchronously
    const backupId = await backupService.createBackup(type, 'Manual Backup')
    
    return NextResponse.json({ 
      success: true, 
      backupId,
      message: 'Backup started successfully' 
    })
  } catch (error) {
    console.error('Failed to start backup:', error)
    return NextResponse.json(
      { error: 'Failed to start backup' },
      { status: 500 }
    )
  }
}