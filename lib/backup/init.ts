import { backupScheduler } from './backup-scheduler'
import { migrationService } from './migration-service'
import { disasterRecoveryService } from './disaster-recovery'

let initialized = false

export async function initializeBackupSystem() {
  if (initialized) {
    return
  }

  try {
    console.log('Initializing backup and recovery system...')

    // Initialize all services
    await Promise.all([
      backupScheduler.initialize(),
      migrationService.initialize(),
      disasterRecoveryService.initialize()
    ])

    console.log('Backup and recovery system initialized successfully')
    initialized = true
  } catch (error) {
    console.error('Failed to initialize backup system:', error)
    throw error
  }
}

// Auto-initialize in production
if (process.env.NODE_ENV === 'production') {
  initializeBackupSystem().catch(console.error)
}