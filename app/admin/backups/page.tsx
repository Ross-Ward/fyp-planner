"use client"

import { AdminLayout } from "@/components/layouts/admin-layout"
import { BackupDashboard } from "@/components/admin/backup/backup-dashboard"
import { BackupScheduler } from "@/components/admin/backup/backup-scheduler"
import { BackupHistory } from "@/components/admin/backup/backup-history"
import { RecoveryTools } from "@/components/admin/backup/recovery-tools"

export default function BackupsPage() {
  return (
    <AdminLayout
      breadcrumbs={[
        { label: "Backup & Recovery" }
      ]}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Backup & Recovery</h1>
          <p className="text-muted-foreground">
            Manage system backups, scheduling, and disaster recovery
          </p>
        </div>

        {/* Backup Overview */}
        <BackupDashboard />

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <BackupScheduler />
            <RecoveryTools />
          </div>
          <div>
            <BackupHistory />
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}