"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  UserPlus, 
  Settings, 
  Download, 
  Upload,
  RefreshCw,
  AlertTriangle,
  Database,
  FileText,
  Shield,
  Bell
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function QuickActionsWidget() {
  const [loading, setLoading] = useState<string | null>(null)
  const { toast } = useToast()

  const handleQuickAction = async (action: string, actionName: string) => {
    setLoading(action)
    try {
      const response = await fetch(`/api/admin/quick-actions/${action}`, {
        method: 'POST'
      })
      
      if (response.ok) {
        toast({
          title: "Success",
          description: `${actionName} completed successfully`
        })
      } else {
        throw new Error('Action failed')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${actionName.toLowerCase()}`,
        variant: "destructive"
      })
    } finally {
      setLoading(null)
    }
  }

  const quickActions = [
    {
      id: 'backup',
      name: 'Backup System',
      icon: Download,
      description: 'Create system backup',
      action: () => handleQuickAction('backup', 'Backup System')
    },
    {
      id: 'sync-users',
      name: 'Sync Users',
      icon: RefreshCw,
      description: 'Sync with external systems',
      action: () => handleQuickAction('sync-users', 'Sync Users')
    },
    {
      id: 'clear-cache',
      name: 'Clear Cache',
      icon: Database,
      description: 'Clear system cache',
      action: () => handleQuickAction('clear-cache', 'Clear Cache')
    },
    {
      id: 'send-alerts',
      name: 'Send Alerts',
      icon: Bell,
      description: 'Send system alerts',
      action: () => handleQuickAction('send-alerts', 'Send Alerts')
    }
  ]

  const navigationActions = [
    {
      name: 'Add User',
      href: '/admin/users/new',
      icon: UserPlus,
      description: 'Create new user account'
    },
    {
      name: 'System Settings',
      href: '/admin/settings',
      icon: Settings,
      description: 'Configure system settings'
    },
    {
      name: 'Generate Report',
      href: '/admin/reports/generate',
      icon: FileText,
      description: 'Create system report'
    },
    {
      name: 'Security Audit',
      href: '/admin/security/audit',
      icon: Shield,
      description: 'Run security audit'
    }
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Actions */}
        <div>
          <h4 className="text-sm font-medium mb-2">System Actions</h4>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action) => (
              <Button
                key={action.id}
                variant="outline"
                size="sm"
                className="h-auto p-3 flex flex-col items-center gap-1"
                onClick={action.action}
                disabled={loading === action.id}
              >
                {loading === action.id ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <action.icon className="h-4 w-4" />
                )}
                <span className="text-xs text-center">{action.name}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Navigation Actions */}
        <div>
          <h4 className="text-sm font-medium mb-2">Management</h4>
          <div className="space-y-2">
            {navigationActions.map((action) => (
              <Button
                key={action.name}
                asChild
                variant="ghost"
                size="sm"
                className="w-full justify-start h-auto p-2"
              >
                <Link href={action.href}>
                  <action.icon className="h-4 w-4 mr-2" />
                  <div className="flex-1 text-left">
                    <div className="text-sm font-medium">{action.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {action.description}
                    </div>
                  </div>
                </Link>
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}