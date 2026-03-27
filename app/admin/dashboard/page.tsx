"use client"

import { AdminLayout } from "@/components/layouts/admin-layout"
import { SystemOverview } from "@/components/admin/system-overview"
import { UserManagementWidget } from "@/components/admin/user-management-widget"
import { SystemHealthWidget } from "@/components/admin/system-health-widget"
import { RecentActivityWidget } from "@/components/admin/recent-activity-widget"
import { QuickActionsWidget } from "@/components/admin/quick-actions-widget"
import { SystemMetricsWidget } from "@/components/admin/system-metrics-widget"

export default function AdminDashboard() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Administration</h1>
          <p className="text-muted-foreground">
            Monitor and manage your FYP Planner system
          </p>
        </div>

        {/* System Overview */}
        <SystemOverview />

        {/* Dashboard Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SystemHealthWidget />
          </div>
          <div>
            <QuickActionsWidget />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <UserManagementWidget />
          <SystemMetricsWidget />
        </div>

        <RecentActivityWidget />
      </div>
    </AdminLayout>
  )
}