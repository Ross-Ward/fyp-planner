import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'
import { createHash } from 'crypto'

const execAsync = promisify(exec)

export interface BackupConfig {
  id: string
  name: string
  type: 'full' | 'incremental'
  frequency: 'daily' | 'weekly' | 'monthly'
  time: string
  enabled: boolean
  retention: number
  nextRun: Date
  createdAt: Date
  updatedAt: Date
}

export interface BackupRecord {
  id: string
  timestamp: Date
  type: 'full' | 'incremental'
  status: 'success' | 'failed' | 'in_progress'
  size: number
  duration: number
  scheduleName?: string
  errorMessage?: string
  filePath?: string
  checksum?: string
  createdAt: Date
}

export class BackupService {
  private backupDir: string
  private tempDir: string

  constructor() {
    this.backupDir = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups')
    this.tempDir = path.join(this.backupDir, 'temp')
  }

  async initialize() {
    // Ensure backup directories exist
    await fs.mkdir(this.backupDir, { recursive: true })
    await fs.mkdir(this.tempDir, { recursive: true })
  }

  async createBackup(type: 'full' | 'incremental', scheduleName?: string): Promise<string> {
    const backupId = this.generateBackupId()
    const startTime = Date.now()

    try {
      // Create backup record
      await prisma.backupRecord.create({
        data: {
          id: backupId,
          type,
          status: 'in_progress',
          scheduleName,
          timestamp: new Date(),
          size: 0,
          duration: 0
        }
      })

      // Perform database backup
      const dbBackupPath = await this.backupDatabase(backupId)
      
      // Perform file backup
      const fileBackupPath = await this.backupFiles(backupId, type)
      
      // Create combined archive
      const archivePath = await this.createArchive(backupId, dbBackupPath, fileBackupPath)
      
      // Calculate file size and checksum
      const stats = await fs.stat(archivePath)
      const checksum = await this.calculateChecksum(archivePath)
      
      const duration = Date.now() - startTime

      // Update backup record
      await prisma.backupRecord.update({
        where: { id: backupId },
        data: {
          status: 'success',
          size: stats.size,
          duration,
          filePath: archivePath,
          checksum
        }
      })

      // Clean up temporary files
      await this.cleanupTempFiles([dbBackupPath, fileBackupPath])

      return backupId
    } catch (error) {
      console.error('Backup failed:', error)
      
      // Update backup record with error
      await prisma.backupRecord.update({
        where: { id: backupId },
        data: {
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime
        }
      })

      throw error
    }
  }

  private async backupDatabase(backupId: string): Promise<string> {
    const dbUrl = process.env.DATABASE_URL
    if (!dbUrl) {
      throw new Error('DATABASE_URL not configured')
    }

    const outputPath = path.join(this.tempDir, `${backupId}_database.sql`)
    
    // Extract database connection details
    const url = new URL(dbUrl)
    const host = url.hostname
    const port = url.port || '5432'
    const database = url.pathname.slice(1)
    const username = url.username
    const password = url.password

    // Use pg_dump for PostgreSQL backup
    const command = `PGPASSWORD="${password}" pg_dump -h ${host} -p ${port} -U ${username} -d ${database} -f "${outputPath}"`
    
    await execAsync(command)
    
    return outputPath
  }

  private async backupFiles(backupId: string, type: 'full' | 'incremental'): Promise<string> {
    const outputPath = path.join(this.tempDir, `${backupId}_files.tar`)
    
    // Define directories to backup
    const backupPaths = [
      'uploads',
      'public/uploads',
      '.env.local',
      'prisma/schema.prisma'
    ].filter(async (p) => {
      try {
        await fs.access(p)
        return true
      } catch {
        return false
      }
    })

    if (type === 'incremental') {
      // For incremental backup, only backup files modified in last 24 hours
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
      const command = `tar -cf "${outputPath}" --newer-mtime="${yesterday.toISOString()}" ${backupPaths.join(' ')}`
      await execAsync(command)
    } else {
      // Full backup
      const command = `tar -cf "${outputPath}" ${backupPaths.join(' ')}`
      await execAsync(command)
    }

    return outputPath
  }

  private async createArchive(backupId: string, dbPath: string, filePath: string): Promise<string> {
    const archivePath = path.join(this.backupDir, `${backupId}.tar.gz`)
    const command = `tar -czf "${archivePath}" -C "${this.tempDir}" "${path.basename(dbPath)}" "${path.basename(filePath)}"`
    
    await execAsync(command)
    
    return archivePath
  }

  private async calculateChecksum(filePath: string): Promise<string> {
    const fileBuffer = await fs.readFile(filePath)
    return createHash('sha256').update(fileBuffer).digest('hex')
  }

  private async cleanupTempFiles(files: string[]) {
    for (const file of files) {
      try {
        await fs.unlink(file)
      } catch (error) {
        console.warn(`Failed to cleanup temp file ${file}:`, error)
      }
    }
  }

