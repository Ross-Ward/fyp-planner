"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Calendar, Clock, FileText, MessageSquare, Target, Upload, Users } from "lucide-react"

export default function StudentDashboard() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Student Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, Sarah Johnson</p>
        </div>
        <Button>
          <MessageSquare className="w-4 h-4 mr-2" />
          Quick Chat
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Target className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Project Progress</p>
                <p className="text-2xl font-bold">68%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Days Remaining</p>
                <p className="text-2xl font-bold">42</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm font-medium">Submissions</p>
                <p className="text-2xl font-bold">8/12</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Meetings</p>
                <p className="text-2xl font-bold">3</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Project */}
        <Card>
          <CardHeader>
            <CardTitle>Current Project</CardTitle>
            <CardDescription>Machine Learning in Healthcare</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Overall Progress</span>
                <span>68%</span>
              </div>
              <Progress value={68} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Literature Review</span>
                <Badge variant="secondary">Completed</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Methodology</span>
                <Badge variant="default">In Progress</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Data Collection</span>
                <Badge variant="outline">Pending</Badge>
              </div>
            </div>
            <Button className="w-full">View Project Details</Button>
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Deadlines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Methodology Draft</p>
                <p className="text-sm text-muted-foreground">Due in 5 days</p>
              </div>
              <Badge variant="destructive">Urgent</Badge>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Progress Report</p>
                <p className="text-sm text-muted-foreground">Due in 12 days</p>
              </div>
              <Badge variant="secondary">Medium</Badge>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Supervisor Meeting</p>
                <p className="text-sm text-muted-foreground">Tomorrow 2:00 PM</p>
              </div>
              <Badge variant="default">Meeting</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Recent Feedback */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Feedback</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="border-l-4 border-blue-500 pl-4">
              <p className="font-medium">Literature Review - Grade: A-</p>
              <p className="text-sm text-muted-foreground">
                Excellent analysis of current research. Consider adding more recent studies from 2024.
              </p>
              <p className="text-xs text-muted-foreground mt-1">Dr. Smith • 2 days ago</p>
            </div>
            <div className="border-l-4 border-green-500 pl-4">
              <p className="font-medium">Research Proposal - Grade: B+</p>
              <p className="text-sm text-muted-foreground">
                Good foundation. Methodology section needs more detail on data collection procedures.
              </p>
              <p className="text-xs text-muted-foreground mt-1">Dr. Smith • 1 week ago</p>
            </div>
            <Button variant="outline" className="w-full bg-transparent">
              View All Feedback
            </Button>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Upload Submission
            </Button>
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <Calendar className="w-4 h-4 mr-2" />
              Schedule Meeting
            </Button>
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <MessageSquare className="w-4 h-4 mr-2" />
              Message Supervisor
            </Button>
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <FileText className="w-4 h-4 mr-2" />
              View Resources
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
