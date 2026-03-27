"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Calendar,
  Clock,
  Users,
  FileText,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  MessageSquare,
  BookOpen,
} from "lucide-react"

export function LecturerOverview() {
  const upcomingMeetings = [
    {
      id: "1",
      student: "Alice Chen",
      project: "ML in Educational Assessment",
      time: "Today, 2:00 PM",
      type: "Progress Review",
      status: "confirmed",
    },
    {
      id: "2",
      student: "Marcus Johnson",
      project: "Blockchain in Academic Credentials",
      time: "Tomorrow, 10:00 AM",
      type: "Methodology Discussion",
      status: "pending",
    },
    {
      id: "3",
      student: "Emma Rodriguez",
      project: "VR Learning Environments",
      time: "Friday, 3:00 PM",
      type: "Literature Review",
      status: "confirmed",
    },
  ]

  const recentActivity = [
    {
      id: "1",
      type: "submission",
      student: "David Kim",
      action: "Submitted literature review draft",
      time: "2 hours ago",
      icon: <FileText className="w-4 h-4 text-blue-500" />,
    },
    {
      id: "2",
      type: "meeting",
      student: "Sarah Wilson",
      action: "Completed supervision meeting",
      time: "1 day ago",
      icon: <Users className="w-4 h-4 text-green-500" />,
    },
    {
      id: "3",
      type: "feedback",
      student: "James Brown",
      action: "Provided methodology feedback",
      time: "2 days ago",
      icon: <MessageSquare className="w-4 h-4 text-purple-500" />,
    },
    {
      id: "4",
      type: "alert",
      student: "Lisa Zhang",
      action: "Missed scheduled meeting",
      time: "3 days ago",
      icon: <AlertTriangle className="w-4 h-4 text-red-500" />,
    },
  ]

  const studentProgress = [
    { name: "Alice Chen", progress: 85, status: "On Track", milestone: "Data Analysis" },
    { name: "Marcus Johnson", progress: 72, status: "On Track", milestone: "Implementation" },
    { name: "Emma Rodriguez", progress: 45, status: "Behind", milestone: "Literature Review" },
    { name: "David Kim", progress: 90, status: "Ahead", milestone: "Thesis Writing" },
    { name: "Sarah Wilson", progress: 38, status: "Behind", milestone: "Methodology" },
  ]

  const pendingActions = [
    {
      id: "1",
      type: "feedback",
      student: "Tom Anderson",
      item: "Proposal Review",
      dueDate: "Today",
      priority: "high",
    },
    {
      id: "2",
      type: "meeting",
      student: "Rachel Green",
      item: "Schedule Progress Meeting",
      dueDate: "Tomorrow",
      priority: "medium",
    },
    {
      id: "3",
      type: "review",
      student: "Mike Davis",
      item: "Ethics Approval Review",
      dueDate: "Feb 20",
      priority: "high",
    },
    {
      id: "4",
      type: "feedback",
      student: "Anna Taylor",
      item: "Methodology Feedback",
      dueDate: "Feb 22",
      priority: "medium",
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upcoming Meetings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Upcoming Meetings
            </CardTitle>
            <CardDescription>Your scheduled supervision meetings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingMeetings.map((meeting) => (
                <div key={meeting.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm">{meeting.student}</h4>
                    <p className="text-xs text-gray-600 truncate max-w-[200px]">{meeting.project}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span className="text-xs text-gray-500">{meeting.time}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={meeting.status === "confirmed" ? "default" : "secondary"} className="text-xs">
                      {meeting.status}
                    </Badge>
                    <p className="text-xs text-gray-500 mt-1">{meeting.type}</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4 bg-transparent">
              View All Meetings
            </Button>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Recent Activity
            </CardTitle>
            <CardDescription>Latest updates from your students</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3">
                  {activity.icon}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{activity.student}</p>
                    <p className="text-xs text-gray-600">{activity.action}</p>
                    <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4 bg-transparent">
              View Activity Log
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Student Progress Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Student Progress
            </CardTitle>
            <CardDescription>Overview of student project progress</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {studentProgress.map((student, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium">{student.name}</span>
                      <p className="text-xs text-gray-500">{student.milestone}</p>
                    </div>
                    <div className="text-right">
                      <Badge
                        className={
                          student.status === "On Track"
                            ? "bg-green-100 text-green-800"
                            : student.status === "Behind"
                              ? "bg-red-100 text-red-800"
                              : "bg-blue-100 text-blue-800"
                        }
                      >
                        {student.status}
                      </Badge>
                      <p className="text-xs text-gray-500 mt-1">{student.progress}%</p>
                    </div>
                  </div>
                  <Progress value={student.progress} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Pending Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="w-5 h-5 mr-2" />
              Pending Actions
            </CardTitle>
            <CardDescription>Items requiring your attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingActions.map((action) => (
                <div key={action.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm">{action.student}</h4>
                    <p className="text-xs text-gray-600">{action.item}</p>
                  </div>
                  <div className="text-right">
                    <Badge
                      className={
                        action.priority === "high" ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800"
                      }
                    >
                      {action.priority}
                    </Badge>
                    <p className="text-xs text-gray-500 mt-1">{action.dueDate}</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4 bg-transparent">
              View All Actions
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common supervision tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2 bg-transparent">
              <MessageSquare className="w-6 h-6" />
              <span>Send Feedback</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2 bg-transparent">
              <Calendar className="w-6 h-6" />
              <span>Schedule Meeting</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2 bg-transparent">
              <FileText className="w-6 h-6" />
              <span>Review Submission</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2 bg-transparent">
              <BookOpen className="w-6 h-6" />
              <span>Resource Library</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
