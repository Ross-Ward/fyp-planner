"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Users, 
  GraduationCap, 
  UserCheck, 
  Activity,
  Database,
  Server,
  Cpu,
  HardDrive
} from "lucide-react"

interface SystemStats {
  totalUsers: number
  totalStudents: number
  totalLecturers: number
  activeProjects: number
  systemUptime: string
  databaseSize: string
  serverLoad: number
  diskUsage: number
}

export function SystemOverview() {
  const [stats, setStats] = useState<SystemStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/admin/system/overview')
        if (response.ok) {
          const data = await response.json()
          setStats(data)
        }
      } catch (error) {
        console.error('Failed to fetch system stats:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
    // Refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(8)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                <div className="h-4 bg-muted animate-pulse rounded" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted animate-pulse rounded mb-2" />
              <div className="h-3 bg-muted animate-pulse rounded w-2/3" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!stats) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">
            Failed to load system overview
          </p>
        </CardContent>
      </Card>
    )
  }

  const overviewCards = [
    {
      title: "Total Users",
      value: stats.totalUsers.toLocaleString(),
      icon: Users,
      description: "Registered users"
    },
    {
      title: "Students",
      value: stats.totalStudents.toLocaleString(),
      icon: GraduationCap,
      description: "Active students"
    },
    {
      title: "Lecturers",
      value: stats.totalLecturers.toLocaleString(),
      icon: UserCheck,
      description: "Active lecturers"
    },
    {
      title: "Active Projects",
      value: stats.activeProjects.toLocaleString(),
      icon: Activity,
      description: "Ongoing projects"
    },
    {
      title: "System Uptime",
      value: stats.systemUptime,
      icon: Server,
      description: "Current uptime"
    },
    {
      title: "Database Size",
      value: stats.databaseSize,
      icon: Database,
      description: "Total DB size"
    },
    {
      title: "Server Load",
      value: `${stats.serverLoad}%`,
      icon: Cpu,
      description: "CPU utilization",
      status: stats.serverLoad > 80 ? "high" : stats.serverLoad > 60 ? "medium" : "low"
    },
    {
      title: "Disk Usage",
      value: `${stats.diskUsage}%`,
      icon: HardDrive,
      description: "Storage used",
      status: stats.diskUsage > 90 ? "high" : stats.diskUsage > 75 ? "medium" : "low"
    }
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {overviewCards.map((card, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {card.title}
            </CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">{card.value}</div>
              {card.status && (
                <Badge 
                  variant={
                    card.status === "high" ? "destructive" : 
                    card.status === "medium" ? "secondary" : 
                    "default"
                  }
                >
                  {card.status}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {card.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}