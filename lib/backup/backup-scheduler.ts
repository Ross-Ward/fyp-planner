import cron from 'node-cron'
import { prisma } from '@/lib/prisma'
import { backupService } from './backup-service'

export interface ScheduleConfig {
  id: string
  name: string
  type: 'full' | 'incremental'
  frequency: 'daily' | 'weekly' | 'monthly'
  time: string
  enabled: boolean
  retention: number
  nextRun: Date
}

export class BackupScheduler {
  private scheduledTasks: Map<string, cron.ScheduledTask> = new Map()

  async initialize() {
    await backupService.initialize()
    await this.loadSchedules()
  }

  async loadSchedules() {
    try {
      const schedules = await prisma.backupSchedule.findMany({
        where: { enabled: true }
      })

      // Clear existing scheduled tasks
      this.scheduledTasks.forEach(task => task.destroy())
      this.scheduledTasks.clear()

      // Schedule active backups
      for (const schedule of schedules) {
        await this.scheduleBackup(schedule)
      }
    } catch (error) {
      console.warn('Database not available, skipping schedule loading')
      return
    }
  }

  async createSchedule(config: Omit<ScheduleConfig, 'id' | 'nextRun'>) {
    const nextRun = this.calculateNextRun(config.frequency, config.time)
    
    const schedule = await prisma.backupSchedule.create({
      data: {
        ...config,
        nextRun
      }
    })

    if (config.enabled) {
      await this.scheduleBackup(schedule)
    }

    return schedule
  }

  async updateSchedule(id: string, updates: Partial<ScheduleConfig>) {
    const schedule = await prisma.backupSchedule.update({
      where: { id },
      data: {
        ...updates,
        nextRun: updates.frequency || updates.time 
          ? this.calculateNextRun(
              updates.frequency || 'daily', 
              updates.time || '02:00'
            )
          : undefined
      }
    })

    // Reschedule if enabled
    if (schedule.enabled) {
      await this.scheduleBackup(schedule)
    } else {
      this.unscheduleBackup(id)
    }

    return schedule
  }

  async deleteSchedule(id: string) {
    this.unscheduleBackup(id)
    await prisma.backupSchedule.delete({
      where: { id }
    })
  }

  private async scheduleBackup(schedule: ScheduleConfig) {
    // Remove existing task if any
    this.unscheduleBackup(schedule.id)

    const cronExpression = this.getCronExpression(schedule.frequency, schedule.time)
    
    const task = cron.schedule(cronExpression, async () => {
      try {
        console.log(`Starting scheduled backup: ${schedule.name}`)
        
        await backupService.createBackup(schedule.type, schedule.name)
        
        // Update next run time
        const nextRun = this.calculateNextRun(schedule.frequency, schedule.time)
        await prisma.backupSchedule.update({
          where: { id: schedule.id },
          data: { nextRun }
        })

        // Clean up old backups based on retention policy
        await this.cleanupOldBackups(schedule.retention)
        
        console.log(`Completed scheduled backup: ${schedule.name}`)
      } catch (error) {
        console.error(`Scheduled backup failed: ${schedule.name}`, error)
      }
    }, {
      scheduled: true,
      timezone: process.env.TZ || 'UTC'
    })

    this.scheduledTasks.set(schedule.id, task)
  }

  private unscheduleBackup(scheduleId: string) {
    const task = this.scheduledTasks.get(scheduleId)
    if (task) {
      task.destroy()
      this.scheduledTasks.delete(scheduleId)
    }
  }

  private getCronExpression(frequency: string, time: string): string {
    const [hours, minutes] = time.split(':').map(Number)

    switch (frequency) {
      case 'daily':
        return `${minutes} ${hours} * * *`
      case 'weekly':
        return `${minutes} ${hours} * * 0` // Sunday
      case 'monthly':
        return `${minutes} ${hours} 1 * *` // First day of month
      default:
        throw new Error(`Unsupported frequency: ${frequency}`)
    }
  }

