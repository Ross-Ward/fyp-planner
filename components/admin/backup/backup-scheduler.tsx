"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { 
  Calendar, 
  Clock, 
  Settings,
  Save,
  Plus,
  Trash2
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface BackupSchedule {
  id: string
  name: string
  type: 'full' | 'incremental'
  frequency: 'daily' | 'weekly' | 'monthly'
  time: string
  enabled: boolean
  retention: number
  nextRun: string
}

export function BackupScheduler() {
  const [schedules, setSchedules] = useState<BackupSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [newSchedule, setNewSchedule] = useState({
    name: '',
    type: 'full' as const,
    frequency: 'daily' as const,
    time: '02:00',
    retention: 30
  })
  const { toast } = useToast()

  useEffect(() => {
    fetchSchedules()
  }, [])

  const fetchSchedules = async () => {
    try {
      const response = await fetch('/api/admin/backup/schedules')
      if (response.ok) {
        const data = await response.json()
        setSchedules(data.schedules)
      }
    } catch (error) {
      console.error('Failed to fetch backup schedules:', error)
    } finally {
      setLoading(false)
    }
  }

  const saveSchedule = async (schedule: BackupSchedule) => {
    setSaving(schedule.id)
    try {
      const response = await fetch(`/api/admin/backup/schedules/${schedule.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedule)
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Backup schedule updated successfully"
        })
        await fetchSchedules()
      } else {
        throw new Error('Failed to save schedule')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save backup schedule",
        variant: "destructive"
      })
    } finally {
      setSaving(null)
    }
  }

  const createSchedule = async () => {
    if (!newSchedule.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a schedule name",
        variant: "destructive"
      })
      return
    }

    try {
      const response = await fetch('/api/admin/backup/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSchedule)
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Backup schedule created successfully"
        })
        setNewSchedule({
          name: '',
          type: 'full',
          frequency: 'daily',
          time: '02:00',
          retention: 30
        })
        await fetchSchedules()
      } else {
        throw new Error('Failed to create schedule')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create backup schedule",
        variant: "destructive"
      })
    }
  }

  const deleteSchedule = async (scheduleId: string) => {
    try {
      const response = await fetch(`/api/admin/backup/schedules/${scheduleId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Backup schedule deleted successfully"
        })
        await fetchSchedules()
      } else {
        throw new Error('Failed to delete schedule')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete backup schedule",
        variant: "destructive"
      })
    }
  }

  const updateSchedule = (scheduleId: string, updates: Partial<BackupSchedule>) => {
    setSchedules(prev => prev.map(schedule => 
      schedule.id === scheduleId 
        ? { ...schedule, ...updates }
        : schedule
    ))
  }

  const getFrequencyColor = (frequency: string) => {
    switch (frequency) {
      case 'daily':
        return 'default'
      case 'weekly':
        return 'secondary'
      case 'monthly':
        return 'outline'
      default:
        return 'outline'
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Backup Scheduler
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-4 bg-muted animate-pulse rounded" />
            <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
            <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Backup Scheduler
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Existing Schedules */}
        <div>
          <h4 className="text-sm font-medium mb-3">Active Schedules</h4>
          <div className="space-y-3">
            {schedules.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No backup schedules configured
              </p>
            ) : (
              schedules.map((schedule) => (
                <div key={schedule.id} className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <h5 className="font-medium">{schedule.name}</h5>
                      <Badge 
                        variant={getFrequencyColor(schedule.frequency) as any}
                        className="text-xs"
                      >
                        {schedule.frequency}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {schedule.type}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={schedule.enabled}
                        onCheckedChange={(enabled) => {
                          updateSchedule(schedule.id, { enabled })
                          saveSchedule({ ...schedule, enabled })
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteSchedule(schedule.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs">Time</Label>
                      <Input
                        type="time"
                        value={schedule.time}
                        onChange={(e) => updateSchedule(schedule.id, { time: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Retention (days)</Label>
                      <Input
                        type="number"
                        value={schedule.retention}
                        onChange={(e) => updateSchedule(schedule.id, { retention: parseInt(e.target.value) })}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-3">
                    <div className="text-xs text-muted-foreground">
                      Next run: {new Date(schedule.nextRun).toLocaleString()}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => saveSchedule(schedule)}
                      disabled={saving === schedule.id}
                    >
                      {saving === schedule.id ? (
                        <Settings className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Create New Schedule */}
        <div className="pt-4 border-t">
          <h4 className="text-sm font-medium mb-3">Create New Schedule</h4>
          <div className="space-y-4">
            <div>
              <Label>Schedule Name</Label>
              <Input
                value={newSchedule.name}
                onChange={(e) => setNewSchedule(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Daily Full Backup"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Backup Type</Label>
                <Select 
                  value={newSchedule.type} 
                  onValueChange={(value: 'full' | 'incremental') => 
                    setNewSchedule(prev => ({ ...prev, type: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full Backup</SelectItem>
                    <SelectItem value="incremental">Incremental</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Frequency</Label>
                <Select 
                  value={newSchedule.frequency} 
                  onValueChange={(value: 'daily' | 'weekly' | 'monthly') => 
                    setNewSchedule(prev => ({ ...prev, frequency: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Time</Label>
                <Input
                  type="time"
                  value={newSchedule.time}
                  onChange={(e) => setNewSchedule(prev => ({ ...prev, time: e.target.value }))}
                />
              </div>
              
              <div>
                <Label>Retention (days)</Label>
                <Input
                  type="number"
                  value={newSchedule.retention}
                  onChange={(e) => setNewSchedule(prev => ({ ...prev, retention: parseInt(e.target.value) }))}
                />
              </div>
            </div>
            
            <Button onClick={createSchedule} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Create Schedule
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}