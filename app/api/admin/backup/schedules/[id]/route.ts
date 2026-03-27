import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { backupScheduler } from '@/lib/backup/backup-scheduler'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { name, type, frequency, time, retention, enabled } = body

    const updates: any = {}
    if (name !== undefined) updates.name = name
    if (type !== undefined) {
      if (!['full', 'incremental'].includes(type)) {
        return NextResponse.json(
          { error: 'Invalid backup type' },
          { status: 400 }
        )
      }
      updates.type = type
    }
    if (frequency !== undefined) {
      if (!['daily', 'weekly', 'monthly'].includes(frequency)) {
        return NextResponse.json(
          { error: 'Invalid frequency' },
          { status: 400 }
        )
      }
      updates.frequency = frequency
    }
    if (time !== undefined) updates.time = time
    if (retention !== undefined) updates.retention = retention
    if (enabled !== undefined) updates.enabled = enabled

    const schedule = await backupScheduler.updateSchedule(params.id, updates)
    
    return NextResponse.json({ 
      success: true, 
      schedule,
      message: 'Backup schedule updated successfully' 
    })
  } catch (error) {
    console.error('Failed to update backup schedule:', error)
    return NextResponse.json(
      { error: 'Failed to update backup schedule' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    await backupScheduler.deleteSchedule(params.id)
    
    return NextResponse.json({ 
      success: true,
      message: 'Backup schedule deleted successfully' 
    })
  } catch (error) {
    console.error('Failed to delete backup schedule:', error)
    return NextResponse.json(
      { error: 'Failed to delete backup schedule' },
      { status: 500 }
    )
  }
}