"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Target, Clock } from "lucide-react"

export default function StudentProject() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Machine Learning in Healthcare</h1>
          <p className="text-muted-foreground">MSc Computer Science • Supervisor: Dr. Smith</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">Export Timeline</Button>
          <Button>Update Progress</Button>
        </div>
      </div>

      {/* Project Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Project Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <p className="text-sm font-medium">Overall Progress</p>
              <Progress value={68} className="h-3" />
              <p className="text-sm text-muted-foreground">68% Complete</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Time Remaining</p>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span className="text-lg font-semibold">42 days</span>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Next Milestone</p>
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                <span className="text-sm">Methodology Draft</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="timeline" className="space-y-4">
        <TabsList>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="timeline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Project Timeline</CardTitle>
              <CardDescription>Track your progress through each phase</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Timeline items */}
                <div className="flex items-start space-x-4">
                  <div className="w-4 h-4 bg-green-500 rounded-full mt-1"></div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-medium">Literature Review</h4>
                      <Badge variant="secondary">Completed</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Comprehensive review of existing research</p>
                    <p className="text-xs text-muted-foreground">Completed: March 15, 2024</p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-4 h-4 bg-blue-500 rounded-full mt-1"></div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-medium">Methodology Development</h4>
                      <Badge variant="default">In Progress</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Design research methodology and approach</p>
                    <p className="text-xs text-muted-foreground">Due: April 20, 2024</p>
                    <Progress value={75} className="mt-2 h-2" />
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-4 h-4 bg-gray-300 rounded-full mt-1"></div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-medium">Data Collection</h4>
                      <Badge variant="outline">Pending</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Gather and prepare dataset</p>
                    <p className="text-xs text-muted-foreground">Planned: May 1, 2024</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tasks">
          <Card>
            <CardHeader>
              <CardTitle>Task Management</CardTitle>
              <CardDescription>Kanban board for task tracking</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">Kanban board component will be integrated here</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files">
          <Card>
            <CardHeader>
              <CardTitle>Project Files</CardTitle>
              <CardDescription>Upload and organize your project documents</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5" />
                    <div>
                      <p className="font-medium">Literature_Review_Final.pdf</p>
                      <p className="text-sm text-muted-foreground">2.3 MB • Uploaded 3 days ago</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    Download
                  </Button>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5" />
                    <div>
                      <p className="font-medium">Methodology_Draft_v2.docx</p>
                      <p className="text-sm text-muted-foreground">1.8 MB • Uploaded 1 week ago</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    Download
                  </Button>
                </div>
                <Button className="w-full bg-transparent" variant="outline">
                  Upload New File
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes">
          <Card>
            <CardHeader>
              <CardTitle>Research Notes</CardTitle>
              <CardDescription>Keep track of your research insights</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">Meeting Notes - March 20</h4>
                    <Badge variant="outline">Meeting</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Discussed methodology approach. Dr. Smith suggested focusing on ensemble methods...
                  </p>
                </div>
                <div className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">Research Insight</h4>
                    <Badge variant="outline">Idea</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Found interesting paper on transfer learning applications in medical imaging...
                  </p>
                </div>
                <Button className="w-full bg-transparent" variant="outline">
                  Add New Note
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
