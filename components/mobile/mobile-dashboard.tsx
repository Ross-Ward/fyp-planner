"use client"

import * as React from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  FileText, 
  MessageSquare, 
  Plus,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Target,
  ChevronRight,
  Bell,
  Video,
  Upload
} from "lucide-react"
import { formatDistanceToNow, format } from "date-fns"

import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { MobileCard, MobileContainer } from "./mobile-layout"

interface MobileDashboardProps {
  role?: 'student' | 'lecturer'
  className?: string
}

// Mock data - replace with real data hooks
const mockStudentData = {
  project: {
    title: "AI-Powered Learning Management System",
    progress: 68,
    status: "In Progress",
    dueDate: new Date(2024, 11, 15),
    supervisor: "Dr. Sarah Johnson"
  },
  upcomingTasks: [
    {
      id: "1",
      title: "Complete literature review",
      dueDate: new Date(2024, 2, 20),
      priority: "high" as const,
      status: "pending" as const
    },
    {
      id: "2", 
      title: "Implement user authentication",
      dueDate: new Date(2024, 2, 25),
      priority: "medium" as const,
      status: "in-progress" as const
    },
    {
      id: "3",
      title: "Design database schema",
      dueDate: new Date(2024, 2, 28),
      priority: "low" as const,
      status: "pending" as const
    }
  ],
  recentFeedback: [
    {
      id: "1",
      title: "Chapter 2 Review",
      grade: "A-",
      feedback: "Excellent work on the methodology section. Consider expanding the related work discussion.",
      date: new Date(2024, 1, 15)
    }
  ],
  stats: {
    tasksCompleted: 12,
    totalTasks: 18,
    meetingsThisWeek: 2,
    unreadMessages: 3
  }
}

const mockLecturerData = {
  students: [
    {
      id: "1",
      name: "John Smith",
      project: "Machine Learning for Healthcare",
      progress: 75,
      lastActivity: new Date(2024, 1, 18),
      status: "on-track" as const
    },
    {
      id: "2",
      name: "Emma Wilson", 
      project: "Blockchain Security Analysis",
      progress: 45,
      lastActivity: new Date(2024, 1, 10),
      status: "at-risk" as const
    }
  ],
  pendingActions: [
    {
      id: "1",
      type: "feedback",
      student: "John Smith",
      title: "Chapter 3 submission needs review",
      dueDate: new Date(2024, 2, 22)
    },
    {
      id: "2",
      type: "meeting",
      student: "Emma Wilson",
      title: "Weekly supervision meeting",
      dueDate: new Date(2024, 2, 21)
    }
  ],
  stats: {
    totalStudents: 8,
    pendingReviews: 5,
    meetingsToday: 3,
    unreadMessages: 7
  }
}

export function MobileDashboard({ role = 'student', className }: MobileDashboardProps) {
  const { data: session } = useSession()
  
  if (role === 'lecturer') {
    return <LecturerMobileDashboard className={className} />
  }
  
  return <StudentMobileDashboard className={className} />
}

