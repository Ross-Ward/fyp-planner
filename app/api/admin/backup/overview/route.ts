import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { backupService } from '@/lib/backup/backup-service'
import '@/lib/startup' // Initialize application on first API call

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const overview = await backupService.getBackupOverview()
    
    return NextResponse.json(overview)
  } catch (error) {
    console.error('Failed to get backup overview:', error)
    return NextResponse.json(
      { error: 'Failed to get backup overview' },
      { status: 500 }
    )
  }
}