  private calculateNextRun(frequency: string, time: string): Date {
    const [hours, minutes] = time.split(':').map(Number)
    const now = new Date()
    const nextRun = new Date()

    nextRun.setHours(hours, minutes, 0, 0)

    switch (frequency) {
      case 'daily':
        if (nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 1)
        }
        break
      case 'weekly':
        nextRun.setDate(nextRun.getDate() + (7 - nextRun.getDay()))
        if (nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 7)
        }
        break
      case 'monthly':
        nextRun.setDate(1)
        nextRun.setMonth(nextRun.getMonth() + 1)
        if (nextRun <= now) {
          nextRun.setMonth(nextRun.getMonth() + 1)
        }
        break
    }

    return nextRun
  }

  private async cleanupOldBackups(retentionDays: number) {
    const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000)
    
    const oldBackups = await prisma.backupRecord.findMany({
      where: {
        timestamp: { lt: cutoffDate },
        status: 'success'
      }
    })

    for (const backup of oldBackups) {
      try {
        // Delete backup file if it exists
        if (backup.filePath) {
          const fs = await import('fs/promises')
          await fs.unlink(backup.filePath)
        }
        
        // Delete database record
        await prisma.backupRecord.delete({
          where: { id: backup.id }
        })
        
        console.log(`Cleaned up old backup: ${backup.id}`)
      } catch (error) {
        console.warn(`Failed to cleanup backup ${backup.id}:`, error)
      }
    }
  }

  async getSchedules() {
    try {
      return await prisma.backupSchedule.findMany({
        orderBy: { createdAt: 'desc' }
      })
    } catch (error) {
      console.warn('Database not available, returning empty schedules')
      return []
    }
  }

  async getBackupHistory(filters: {
    status?: string
    type?: string
    search?: string
    limit?: number
    offset?: number
  } = {}) {
    try {
      const where: any = {}
      
      if (filters.status && filters.status !== 'all') {
        where.status = filters.status
      }
      
      if (filters.type && filters.type !== 'all') {
        where.type = filters.type
      }
      
      if (filters.search) {
        where.OR = [
          { scheduleName: { contains: filters.search, mode: 'insensitive' } },
          { id: { contains: filters.search, mode: 'insensitive' } }
        ]
      }

      const backups = await prisma.backupRecord.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        take: filters.limit || 50,
        skip: filters.offset || 0
      })

      return backups.map(backup => ({
        id: backup.id,
        timestamp: backup.timestamp.toISOString(),
        type: backup.type,
        status: backup.status,
        size: this.formatBytes(backup.size),
        duration: this.formatDuration(backup.duration),
        scheduleName: backup.scheduleName,
        errorMessage: backup.errorMessage
      }))
    } catch (error) {
      console.warn('Database not available, returning empty backup history')
      return []
    }
  }

  async testBackupIntegrity(backupId: string) {
    const backup = await prisma.backupRecord.findUnique({
      where: { id: backupId }
    })

    if (!backup || !backup.filePath) {
      throw new Error('Backup not found')
    }

    try {
      const fs = await import('fs/promises')
      const crypto = await import('crypto')
      
      // Check if file exists
      await fs.access(backup.filePath)
      
      // Verify checksum if available
      if (backup.checksum) {
        const fileBuffer = await fs.readFile(backup.filePath)
        const calculatedChecksum = crypto.createHash('sha256').update(fileBuffer).digest('hex')
        
        if (calculatedChecksum !== backup.checksum) {
          throw new Error('Checksum mismatch - backup file may be corrupted')
        }
      }

      // Test archive integrity
      const { exec } = await import('child_process')
      const { promisify } = await import('util')
      const execAsync = promisify(exec)
      
      await execAsync(`tar -tzf "${backup.filePath}" > /dev/null`)
      
      return {
        id: `test_${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: 'success' as const,
        backupId,
        testType: 'integrity' as const,
        results: 'Backup integrity verified successfully'
      }
    } catch (error) {
      return {
        id: `test_${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: 'failed' as const,
        backupId,
        testType: 'integrity' as const,
        results: `Integrity test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  private formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`
    } else {
      return `${seconds}s`
    }
  }
}

export const backupScheduler = new BackupScheduler()