  private generateBackupId(): string {
    return `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  async getBackupOverview() {
    const [lastBackup, nextScheduled, backupStats] = await Promise.all([
      this.getLastBackup(),
      this.getNextScheduledBackup(),
      this.getBackupStatistics()
    ])

    const storageUsage = await this.getStorageUsage()
    const currentBackup = await this.getCurrentBackup()

    return {
      lastBackup,
      nextScheduled,
      storage: storageUsage,
      statistics: backupStats,
      currentBackup
    }
  }

  private async getLastBackup() {
    try {
      const backup = await prisma.backupRecord.findFirst({
        orderBy: { timestamp: 'desc' }
      })

      if (!backup) {
        return null
      }

      return {
        timestamp: backup.timestamp.toISOString(),
        status: backup.status,
        size: this.formatBytes(backup.size),
        duration: this.formatDuration(backup.duration),
        type: backup.type
      }
    } catch (error) {
      console.warn('Database not available, returning null for last backup')
      return null
    }
  }

  private async getNextScheduledBackup() {
    try {
      const schedule = await prisma.backupSchedule.findFirst({
        where: { enabled: true },
        orderBy: { nextRun: 'asc' }
      })

      if (!schedule) {
        return null
      }

      return {
        timestamp: schedule.nextRun.toISOString(),
        type: schedule.type
      }
    } catch (error) {
      console.warn('Database not available, returning null for next scheduled backup')
      return null
    }
  }

  private async getBackupStatistics() {
    try {
      const stats = await prisma.backupRecord.aggregate({
        _count: { id: true },
        _avg: { size: true, duration: true }
      })

      const successCount = await prisma.backupRecord.count({
        where: { status: 'success' }
      })

      const successRate = stats._count.id > 0 ? Math.round((successCount / stats._count.id) * 100) : 0

      return {
        totalBackups: stats._count.id,
        successRate,
        avgSize: this.formatBytes(stats._avg.size || 0),
        avgDuration: this.formatDuration(stats._avg.duration || 0)
      }
    } catch (error) {
      console.warn('Database not available, returning default backup statistics')
      return {
        totalBackups: 0,
        successRate: 0,
        avgSize: '0 B',
        avgDuration: '0s'
      }
    }
  }

  private async getStorageUsage() {
    try {
      const files = await fs.readdir(this.backupDir)
      let totalSize = 0

      for (const file of files) {
        if (file.endsWith('.tar.gz')) {
          const stats = await fs.stat(path.join(this.backupDir, file))
          totalSize += stats.size
        }
      }

      // Assume 100GB total storage for now
      const totalStorage = 100 * 1024 * 1024 * 1024
      const percentage = Math.round((totalSize / totalStorage) * 100)

      return {
        used: this.formatBytes(totalSize),
        total: this.formatBytes(totalStorage),
        percentage
      }
    } catch (error) {
      return {
        used: '0 B',
        total: '100 GB',
        percentage: 0
      }
    }
  }

  private async getCurrentBackup() {
    try {
      const backup = await prisma.backupRecord.findFirst({
        where: { status: 'in_progress' },
        orderBy: { timestamp: 'desc' }
      })

      if (!backup) {
        return null
      }

      // Mock progress calculation
      const elapsed = Date.now() - backup.timestamp.getTime()
      const estimatedTotal = 5 * 60 * 1000 // 5 minutes
      const progress = Math.min(Math.round((elapsed / estimatedTotal) * 100), 95)

      return {
        progress,
        stage: progress < 30 ? 'Backing up database' : progress < 70 ? 'Backing up files' : 'Creating archive',
        startedAt: backup.timestamp.toISOString()
      }
    } catch (error) {
      console.warn('Database not available, returning null for current backup')
      return null
    }
  }

  async restoreFromBackup(backupId: string, options: {
    targetEnvironment: string
    includeFiles: boolean
    includeDatabase: boolean
    customPath?: string
  }) {
    const backup = await prisma.backupRecord.findUnique({
      where: { id: backupId }
    })

    if (!backup || !backup.filePath) {
      throw new Error('Backup not found or file path missing')
    }

    const restoreDir = options.customPath || path.join(this.tempDir, `restore_${backupId}`)
    await fs.mkdir(restoreDir, { recursive: true })

    try {
      // Extract backup archive
      await execAsync(`tar -xzf "${backup.filePath}" -C "${restoreDir}"`)

      if (options.includeDatabase) {
        await this.restoreDatabase(path.join(restoreDir, `${backupId}_database.sql`))
      }

      if (options.includeFiles) {
        await this.restoreFiles(path.join(restoreDir, `${backupId}_files.tar`))
      }

      return { success: true, message: 'Restore completed successfully' }
    } catch (error) {
      throw new Error(`Restore failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      // Cleanup restore directory
      await execAsync(`rm -rf "${restoreDir}"`).catch(() => {})
    }
  }

  private async restoreDatabase(sqlFilePath: string) {
    const dbUrl = process.env.DATABASE_URL
    if (!dbUrl) {
      throw new Error('DATABASE_URL not configured')
    }

    const url = new URL(dbUrl)
    const host = url.hostname
    const port = url.port || '5432'
    const database = url.pathname.slice(1)
    const username = url.username
    const password = url.password

    const command = `PGPASSWORD="${password}" psql -h ${host} -p ${port} -U ${username} -d ${database} -f "${sqlFilePath}"`
    await execAsync(command)
  }

  private async restoreFiles(tarFilePath: string) {
    const command = `tar -xf "${tarFilePath}" -C "${process.cwd()}"`
    await execAsync(command)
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

export const backupService = new BackupService()