function StudentMobileDashboard({ className }: { className?: string }) {
  const { data: session } = useSession()
  const data = mockStudentData

  return (
    <MobileContainer className={cn("space-y-4", className)}>
      {/* Welcome Header */}
      <div className="text-center py-4">
        <h1 className="text-xl font-bold">
          Welcome back, {session?.user?.name?.split(' ')[0] || 'Student'}!
        </h1>
        <p className="text-sm text-muted-foreground">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Project Progress Card */}
      <MobileCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-sm">My Project</h3>
          </div>
          <Badge variant="secondary">{data.project.status}</Badge>
        </div>
        
        <h4 className="font-medium text-sm mb-2 line-clamp-2">
          {data.project.title}
        </h4>
        
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Progress</span>
              <span>{data.project.progress}%</span>
            </div>
            <Progress value={data.project.progress} className="h-2" />
          </div>
          
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Supervisor: {data.project.supervisor}</span>
            <span>Due {formatDistanceToNow(data.project.dueDate, { addSuffix: true })}</span>
          </div>
        </div>
        
        <Link href="/dashboard/timeline">
          <Button variant="outline" size="sm" className="w-full mt-3">
            View Timeline
            <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        </Link>
      </MobileCard>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3">
        <MobileCard className="p-3 text-center">
          <div className="flex items-center justify-center mb-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
          </div>
          <div className="text-lg font-bold">{data.stats.tasksCompleted}</div>
          <div className="text-xs text-muted-foreground">Tasks Done</div>
        </MobileCard>
        
        <MobileCard className="p-3 text-center">
          <div className="flex items-center justify-center mb-2">
            <MessageSquare className="h-5 w-5 text-blue-500" />
          </div>
          <div className="text-lg font-bold">{data.stats.unreadMessages}</div>
          <div className="text-xs text-muted-foreground">New Messages</div>
        </MobileCard>
      </div>

      {/* Upcoming Tasks */}
      <MobileCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm">Upcoming Tasks</h3>
          <Link href="/dashboard/timeline">
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </Link>
        </div>
        
        <div className="space-y-3">
          {data.upcomingTasks.slice(0, 3).map((task) => (
            <div key={task.id} className="flex items-center space-x-3">
              <div className={cn(
                "w-2 h-2 rounded-full flex-shrink-0",
                task.priority === 'high' ? 'bg-red-500' :
                task.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
              )} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{task.title}</p>
                <p className="text-xs text-muted-foreground">
                  Due {formatDistanceToNow(task.dueDate, { addSuffix: true })}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            </div>
          ))}
        </div>
      </MobileCard>

      {/* Recent Feedback */}
      {data.recentFeedback.length > 0 && (
        <MobileCard className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Recent Feedback</h3>
            <Link href="/dashboard/feedback">
              <Button variant="ghost" size="sm">
                View All
              </Button>
            </Link>
          </div>
          
          {data.recentFeedback.map((feedback) => (
            <div key={feedback.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">{feedback.title}</h4>
                <Badge variant="outline">{feedback.grade}</Badge>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {feedback.feedback}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(feedback.date, { addSuffix: true })}
              </p>
            </div>
          ))}
        </MobileCard>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/dashboard/submissions">
          <MobileCard pressable className="p-4 text-center">
            <Upload className="h-6 w-6 mx-auto mb-2 text-primary" />
            <div className="text-sm font-medium">Submit Work</div>
          </MobileCard>
        </Link>
        
        <Link href="/dashboard/calendar">
          <MobileCard pressable className="p-4 text-center">
            <Video className="h-6 w-6 mx-auto mb-2 text-primary" />
            <div className="text-sm font-medium">Schedule Meeting</div>
          </MobileCard>
        </Link>
      </div>
    </MobileContainer>
  )
}

function LecturerMobileDashboard({ className }: { className?: string }) {
  const { data: session } = useSession()
  const data = mockLecturerData

  return (
    <MobileContainer className={cn("space-y-4", className)}>
      {/* Welcome Header */}
      <div className="text-center py-4">
        <h1 className="text-xl font-bold">
          Welcome back, {session?.user?.name?.split(' ')[0] || 'Dr.'}!
        </h1>
        <p className="text-sm text-muted-foreground">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3">
        <MobileCard className="p-3 text-center">
          <div className="text-lg font-bold">{data.stats.totalStudents}</div>
          <div className="text-xs text-muted-foreground">Students</div>
        </MobileCard>
        
        <MobileCard className="p-3 text-center">
          <div className="text-lg font-bold">{data.stats.pendingReviews}</div>
          <div className="text-xs text-muted-foreground">Reviews</div>
        </MobileCard>
        
        <MobileCard className="p-3 text-center">
          <div className="text-lg font-bold">{data.stats.meetingsToday}</div>
          <div className="text-xs text-muted-foreground">Meetings</div>
        </MobileCard>
      </div>

      {/* Students Overview */}
      <MobileCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm">My Students</h3>
          <Link href="/dashboard/students">
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </Link>
        </div>
        
        <div className="space-y-3">
          {data.students.map((student) => (
            <div key={student.id} className="flex items-center space-x-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs">
                  {student.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{student.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {student.project}
                </p>
                <div className="flex items-center space-x-2 mt-1">
                  <Progress value={student.progress} className="h-1 flex-1" />
                  <span className="text-xs text-muted-foreground">
                    {student.progress}%
                  </span>
                </div>
              </div>
              <Badge 
                variant={student.status === 'on-track' ? 'default' : 'destructive'}
                className="text-xs"
              >
                {student.status === 'on-track' ? 'On Track' : 'At Risk'}
              </Badge>
            </div>
          ))}
        </div>
      </MobileCard>

      {/* Pending Actions */}
      <MobileCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm">Pending Actions</h3>
          <Badge variant="secondary">{data.pendingActions.length}</Badge>
        </div>
        
        <div className="space-y-3">
          {data.pendingActions.map((action) => (
            <div key={action.id} className="flex items-center space-x-3">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                action.type === 'feedback' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'
              )}>
                {action.type === 'feedback' ? 
                  <FileText className="h-4 w-4" /> : 
                  <Calendar className="h-4 w-4" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{action.student}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {action.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  Due {formatDistanceToNow(action.dueDate, { addSuffix: true })}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            </div>
          ))}
        </div>
      </MobileCard>
    </MobileContainer>
  )
}