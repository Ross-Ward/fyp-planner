import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { backupScheduler } from '@/lib/backup/backup-scheduler'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || undefined
    const type = searchParams.get('type') || undefined
    const search = searchParams.get('search') || undefined
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const backups = await backupScheduler.getBackupHistory({
      status,
      type,
      search,
      limit,
      offset
    })
    
    return NextResponse.json({ backups })
  } catch (error) {
    console.error('Failed to get backup history:', error)
    return NextResponse.json(
      { error: 'Failed to get backup history' },
      { status: 500 }
    )
  }
}