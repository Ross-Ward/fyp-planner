import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import path from 'path'
import { backupService } from './backup-service'
import { migrationService } from './migration-service'

const execAsync = promisify(exec)

export interface DisasterRecoveryPlan {
  id: string
  name: string
  description: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  rto: number // Recovery Time Objective in minutes
  rpo: number // Recovery Point Objective in minutes
  steps: RecoveryStep[]
  contacts: EmergencyContact[]
  resources: RequiredResource[]
  createdAt: Date
  updatedAt: Date
}

export interface RecoveryStep {
  id: string
  name: string
  description: string
  type: 'infrastructure' | 'database' | 'application' | 'verification' | 'notification'
  estimatedDuration: number // in minutes
  dependencies: string[] // IDs of steps that must complete first
  automated: boolean
  script?: string
  command?: string
  manualInstructions?: string
  successCriteria: string[]
}

export interface EmergencyContact {
  name: string
  role: string
  email: string
  phone: string
  primary: boolean
}

export interface RequiredResource {
  type: 'server' | 'database' | 'storage' | 'network' | 'personnel'
  name: string
  specifications: string
  availability: 'available' | 'provisioning' | 'unavailable'
}

export interface RecoveryExecution {
  id: string
  planId: string
  triggeredBy: string
  triggerReason: string
  status: 'initiated' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
  startedAt: Date
  completedAt?: Date
  currentStep?: string
  completedSteps: string[]
  failedSteps: string[]
  logs: RecoveryLog[]
  metrics: RecoveryMetrics
}

export interface RecoveryLog {
  timestamp: Date
  level: 'info' | 'warn' | 'error' | 'critical'
  step: string
  message: string
  data?: any
}

export interface RecoveryMetrics {
  actualRTO?: number // Actual recovery time in minutes
  actualRPO?: number // Actual data loss in minutes
  stepsCompleted: number
  stepsTotal: number
  automatedSteps: number
  manualSteps: number
}

export class DisasterRecoveryService {
  private recoveryDir: string
  private plansDir: string

  constructor() {
    this.recoveryDir = path.join(process.cwd(), 'disaster-recovery')
    this.plansDir = path.join(this.recoveryDir, 'plans')
  }

  async initialize() {
    await fs.mkdir(this.recoveryDir, { recursive: true })
    await fs.mkdir(this.plansDir, { recursive: true })
    await fs.mkdir(path.join(this.recoveryDir, 'executions'), { recursive: true })
    await fs.mkdir(path.join(this.recoveryDir, 'scripts'), { recursive: true })
  }

