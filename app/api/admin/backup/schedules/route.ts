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

    const schedules = await backupScheduler.getSchedules()
    
    return NextResponse.json({ schedules })
  } catch (error) {
    console.error('Failed to get backup schedules:', error)
    return NextResponse.json(
      { error: 'Failed to get backup schedules' },
      { status: 500 }
    )
  }
}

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
    const { name, type, frequency, time, retention } = body

    if (!name || !type || !frequency || !time) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!['full', 'incremental'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid backup type' },
        { status: 400 }
      )
    }

    if (!['daily', 'weekly', 'monthly'].includes(frequency)) {
      return NextResponse.json(
        { error: 'Invalid frequency' },
        { status: 400 }
      )
    }

    const schedule = await backupScheduler.createSchedule({
      name,
      type,
      frequency,
      time,
      retention: retention || 30,
      enabled: true
    })
    
    return NextResponse.json({ 
      success: true, 
      schedule,
      message: 'Backup schedule created successfully' 
    })
  } catch (error) {
    console.error('Failed to create backup schedule:', error)
    return NextResponse.json(
      { error: 'Failed to create backup schedule' },
      { status: 500 }
    )
  }
}