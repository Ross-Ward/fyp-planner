"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BackupDashboard } from "@/components/admin/backup/backup-dashboard"
import { BackupScheduler } from "@/components/admin/backup/backup-scheduler"
import { BackupHistory } from "@/components/admin/backup/backup-history"
import { RecoveryTools } from "@/components/admin/backup/recovery-tools"
import { 
  Database, 
  Calendar, 
  History, 
  RotateCcw,
  Shield,
  AlertTriangle
} from "lucide-react"

export default function BackupManagementPage() {
  const [activeTab, setActiveTab] = useState("overview")

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Backup & Recovery</h1>
          <p className="text-muted-foreground">
            Manage system backups, schedules, and disaster recovery procedures
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Shield className="h-4 w-4" />
          <span>Production Environment</span>
        </div>
      </div>

      {/* Warning Banner */}
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-amber-800">Important Notice</h4>
              <p className="text-sm text-amber-700 mt-1">
                Backup and recovery operations can impact system performance. 
                Schedule backups during low-usage periods and test recovery procedures regularly.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="scheduler" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Scheduler
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
          <TabsTrigger value="recovery" className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            Recovery
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <BackupDashboard />
        </TabsContent>

        <TabsContent value="scheduler" className="space-y-6">
          <div className="grid gap-6">
            <BackupScheduler />
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <BackupHistory />
        </TabsContent>

        <TabsContent value="recovery" className="space-y-6">
          <div className="grid gap-6">
            <RecoveryTools />
            
            {/* Recovery Documentation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Recovery Procedures
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <h4 className="font-medium">Database Recovery</h4>
                    <p className="text-sm text-muted-foreground">
                      Full database restoration from backup archives including schema, 
                      data, and user permissions.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">File System Recovery</h4>
                    <p className="text-sm text-muted-foreground">
                      Restoration of uploaded files, documents, and system configurations 
                      from backup archives.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Disaster Recovery</h4>
                    <p className="text-sm text-muted-foreground">
                      Complete system restoration procedures for catastrophic failures 
                      including infrastructure setup.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Data Migration</h4>
                    <p className="text-sm text-muted-foreground">
                      Tools and procedures for migrating data between environments 
                      and system upgrades.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}