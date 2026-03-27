"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Clock, Star, Download, Eye } from "lucide-react"

export default function LecturerFeedback() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Feedback Center</h1>
          <p className="text-muted-foreground">Review submissions and provide feedback</p>
        </div>
        <Button>Create Rubric</Button>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">Pending Review (3)</TabsTrigger>
          <TabsTrigger value="overdue">Overdue (1)</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Submissions</CardTitle>
              <CardDescription>Assignments awaiting your feedback</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src="/placeholder.svg?height=40&width=40" />
                      <AvatarFallback>SJ</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium">Sarah Johnson</h4>
                      <p className="text-sm text-muted-foreground">Methodology Draft</p>
                    </div>
                  </div>
                  <Badge variant="secondary">New</Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Submitted:</span>
                    <span className="ml-2">2 hours ago</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Due:</span>
                    <span className="ml-2">April 20, 2024</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">File:</span>
                    <span className="ml-2">Methodology_v3.pdf</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Size:</span>
                    <span className="ml-2">2.1 MB</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    Review
                  </Button>
                  <Button size="sm" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src="/placeholder.svg?height=40&width=40" />
                      <AvatarFallback>EP</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium">Emma Parker</h4>
                      <p className="text-sm text-muted-foreground">Progress Report</p>
                    </div>
                  </div>
                  <Badge variant="outline">Regular</Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Submitted:</span>
                    <span className="ml-2">1 day ago</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Due:</span>
                    <span className="ml-2">April 18, 2024</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">File:</span>
                    <span className="ml-2">Progress_Report_March.pdf</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Size:</span>
                    <span className="ml-2">1.8 MB</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    Review
                  </Button>
                  <Button size="sm" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="overdue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Overdue Feedback</CardTitle>
              <CardDescription>Submissions requiring immediate attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border border-red-200 bg-red-50 rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src="/placeholder.svg?height=40&width=40" />
                      <AvatarFallback>MK</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium">Michael Kim</h4>
                      <p className="text-sm text-muted-foreground">Literature Review</p>
                    </div>
                  </div>
                  <Badge variant="destructive">Overdue</Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Submitted:</span>
                    <span className="ml-2">5 days ago</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Feedback Due:</span>
                    <span className="ml-2 text-red-600">2 days ago</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button size="sm" variant="destructive">
                    <Clock className="w-4 h-4 mr-2" />
                    Review Now
                  </Button>
                  <Button size="sm" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Completed Reviews</CardTitle>
              <CardDescription>Recently graded submissions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src="/placeholder.svg?height=40&width=40" />
                      <AvatarFallback>SJ</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium">Sarah Johnson</h4>
                      <p className="text-sm text-muted-foreground">Literature Review</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex">
                      {[1, 2, 3, 4].map((star) => (
                        <Star key={star} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      ))}
                      <Star className="w-4 h-4 text-gray-300" />
                    </div>
                    <Badge variant="secondary">A-</Badge>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                  <p className="text-sm">
                    Excellent analysis of current research trends. Your critical evaluation shows deep understanding.
                    Consider adding more recent studies from 2024 to strengthen the contemporary relevance.
                  </p>
                </div>

                <div className="text-sm text-muted-foreground">Graded: March 18, 2024 • Feedback sent to student</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Feedback Form */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Feedback Template</CardTitle>
          <CardDescription>Create reusable feedback templates</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Feedback Category</label>
              <select className="w-full mt-1 p-2 border rounded-md">
                <option>Literature Review</option>
                <option>Methodology</option>
                <option>Progress Report</option>
                <option>General</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Grade</label>
              <select className="w-full mt-1 p-2 border rounded-md">
                <option>A+</option>
                <option>A</option>
                <option>A-</option>
                <option>B+</option>
                <option>B</option>
                <option>B-</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Feedback Comments</label>
            <Textarea placeholder="Enter your feedback comments..." className="mt-1" rows={4} />
          </div>
          <div className="flex gap-2">
            <Button>Save Template</Button>
            <Button variant="outline">Load Template</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
