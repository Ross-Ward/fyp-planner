"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Upload, Download, Eye, Star } from "lucide-react"

export default function StudentSubmissions() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Submissions</h1>
          <p className="text-muted-foreground">Upload assignments and view feedback</p>
        </div>
        <Button>
          <Upload className="w-4 h-4 mr-2" />
          New Submission
        </Button>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="submitted">Submitted</TabsTrigger>
          <TabsTrigger value="graded">Graded</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Submissions</CardTitle>
              <CardDescription>Assignments waiting for your submission</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-medium">Methodology Draft</h4>
                    <p className="text-sm text-muted-foreground">Due: April 20, 2024 (5 days remaining)</p>
                  </div>
                  <Badge variant="destructive">Urgent</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Submit your methodology section including research design, data collection procedures, and analysis
                  plan.
                </p>
                <div className="flex gap-2">
                  <Button>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload File
                  </Button>
                  <Button variant="outline">View Requirements</Button>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-medium">Progress Report</h4>
                    <p className="text-sm text-muted-foreground">Due: May 1, 2024 (12 days remaining)</p>
                  </div>
                  <Badge variant="secondary">Medium</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Monthly progress report detailing completed work and upcoming milestones.
                </p>
                <div className="flex gap-2">
                  <Button>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload File
                  </Button>
                  <Button variant="outline">View Template</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="submitted" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Submitted Assignments</CardTitle>
              <CardDescription>Assignments awaiting feedback</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-medium">Research Proposal</h4>
                    <p className="text-sm text-muted-foreground">Submitted: March 15, 2024</p>
                  </div>
                  <Badge variant="outline">Under Review</Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                  <span>File: Research_Proposal_v3.pdf</span>
                  <span>Size: 2.1 MB</span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    View
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="graded" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Graded Assignments</CardTitle>
              <CardDescription>Completed assignments with feedback</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-medium">Literature Review</h4>
                    <p className="text-sm text-muted-foreground">Graded: March 18, 2024</p>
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
                  <p className="text-sm font-medium text-blue-900">Feedback from Dr. Smith:</p>
                  <p className="text-sm text-blue-800">
                    Excellent analysis of current research trends. Your critical evaluation shows deep understanding.
                    Consider adding more recent studies from 2024 to strengthen the contemporary relevance.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    View Feedback
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-medium">Initial Proposal</h4>
                    <p className="text-sm text-muted-foreground">Graded: February 28, 2024</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex">
                      {[1, 2, 3].map((star) => (
                        <Star key={star} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      ))}
                      {[4, 5].map((star) => (
                        <Star key={star} className="w-4 h-4 text-gray-300" />
                      ))}
                    </div>
                    <Badge variant="secondary">B+</Badge>
                  </div>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                  <p className="text-sm font-medium text-green-900">Feedback from Dr. Smith:</p>
                  <p className="text-sm text-green-800">
                    Good foundation and clear research questions. The methodology section needs more detail on data
                    collection procedures and analysis methods.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    View Feedback
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
