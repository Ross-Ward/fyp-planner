// This module handles application startup initialization
import { initializeBackupSystem } from './backup/init'

let startupComplete = false

export async function initializeApplication() {
  if (startupComplete) {
    return
  }

  try {
    console.log('Starting application initialization...')

    // Initialize backup and recovery system
    if (process.env.NODE_ENV === 'production' || process.env.ENABLE_BACKUP_SYSTEM === 'true') {
      await initializeBackupSystem()
    }

    // Add other initialization tasks here as needed
    // e.g., cache warming, external service connections, etc.

    startupComplete = true
    console.log('Application initialization completed successfully')
  } catch (error) {
    console.error('Application initialization failed:', error)
    // Don't throw error to prevent app from crashing
    // Log the error and continue with degraded functionality
  }
}

// Initialize on module load for server-side
if (typeof window === 'undefined') {
  initializeApplication()
}