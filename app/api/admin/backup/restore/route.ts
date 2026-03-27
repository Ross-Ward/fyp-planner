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
    const { backupId, options } = body

    if (!backupId) {
      return NextResponse.json(
        { error: 'Backup ID is required' },
        { status: 400 }
      )
    }

    const defaultOptions = {
      targetEnvironment: 'staging',
      includeFiles: true,
      includeDatabase: true,
      customPath: undefined
    }

    const restoreOptions = { ...defaultOptions, ...options }

    // Validate target environment
    const validEnvironments = ['development', 'staging', 'production']
    if (!validEnvironments.includes(restoreOptions.targetEnvironment)) {
      return NextResponse.json(
        { error: 'Invalid target environment' },
        { status: 400 }
      )
    }

    // Start restore process (this would typically be a background job)
    const result = await backupService.restoreFromBackup(backupId, restoreOptions)
    
    return NextResponse.json({
      success: true,
      message: 'System restore completed successfully',
      result
    })
  } catch (error) {
    console.error('Failed to restore system:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to restore system' },
      { status: 500 }
    )
  }
}