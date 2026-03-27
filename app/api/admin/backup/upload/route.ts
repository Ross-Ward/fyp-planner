import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('backup') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No backup file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = ['.tar.gz', '.zip', '.sql']
    const fileExtension = path.extname(file.name).toLowerCase()
    const isValidType = allowedTypes.some(type => file.name.toLowerCase().endsWith(type))

    if (!isValidType) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed types: .tar.gz, .zip, .sql' },
        { status: 400 }
      )
    }

    // Create backup directory if it doesn't exist
    const backupDir = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups')
    await mkdir(backupDir, { recursive: true })

    // Generate unique filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const filename = `uploaded_${timestamp}_${file.name}`
    const filePath = path.join(backupDir, filename)

    // Save file
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filePath, buffer)

    // Create backup record
    const backupRecord = await prisma.backupRecord.create({
      data: {
        id: `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'full', // Assume uploaded backups are full backups
        status: 'success',
        size: file.size,
        duration: 0,
        scheduleName: 'Manual Upload',
        filePath,
        timestamp: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Backup file uploaded successfully',
      backupId: backupRecord.id,
      filename,
      size: file.size
    })
  } catch (error) {
    console.error('Failed to upload backup file:', error)
    return NextResponse.json(
      { error: 'Failed to upload backup file' },
      { status: 500 }
    )
  }
}