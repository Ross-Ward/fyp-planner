"use client"

import { AdminLayout } from "@/components/layouts/admin-layout"
import { SystemMonitoringDashboard } from "@/components/admin/monitoring/system-monitoring-dashboard"
import { AlertsPanel } from "@/components/admin/monitoring/alerts-panel"
import { LogsViewer } from "@/components/admin/monitoring/logs-viewer"
import { PerformanceMetrics } from "@/components/admin/monitoring/performance-metrics"
import { UptimeMonitor } from "@/components/admin/monitoring/uptime-monitor"

export default function MonitoringPage() {
  return (
    <AdminLayout
      breadcrumbs={[
        { label: "System Monitoring" }
      ]}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Monitoring</h1>
          <p className="text-muted-foreground">
            Real-time system performance monitoring and alerting
          </p>
        </div>

        {/* System Overview */}
        <SystemMonitoringDashboard />

        {/* Monitoring Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <PerformanceMetrics />
            <UptimeMonitor />
          </div>
          <div className="space-y-6">
            <AlertsPanel />
            <LogsViewer />
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}