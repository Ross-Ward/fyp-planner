"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Search, MessageSquare, Calendar, FileText, MoreHorizontal } from "lucide-react"

export default function LecturerStudents() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Student Management</h1>
          <p className="text-muted-foreground">Monitor and support your supervised students</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input placeholder="Search students..." className="pl-10 w-64" />
          </div>
          <Button>Add Student</Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        <Button variant="default" size="sm">
          All Students (12)
        </Button>
        <Button variant="outline" size="sm">
          On Track (8)
        </Button>
        <Button variant="outline" size="sm">
          Behind (2)
        </Button>
        <Button variant="outline" size="sm">
          At Risk (1)
        </Button>
        <Button variant="outline" size="sm">
          Ahead (1)
        </Button>
      </div>

      {/* Students Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarImage src="/placeholder.svg?height=40&width=40" />
                  <AvatarFallback>SJ</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-lg">Sarah Johnson</CardTitle>
                  <CardDescription>MSc Computer Science</CardDescription>
                </div>
              </div>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Project Progress</span>
                <span>68%</span>
              </div>
              <Progress value={68} />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Project:</span>
                <span className="text-sm font-medium">ML in Healthcare</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Status:</span>
                <Badge variant="default">On Track</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Last Meeting:</span>
                <span className="text-sm">2 days ago</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button size="sm" className="flex-1">
                <MessageSquare className="w-4 h-4 mr-2" />
                Chat
              </Button>
              <Button size="sm" variant="outline" className="flex-1 bg-transparent">
                <Calendar className="w-4 h-4 mr-2" />
                Meet
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarImage src="/placeholder.svg?height=40&width=40" />
                  <AvatarFallback>MK</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-lg">Michael Kim</CardTitle>
                  <CardDescription>PhD Data Science</CardDescription>
                </div>
              </div>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Project Progress</span>
                <span>45%</span>
              </div>
              <Progress value={45} />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Project:</span>
                <span className="text-sm font-medium">Neural Networks</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Status:</span>
                <Badge variant="destructive">Behind</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Last Meeting:</span>
                <span className="text-sm">1 week ago</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button size="sm" className="flex-1">
                <MessageSquare className="w-4 h-4 mr-2" />
                Chat
              </Button>
              <Button size="sm" variant="outline" className="flex-1 bg-transparent">
                <Calendar className="w-4 h-4 mr-2" />
                Meet
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarImage src="/placeholder.svg?height=40&width=40" />
                  <AvatarFallback>EP</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-lg">Emma Parker</CardTitle>
                  <CardDescription>MSc AI & Robotics</CardDescription>
                </div>
              </div>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Project Progress</span>
                <span>85%</span>
              </div>
              <Progress value={85} />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Project:</span>
                <span className="text-sm font-medium">Autonomous Systems</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Status:</span>
                <Badge variant="secondary">Ahead</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Last Meeting:</span>
                <span className="text-sm">3 days ago</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button size="sm" className="flex-1">
                <MessageSquare className="w-4 h-4 mr-2" />
                Chat
              </Button>
              <Button size="sm" variant="outline" className="flex-1 bg-transparent">
                <Calendar className="w-4 h-4 mr-2" />
                Meet
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Student Activity</CardTitle>
          <CardDescription>Latest submissions and interactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center space-x-3">
                <Avatar className="w-8 h-8">
                  <AvatarFallback>SJ</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">Sarah Johnson submitted Methodology Draft</p>
                  <p className="text-xs text-muted-foreground">2 hours ago</p>
                </div>
              </div>
              <Button size="sm" variant="outline">
                <FileText className="w-4 h-4 mr-2" />
                Review
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center space-x-3">
                <Avatar className="w-8 h-8">
                  <AvatarFallback>MK</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">Michael Kim requested meeting</p>
                  <p className="text-xs text-muted-foreground">5 hours ago</p>
                </div>
              </div>
              <Button size="sm" variant="outline">
                <Calendar className="w-4 h-4 mr-2" />
                Schedule
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
