import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

const execAsync = promisify(exec)

export interface MigrationPlan {
  id: string
  name: string
  description: string
  fromVersion: string
  toVersion: string
  steps: MigrationStep[]
  rollbackSteps: MigrationStep[]
  estimatedDuration: number
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  prerequisites: string[]
  createdAt: Date
}

export interface MigrationStep {
  id: string
  name: string
  description: string
  type: 'database' | 'files' | 'config' | 'validation'
  command?: string
  script?: string
  expectedResult?: string
  rollbackCommand?: string
  rollbackScript?: string
}

export interface MigrationExecution {
  id: string
  planId: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'rolled_back'
  startedAt: Date
  completedAt?: Date
  currentStep?: number
  totalSteps: number
  logs: MigrationLog[]
  error?: string
}

export interface MigrationLog {
  timestamp: Date
  level: 'info' | 'warn' | 'error'
  step: string
  message: string
  data?: any
}

export class MigrationService {
  private migrationDir: string
  private backupDir: string

  constructor() {
    this.migrationDir = path.join(process.cwd(), 'migrations')
    this.backupDir = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups')
  }

  async initialize() {
    await fs.mkdir(this.migrationDir, { recursive: true })
    await fs.mkdir(this.backupDir, { recursive: true })
  }

  async createMigrationPlan(plan: Omit<MigrationPlan, 'id' | 'createdAt'>): Promise<MigrationPlan> {
    const migrationPlan: MigrationPlan = {
      ...plan,
      id: `migration_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date()
    }

    // Save migration plan to file
    const planPath = path.join(this.migrationDir, `${migrationPlan.id}.json`)
    await fs.writeFile(planPath, JSON.stringify(migrationPlan, null, 2))

    return migrationPlan
  }

  async executeMigration(planId: string): Promise<MigrationExecution> {
    const plan = await this.loadMigrationPlan(planId)
    if (!plan) {
      throw new Error(`Migration plan ${planId} not found`)
    }

    const execution: MigrationExecution = {
      id: `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      planId,
      status: 'pending',
      startedAt: new Date(),
      currentStep: 0,
      totalSteps: plan.steps.length,
      logs: []
    }

    try {
      execution.status = 'running'
      this.addLog(execution, 'info', 'migration', `Starting migration: ${plan.name}`)

      // Create pre-migration backup
      this.addLog(execution, 'info', 'backup', 'Creating pre-migration backup')
      const backupId = await this.createPreMigrationBackup(planId)
      this.addLog(execution, 'info', 'backup', `Pre-migration backup created: ${backupId}`)

      // Execute migration steps
      for (let i = 0; i < plan.steps.length; i++) {
        const step = plan.steps[i]
        execution.currentStep = i + 1

        this.addLog(execution, 'info', step.id, `Executing step: ${step.name}`)

        try {
          await this.executeStep(step, execution)
          this.addLog(execution, 'info', step.id, `Step completed successfully`)
        } catch (error) {
          this.addLog(execution, 'error', step.id, `Step failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
          throw error
        }
      }

      execution.status = 'completed'
      execution.completedAt = new Date()
      this.addLog(execution, 'info', 'migration', 'Migration completed successfully')

    } catch (error) {
      execution.status = 'failed'
      execution.error = error instanceof Error ? error.message : 'Unknown error'
      execution.completedAt = new Date()
      this.addLog(execution, 'error', 'migration', `Migration failed: ${execution.error}`)

      // Attempt automatic rollback
      try {
        await this.rollbackMigration(execution, plan)
      } catch (rollbackError) {
        this.addLog(execution, 'error', 'rollback', `Rollback failed: ${rollbackError instanceof Error ? rollbackError.message : 'Unknown error'}`)
      }
    }

    // Save execution log
    await this.saveMigrationExecution(execution)

    return execution
  }

  private async executeStep(step: MigrationStep, execution: MigrationExecution) {
    switch (step.type) {
      case 'database':
        await this.executeDatabaseStep(step, execution)
        break
      case 'files':
        await this.executeFileStep(step, execution)
        break
      case 'config':
        await this.executeConfigStep(step, execution)
        break
      case 'validation':
        await this.executeValidationStep(step, execution)
        break
      default:
        throw new Error(`Unknown step type: ${step.type}`)
    }
  }

  private async executeDatabaseStep(step: MigrationStep, execution: MigrationExecution) {
    if (step.script) {
      // Execute SQL script
      const scriptPath = path.join(this.migrationDir, 'scripts', step.script)
      const dbUrl = process.env.DATABASE_URL
      if (!dbUrl) {
        throw new Error('DATABASE_URL not configured')
      }

      const url = new URL(dbUrl)
      const command = `PGPASSWORD="${url.password}" psql -h ${url.hostname} -p ${url.port || '5432'} -U ${url.username} -d ${url.pathname.slice(1)} -f "${scriptPath}"`
      
      const { stdout, stderr } = await execAsync(command)
      
      if (stderr && !stderr.includes('NOTICE')) {
        throw new Error(`Database migration failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `Database script executed: ${stdout}`)
    } else if (step.command) {
      const { stdout, stderr } = await execAsync(step.command)
      
      if (stderr) {
        throw new Error(`Database command failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `Database command executed: ${stdout}`)
    }
  }

  private async executeFileStep(step: MigrationStep, execution: MigrationExecution) {
    if (step.command) {
      const { stdout, stderr } = await execAsync(step.command)
      
      if (stderr) {
        throw new Error(`File operation failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `File operation completed: ${stdout}`)
    }
  }

  private async executeConfigStep(step: MigrationStep, execution: MigrationExecution) {
    if (step.script) {
      // Execute configuration script
      const scriptPath = path.join(this.migrationDir, 'scripts', step.script)
      const { stdout, stderr } = await execAsync(`node "${scriptPath}"`)
      
      if (stderr) {
        throw new Error(`Configuration script failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `Configuration updated: ${stdout}`)
    }
  }

  private async executeValidationStep(step: MigrationStep, execution: MigrationExecution) {
    if (step.script) {
      // Execute validation script
      const scriptPath = path.join(this.migrationDir, 'scripts', step.script)
      const { stdout, stderr } = await execAsync(`node "${scriptPath}"`)
      
      if (stderr) {
        throw new Error(`Validation failed: ${stderr}`)
      }

      // Check if validation passed
      if (step.expectedResult && !stdout.includes(step.expectedResult)) {
        throw new Error(`Validation failed: Expected "${step.expectedResult}" but got "${stdout}"`)
      }

      this.addLog(execution, 'info', step.id, `Validation passed: ${stdout}`)
    }
  }

  private async rollbackMigration(execution: MigrationExecution, plan: MigrationPlan) {
    this.addLog(execution, 'info', 'rollback', 'Starting migration rollback')

    // Execute rollback steps in reverse order
    for (let i = plan.rollbackSteps.length - 1; i >= 0; i--) {
      const step = plan.rollbackSteps[i]
      
      try {
        this.addLog(execution, 'info', step.id, `Executing rollback step: ${step.name}`)
        await this.executeStep(step, execution)
        this.addLog(execution, 'info', step.id, `Rollback step completed`)
      } catch (error) {
        this.addLog(execution, 'error', step.id, `Rollback step failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
        // Continue with other rollback steps
      }
    }

    execution.status = 'rolled_back'
    this.addLog(execution, 'info', 'rollback', 'Migration rollback completed')
  }

  private async createPreMigrationBackup(planId: string): Promise<string> {
    // This would integrate with the backup service
    const { backupService } = await import('./backup-service')
    return await backupService.createBackup('full', `Pre-migration backup for ${planId}`)
  }

  private async loadMigrationPlan(planId: string): Promise<MigrationPlan | null> {
    try {
      const planPath = path.join(this.migrationDir, `${planId}.json`)
      const planData = await fs.readFile(planPath, 'utf-8')
      return JSON.parse(planData)
    } catch (error) {
      return null
    }
  }

  private async saveMigrationExecution(execution: MigrationExecution) {
    const executionPath = path.join(this.migrationDir, 'executions', `${execution.id}.json`)
    await fs.mkdir(path.dirname(executionPath), { recursive: true })
    await fs.writeFile(executionPath, JSON.stringify(execution, null, 2))
  }

  private addLog(execution: MigrationExecution, level: 'info' | 'warn' | 'error', step: string, message: string, data?: any) {
    execution.logs.push({
      timestamp: new Date(),
      level,
      step,
      message,
      data
    })
  }

  async getMigrationHistory(): Promise<MigrationExecution[]> {
    try {
      const executionsDir = path.join(this.migrationDir, 'executions')
      const files = await fs.readdir(executionsDir)
      
      const executions: MigrationExecution[] = []
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const executionData = await fs.readFile(path.join(executionsDir, file), 'utf-8')
          executions.push(JSON.parse(executionData))
        }
      }
      
      return executions.sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
    } catch (error) {
      return []
    }
  }

  async testMigrationPlan(planId: string): Promise<{
    success: boolean
    issues: string[]
    recommendations: string[]
  }> {
    const plan = await this.loadMigrationPlan(planId)
    if (!plan) {
      return {
        success: false,
        issues: [`Migration plan ${planId} not found`],
        recommendations: []
      }
    }

    const issues: string[] = []
    const recommendations: string[] = []

    // Validate prerequisites
    for (const prerequisite of plan.prerequisites) {
      // This would check system prerequisites
      // For now, we'll assume they're met
    }

    // Validate migration steps
    for (const step of plan.steps) {
      if (step.type === 'database' && step.script) {
        const scriptPath = path.join(this.migrationDir, 'scripts', step.script)
        try {
          await fs.access(scriptPath)
        } catch {
          issues.push(`Database script not found: ${step.script}`)
        }
      }
    }

    // Validate rollback steps
    if (plan.rollbackSteps.length === 0) {
      recommendations.push('Consider adding rollback steps for safer migration')
    }

    // Check risk level
    if (plan.riskLevel === 'HIGH' || plan.riskLevel === 'CRITICAL') {
      recommendations.push('High-risk migration detected. Consider testing in staging environment first')
    }

    return {
      success: issues.length === 0,
      issues,
      recommendations
    }
  }
}

export const migrationService = new MigrationService()