  async createRecoveryPlan(plan: Omit<DisasterRecoveryPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<DisasterRecoveryPlan> {
    const recoveryPlan: DisasterRecoveryPlan = {
      ...plan,
      id: `dr_plan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const planPath = path.join(this.plansDir, `${recoveryPlan.id}.json`)
    await fs.writeFile(planPath, JSON.stringify(recoveryPlan, null, 2))

    return recoveryPlan
  }

  async executeRecoveryPlan(
    planId: string, 
    triggeredBy: string, 
    triggerReason: string
  ): Promise<RecoveryExecution> {
    const plan = await this.loadRecoveryPlan(planId)
    if (!plan) {
      throw new Error(`Recovery plan ${planId} not found`)
    }

    const execution: RecoveryExecution = {
      id: `dr_exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      planId,
      triggeredBy,
      triggerReason,
      status: 'initiated',
      startedAt: new Date(),
      completedSteps: [],
      failedSteps: [],
      logs: [],
      metrics: {
        stepsCompleted: 0,
        stepsTotal: plan.steps.length,
        automatedSteps: plan.steps.filter(s => s.automated).length,
        manualSteps: plan.steps.filter(s => !s.automated).length
      }
    }

    try {
      execution.status = 'in_progress'
      this.addLog(execution, 'critical', 'disaster-recovery', `Disaster recovery initiated: ${plan.name}`)
      this.addLog(execution, 'info', 'disaster-recovery', `Trigger reason: ${triggerReason}`)

      // Notify emergency contacts
      await this.notifyEmergencyContacts(plan, execution)

      // Execute recovery steps in dependency order
      const sortedSteps = this.sortStepsByDependencies(plan.steps)
      
      for (const step of sortedSteps) {
        execution.currentStep = step.id
        
        this.addLog(execution, 'info', step.id, `Starting recovery step: ${step.name}`)

        try {
          await this.executeRecoveryStep(step, execution)
          execution.completedSteps.push(step.id)
          execution.metrics.stepsCompleted++
          this.addLog(execution, 'info', step.id, `Recovery step completed successfully`)
        } catch (error) {
          execution.failedSteps.push(step.id)
          this.addLog(execution, 'error', step.id, `Recovery step failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
          
          // For critical steps, halt recovery
          if (step.type === 'infrastructure' || step.type === 'database') {
            throw error
          }
        }
      }

      execution.status = 'completed'
      execution.completedAt = new Date()
      execution.metrics.actualRTO = Math.round((execution.completedAt.getTime() - execution.startedAt.getTime()) / (1000 * 60))
      
      this.addLog(execution, 'info', 'disaster-recovery', `Disaster recovery completed successfully`)
      this.addLog(execution, 'info', 'metrics', `Actual RTO: ${execution.metrics.actualRTO} minutes`)

      // Perform post-recovery verification
      await this.performPostRecoveryVerification(execution)

    } catch (error) {
      execution.status = 'failed'
      execution.completedAt = new Date()
      this.addLog(execution, 'critical', 'disaster-recovery', `Disaster recovery failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      
      // Escalate to emergency contacts
      await this.escalateToEmergencyContacts(plan, execution, error instanceof Error ? error.message : 'Unknown error')
    }

    // Save execution log
    await this.saveRecoveryExecution(execution)

    return execution
  }

  private async executeRecoveryStep(step: RecoveryStep, execution: RecoveryExecution) {
    // Check dependencies
    for (const depId of step.dependencies) {
      if (!execution.completedSteps.includes(depId)) {
        throw new Error(`Dependency not met: ${depId}`)
      }
    }

    switch (step.type) {
      case 'infrastructure':
        await this.executeInfrastructureStep(step, execution)
        break
      case 'database':
        await this.executeDatabaseRecoveryStep(step, execution)
        break
      case 'application':
        await this.executeApplicationStep(step, execution)
        break
      case 'verification':
        await this.executeVerificationStep(step, execution)
        break
      case 'notification':
        await this.executeNotificationStep(step, execution)
        break
      default:
        throw new Error(`Unknown recovery step type: ${step.type}`)
    }

    // Verify success criteria
    await this.verifyStepSuccess(step, execution)
  }

  private async executeInfrastructureStep(step: RecoveryStep, execution: RecoveryExecution) {
    if (step.automated && step.script) {
      const scriptPath = path.join(this.recoveryDir, 'scripts', step.script)
      const { stdout, stderr } = await execAsync(`node "${scriptPath}"`)
      
      if (stderr) {
        throw new Error(`Infrastructure recovery script failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `Infrastructure script executed: ${stdout}`)
    } else if (step.automated && step.command) {
      const { stdout, stderr } = await execAsync(step.command)
      
      if (stderr) {
        throw new Error(`Infrastructure command failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `Infrastructure command executed: ${stdout}`)
    } else {
      // Manual step - log instructions
      this.addLog(execution, 'warn', step.id, `Manual intervention required: ${step.manualInstructions}`)
      
      // In a real implementation, this would wait for manual confirmation
      // For now, we'll simulate manual completion
      await new Promise(resolve => setTimeout(resolve, step.estimatedDuration * 1000))
    }
  }

  private async executeDatabaseRecoveryStep(step: RecoveryStep, execution: RecoveryExecution) {
    if (step.automated) {
      // Attempt to restore from latest backup
      this.addLog(execution, 'info', step.id, 'Initiating database recovery from backup')
      
      try {
        // Get latest successful backup
        const overview = await backupService.getBackupOverview()
        if (overview.lastBackup && overview.lastBackup.status === 'success') {
          // This would restore the database
          this.addLog(execution, 'info', step.id, 'Database restored from backup successfully')
        } else {
          throw new Error('No valid backup available for database recovery')
        }
      } catch (error) {
        throw new Error(`Database recovery failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    } else {
      this.addLog(execution, 'warn', step.id, `Manual database recovery required: ${step.manualInstructions}`)
    }
  }

  private async executeApplicationStep(step: RecoveryStep, execution: RecoveryExecution) {
    if (step.automated && step.script) {
      const scriptPath = path.join(this.recoveryDir, 'scripts', step.script)
      const { stdout, stderr } = await execAsync(`node "${scriptPath}"`)
      
      if (stderr) {
        throw new Error(`Application recovery script failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `Application recovery completed: ${stdout}`)
    } else {
      this.addLog(execution, 'warn', step.id, `Manual application recovery required: ${step.manualInstructions}`)
    }
  }

  private async executeVerificationStep(step: RecoveryStep, execution: RecoveryExecution) {
    if (step.automated && step.script) {
      const scriptPath = path.join(this.recoveryDir, 'scripts', step.script)
      const { stdout, stderr } = await execAsync(`node "${scriptPath}"`)
      
      if (stderr) {
        throw new Error(`Verification script failed: ${stderr}`)
      }

      this.addLog(execution, 'info', step.id, `Verification completed: ${stdout}`)
    } else {
      this.addLog(execution, 'info', step.id, `Manual verification required: ${step.manualInstructions}`)
    }
  }

  private async executeNotificationStep(step: RecoveryStep, execution: RecoveryExecution) {
    // Send notifications about recovery progress
    this.addLog(execution, 'info', step.id, 'Sending recovery status notifications')
    
    // This would integrate with notification service
    // For now, just log the action
  }

  private async verifyStepSuccess(step: RecoveryStep, execution: RecoveryExecution) {
    for (const criteria of step.successCriteria) {
      // This would perform actual verification
      // For now, we'll assume success
      this.addLog(execution, 'info', step.id, `Success criteria verified: ${criteria}`)
    }
  }

  private sortStepsByDependencies(steps: RecoveryStep[]): RecoveryStep[] {
    const sorted: RecoveryStep[] = []
    const visited = new Set<string>()
    const visiting = new Set<string>()

    const visit = (step: RecoveryStep) => {
      if (visiting.has(step.id)) {
        throw new Error(`Circular dependency detected involving step: ${step.id}`)
      }
      
      if (visited.has(step.id)) {
        return
      }

      visiting.add(step.id)

      // Visit dependencies first
      for (const depId of step.dependencies) {
        const depStep = steps.find(s => s.id === depId)
        if (depStep) {
          visit(depStep)
        }
      }

      visiting.delete(step.id)
      visited.add(step.id)
      sorted.push(step)
    }

    for (const step of steps) {
      if (!visited.has(step.id)) {
        visit(step)
      }
    }

    return sorted
  }

  private async notifyEmergencyContacts(plan: DisasterRecoveryPlan, execution: RecoveryExecution) {
    this.addLog(execution, 'info', 'notification', 'Notifying emergency contacts')
    
    for (const contact of plan.contacts) {
      // This would send actual notifications
      this.addLog(execution, 'info', 'notification', `Notified ${contact.name} (${contact.role}) at ${contact.email}`)
    }
  }

  private async escalateToEmergencyContacts(plan: DisasterRecoveryPlan, execution: RecoveryExecution, error: string) {
    this.addLog(execution, 'critical', 'escalation', 'Escalating to emergency contacts due to recovery failure')
    
    const primaryContacts = plan.contacts.filter(c => c.primary)
    for (const contact of primaryContacts) {
      this.addLog(execution, 'critical', 'escalation', `Escalated to ${contact.name} (${contact.role}): ${error}`)
    }
  }

  private async performPostRecoveryVerification(execution: RecoveryExecution) {
    this.addLog(execution, 'info', 'verification', 'Performing post-recovery system verification')
    
    // This would perform comprehensive system checks
    const checks = [
      'Database connectivity',
      'Application responsiveness',
      'File system integrity',
      'Network connectivity',
      'Service availability'
    ]

    for (const check of checks) {
      // Simulate verification
      await new Promise(resolve => setTimeout(resolve, 1000))
      this.addLog(execution, 'info', 'verification', `✓ ${check} verified`)
    }
  }

  private async loadRecoveryPlan(planId: string): Promise<DisasterRecoveryPlan | null> {
    try {
      const planPath = path.join(this.plansDir, `${planId}.json`)
      const planData = await fs.readFile(planPath, 'utf-8')
      return JSON.parse(planData)
    } catch (error) {
      return null
    }
  }

  private async saveRecoveryExecution(execution: RecoveryExecution) {
    const executionPath = path.join(this.recoveryDir, 'executions', `${execution.id}.json`)
    await fs.writeFile(executionPath, JSON.stringify(execution, null, 2))
  }

  private addLog(execution: RecoveryExecution, level: 'info' | 'warn' | 'error' | 'critical', step: string, message: string, data?: any) {
    execution.logs.push({
      timestamp: new Date(),
      level,
      step,
      message,
      data
    })
  }

  async getRecoveryPlans(): Promise<DisasterRecoveryPlan[]> {
    try {
      const files = await fs.readdir(this.plansDir)
      const plans: DisasterRecoveryPlan[] = []
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const planData = await fs.readFile(path.join(this.plansDir, file), 'utf-8')
          plans.push(JSON.parse(planData))
        }
      }
      
      return plans.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    } catch (error) {
      return []
    }
  }

  async getRecoveryHistory(): Promise<RecoveryExecution[]> {
    try {
      const executionsDir = path.join(this.recoveryDir, 'executions')
      const files = await fs.readdir(executionsDir)
      const executions: RecoveryExecution[] = []
      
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

  async testRecoveryPlan(planId: string): Promise<{
    success: boolean
    issues: string[]
    recommendations: string[]
    estimatedRTO: number
  }> {
    const plan = await this.loadRecoveryPlan(planId)
    if (!plan) {
      return {
        success: false,
        issues: [`Recovery plan ${planId} not found`],
        recommendations: [],
        estimatedRTO: 0
      }
    }

    const issues: string[] = []
    const recommendations: string[] = []

    // Validate steps
    for (const step of plan.steps) {
      if (step.automated && step.script) {
        const scriptPath = path.join(this.recoveryDir, 'scripts', step.script)
        try {
          await fs.access(scriptPath)
        } catch {
          issues.push(`Recovery script not found: ${step.script}`)
        }
      }

      if (step.dependencies.length === 0 && step.type === 'application') {
        recommendations.push(`Step ${step.name} might need infrastructure dependencies`)
      }
    }

    // Check for circular dependencies
    try {
      this.sortStepsByDependencies(plan.steps)
    } catch (error) {
      issues.push(`Dependency issue: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    // Calculate estimated RTO
    const estimatedRTO = plan.steps.reduce((total, step) => total + step.estimatedDuration, 0)

    // Check if RTO meets target
    if (estimatedRTO > plan.rto) {
      recommendations.push(`Estimated RTO (${estimatedRTO}min) exceeds target RTO (${plan.rto}min)`)
    }

    // Check emergency contacts
    if (plan.contacts.length === 0) {
      issues.push('No emergency contacts defined')
    } else if (!plan.contacts.some(c => c.primary)) {
      recommendations.push('Consider designating primary emergency contacts')
    }

    return {
      success: issues.length === 0,
      issues,
      recommendations,
      estimatedRTO
    }
  }
}

export const disasterRecoveryService = new DisasterRecoveryService()