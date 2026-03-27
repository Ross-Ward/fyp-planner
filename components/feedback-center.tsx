"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MessageSquare, Clock, CheckCircle, AlertTriangle, Star, Send, Eye, Download, Filter } from "lucide-react"

interface FeedbackItem {
  id: string
  student: string
  studentEmail: string
  project: string
  submissionType: "proposal" | "literature-review" | "methodology" | "draft" | "final" | "presentation"
  title: string
  submittedAt: string
  dueDate: string
  status: "pending" | "in-review" | "completed" | "overdue"
  priority: "low" | "medium" | "high"
  fileUrl?: string
  studentNotes?: string
  feedbackGiven?: string
  grade?: number
  rubricScores?: {
    criteria: string
    score: number
    maxScore: number
    comments: string
  }[]
}

const mockFeedbackItems: FeedbackItem[] = [
  {
    id: "1",
    student: "Alice Chen",
    studentEmail: "alice.chen@university.edu",
    project: "ML in Educational Assessment",
    submissionType: "literature-review",
    title: "Literature Review Draft - Chapter 2",
    submittedAt: "2024-02-05T14:30:00Z",
    dueDate: "2024-02-08T23:59:00Z",
    status: "pending",
    priority: "high",
    studentNotes:
      "This is my first draft of the literature review. I've focused on ML applications in assessment but would appreciate feedback on the structure and whether I'm missing any key papers.",
    rubricScores: [
      { criteria: "Comprehensiveness", score: 0, maxScore: 25, comments: "" },
      { criteria: "Critical Analysis", score: 0, maxScore: 25, comments: "" },
      { criteria: "Structure & Organization", score: 0, maxScore: 25, comments: "" },
      { criteria: "Academic Writing", score: 0, maxScore: 25, comments: "" },
    ],
  },
  {
    id: "2",
    student: "Marcus Johnson",
    studentEmail: "marcus.j@university.edu",
    project: "Blockchain in Academic Credentials",
    submissionType: "methodology",
    title: "Research Methodology Chapter",
    submittedAt: "2024-02-03T16:45:00Z",
    dueDate: "2024-02-06T23:59:00Z",
    status: "overdue",
    priority: "high",
    studentNotes:
      "I've completed the methodology chapter but I'm concerned about the technical implementation section. Please let me know if the blockchain architecture is clearly explained.",
    feedbackGiven:
      "Good overall structure and clear research design. The blockchain architecture section needs more technical detail and clearer diagrams. Consider adding a flowchart to illustrate the credential verification process. The ethical considerations section is well-developed.",
    grade: 78,
    rubricScores: [
      { criteria: "Research Design", score: 20, maxScore: 25, comments: "Clear and appropriate design" },
      { criteria: "Technical Detail", score: 15, maxScore: 25, comments: "Needs more implementation detail" },
      { criteria: "Ethical Considerations", score: 23, maxScore: 25, comments: "Excellent coverage of ethics" },
      { criteria: "Clarity & Presentation", score: 20, maxScore: 25, comments: "Generally clear, diagrams needed" },
    ],
  },
  {
    id: "3",
    student: "Emma Rodriguez",
    studentEmail: "emma.rodriguez@university.edu",
    project: "VR Learning Environments",
    submissionType: "proposal",
    title: "Research Proposal - Final Version",
    submittedAt: "2024-02-01T11:20:00Z",
    dueDate: "2024-02-05T23:59:00Z",
    status: "completed",
    priority: "medium",
    feedbackGiven:
      "Excellent proposal with clear objectives and well-defined methodology. The literature review section demonstrates good understanding of current VR research in education. Minor suggestions: expand on the evaluation metrics and consider adding a pilot study phase.",
    grade: 85,
    rubricScores: [
      { criteria: "Problem Definition", score: 22, maxScore: 25, comments: "Clear and well-motivated" },
      { criteria: "Literature Review", score: 21, maxScore: 25, comments: "Good coverage of key papers" },
      { criteria: "Methodology", score: 20, maxScore: 25, comments: "Sound approach, minor improvements needed" },
      { criteria: "Feasibility", score: 22, maxScore: 25, comments: "Realistic timeline and resources" },
    ],
  },
  {
    id: "4",
    student: "David Kim",
    studentEmail: "david.kim@university.edu",
    project: "AI-Powered Learning Systems",
    submissionType: "draft",
    title: "Thesis Draft - Chapters 1-3",
    submittedAt: "2024-02-04T09:15:00Z",
    dueDate: "2024-02-10T23:59:00Z",
    status: "in-review",
    priority: "medium",
    studentNotes:
      "Please review the first three chapters of my thesis. I'm particularly looking for feedback on the coherence between chapters and whether the technical content is at the appropriate level.",
  },
  {
    id: "5",
    student: "Sarah Wilson",
    studentEmail: "sarah.wilson@university.edu",
    project: "Cybersecurity in EdTech",
    submissionType: "presentation",
    title: "Mid-Project Presentation Slides",
    submittedAt: "2024-01-30T13:45:00Z",
    dueDate: "2024-02-02T23:59:00Z",
    status: "completed",
    priority: "low",
    feedbackGiven:
      "Good presentation structure and clear explanation of cybersecurity concepts. The threat analysis section is particularly strong. Suggestions: add more visual elements to technical slides and practice timing - presentation ran over by 5 minutes.",
    grade: 82,
  },
]

export function FeedbackCenter() {
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItem[]>(mockFeedbackItems)
  const [selectedItem, setSelectedItem] = useState<FeedbackItem | null>(null)
  const [feedbackText, setFeedbackText] = useState("")
  const [grade, setGrade] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")

  const filteredItems = feedbackItems.filter((item) => {
    const matchesStatus = statusFilter === "all" || item.status === statusFilter
    const matchesPriority = priorityFilter === "all" || item.priority === priorityFilter
    return matchesStatus && matchesPriority
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800"
      case "in-review":
        return "bg-blue-100 text-blue-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "overdue":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      case "low":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getSubmissionTypeColor = (type: string) => {
    switch (type) {
      case "proposal":
        return "bg-purple-100 text-purple-800"
      case "literature-review":
        return "bg-blue-100 text-blue-800"
      case "methodology":
        return "bg-orange-100 text-orange-800"
      case "draft":
        return "bg-indigo-100 text-indigo-800"
      case "final":
        return "bg-green-100 text-green-800"
      case "presentation":
        return "bg-pink-100 text-pink-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const submitFeedback = () => {
    if (selectedItem && feedbackText) {
      setFeedbackItems(
        feedbackItems.map((item) =>
          item.id === selectedItem.id
            ? {
                ...item,
                feedbackGiven: feedbackText,
                grade: grade ? Number.parseInt(grade) : undefined,
                status: "completed",
              }
            : item,
        ),
      )
      setSelectedItem(null)
      setFeedbackText("")
      setGrade("")
    }
  }

  const pendingCount = feedbackItems.filter((item) => item.status === "pending").length
  const overdueCount = feedbackItems.filter((item) => item.status === "overdue").length
  const inReviewCount = feedbackItems.filter((item) => item.status === "in-review").length
  const completedCount = feedbackItems.filter((item) => item.status === "completed").length

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MessageSquare className="w-5 h-5 mr-2" />
            Feedback Center
          </CardTitle>
          <CardDescription>Review student submissions and provide detailed feedback</CardDescription>
        </CardHeader>
      </Card>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{pendingCount}</div>
              <div className="text-sm text-gray-600">Pending Review</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{overdueCount}</div>
              <div className="text-sm text-gray-600">Overdue</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{inReviewCount}</div>
              <div className="text-sm text-gray-600">In Review</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{completedCount}</div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <Label>Status:</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in-review">In Review</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Label>Priority:</Label>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">Pending ({pendingCount})</TabsTrigger>
          <TabsTrigger value="overdue">Overdue ({overdueCount})</TabsTrigger>
          <TabsTrigger value="in-review">In Review ({inReviewCount})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedCount})</TabsTrigger>
          <TabsTrigger value="all">All Items</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <div className="space-y-4">
            {filteredItems
              .filter((item) => item.status === "pending")
              .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
              .map((item) => (
                <Card key={item.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold">{item.student}</h3>
                          <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                          <Badge className={getPriorityColor(item.priority)}>{item.priority} priority</Badge>
                          <Badge className={getSubmissionTypeColor(item.submissionType)}>
                            {item.submissionType.replace("-", " ")}
                          </Badge>
                        </div>
                        <h4 className="font-medium text-gray-900 mb-2">{item.title}</h4>
                        <p className="text-gray-600 mb-3 line-clamp-1">{item.project}</p>
                        <div className="grid md:grid-cols-2 gap-4 text-sm mb-4">
                          <div>
                            <p className="text-gray-500">Submitted</p>
                            <p className="font-medium">{new Date(item.submittedAt).toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Due Date</p>
                            <p className="font-medium">{new Date(item.dueDate).toLocaleString()}</p>
                          </div>
                        </div>
                        {item.studentNotes && (
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <p className="text-sm text-blue-800 font-medium mb-1">Student Notes:</p>
                            <p className="text-sm text-blue-700 line-clamp-2">{item.studentNotes}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col space-y-2 ml-4">
                        <Button size="sm" onClick={() => setSelectedItem(item)}>
                          <MessageSquare className="w-4 h-4 mr-1" />
                          Review
                        </Button>
                        {item.fileUrl && (
                          <Button size="sm" variant="outline" className="bg-transparent">
                            <Download className="w-4 h-4 mr-1" />
                            Download
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <Eye className="w-4 h-4 mr-1" />
                          Preview
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </TabsContent>

        <TabsContent value="overdue" className="space-y-4">
          <div className="space-y-4">
            {filteredItems
              .filter((item) => item.status === "overdue")
              .map((item) => (
                <Card key={item.id} className="border-red-200 bg-red-50">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <AlertTriangle className="w-5 h-5 text-red-600" />
                          <h3 className="text-lg font-semibold text-red-900">{item.student}</h3>
                          <Badge className="bg-red-100 text-red-800">OVERDUE</Badge>
                        </div>
                        <h4 className="font-medium text-red-900 mb-2">{item.title}</h4>
                        <p className="text-red-700 mb-2">
                          Due: {new Date(item.dueDate).toLocaleString()} (
                          {Math.ceil((Date.now() - new Date(item.dueDate).getTime()) / (1000 * 60 * 60 * 24))} days
                          overdue)
                        </p>
                      </div>
                      <Button size="sm" className="bg-red-600 hover:bg-red-700" onClick={() => setSelectedItem(item)}>
                        Review Now
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </TabsContent>

        <TabsContent value="in-review" className="space-y-4">
          <div className="space-y-4">
            {filteredItems
              .filter((item) => item.status === "in-review")
              .map((item) => (
                <Card key={item.id} className="border-blue-200 bg-blue-50">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-3 mb-2">
                          <Clock className="w-5 h-5 text-blue-600" />
                          <h3 className="text-lg font-semibold text-blue-900">{item.student}</h3>
                          <Badge className="bg-blue-100 text-blue-800">IN REVIEW</Badge>
                        </div>
                        <h4 className="font-medium text-blue-900">{item.title}</h4>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setSelectedItem(item)}>
                        Continue Review
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          <div className="space-y-4">
            {filteredItems
              .filter((item) => item.status === "completed")
              .map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <h3 className="text-lg font-semibold">{item.student}</h3>
                          <Badge className="bg-green-100 text-green-800">COMPLETED</Badge>
                          {item.grade && (
                            <Badge variant="outline">
                              <Star className="w-3 h-3 mr-1" />
                              {item.grade}%
                            </Badge>
                          )}
                        </div>
                        <h4 className="font-medium text-gray-900 mb-2">{item.title}</h4>
                        {item.feedbackGiven && (
                          <div className="bg-green-50 p-3 rounded-lg">
                            <p className="text-sm text-green-800 font-medium mb-1">Feedback Given:</p>
                            <p className="text-sm text-green-700 line-clamp-2">{item.feedbackGiven}</p>
                          </div>
                        )}
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setSelectedItem(item)}>
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          <div className="space-y-4">
            {filteredItems.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium">{item.student}</span>
                        <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                        <Badge className={getSubmissionTypeColor(item.submissionType)}>
                          {item.submissionType.replace("-", " ")}
                        </Badge>
                        {item.grade && (
                          <Badge variant="outline">
                            <Star className="w-3 h-3 mr-1" />
                            {item.grade}%
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{item.title}</p>
                      <p className="text-xs text-gray-500 mt-1">Due: {new Date(item.dueDate).toLocaleDateString()}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setSelectedItem(item)}>
                      View
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Feedback Dialog */}
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Submission</DialogTitle>
            <DialogDescription>Provide detailed feedback and grading</DialogDescription>
          </DialogHeader>

          {selectedItem && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700">Student</Label>
                  <p className="text-sm">{selectedItem.student}</p>
                  <p className="text-xs text-gray-500">{selectedItem.studentEmail}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Project</Label>
                  <p className="text-sm">{selectedItem.project}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Submission Type</Label>
                  <Badge className={getSubmissionTypeColor(selectedItem.submissionType)}>
                    {selectedItem.submissionType.replace("-", " ")}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Due Date</Label>
                  <p className="text-sm">{new Date(selectedItem.dueDate).toLocaleString()}</p>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">Submission Title</Label>
                <p className="text-sm font-medium">{selectedItem.title}</p>
              </div>

              {selectedItem.studentNotes && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">Student Notes</Label>
                  <div className="mt-1 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-700">{selectedItem.studentNotes}</p>
                  </div>
                </div>
              )}

              {selectedItem.rubricScores && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">Rubric Assessment</Label>
                  <div className="mt-2 space-y-3">
                    {selectedItem.rubricScores.map((rubric, index) => (
                      <div key={index} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">{rubric.criteria}</span>
                          <span className="text-sm text-gray-500">
                            {rubric.score}/{rubric.maxScore}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 mb-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${(rubric.score / rubric.maxScore) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                        {rubric.comments && <p className="text-xs text-gray-600">{rubric.comments}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedItem.status === "completed" && selectedItem.feedbackGiven ? (
                <div>
                  <Label className="text-sm font-medium text-gray-700">Previous Feedback</Label>
                  <div className="mt-1 p-3 bg-green-50 rounded-lg">
                    <p className="text-sm text-green-700">{selectedItem.feedbackGiven}</p>
                  </div>
                  {selectedItem.grade && (
                    <div className="mt-2">
                      <Badge variant="outline">
                        <Star className="w-3 h-3 mr-1" />
                        Grade: {selectedItem.grade}%
                      </Badge>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="feedback">Detailed Feedback</Label>
                    <Textarea
                      id="feedback"
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Provide detailed feedback on the submission..."
                      rows={6}
                    />
                  </div>
                  <div>
                    <Label htmlFor="grade">Grade (Optional)</Label>
                    <Input
                      id="grade"
                      type="number"
                      min="0"
                      max="100"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      placeholder="Enter grade (0-100)"
                      className="w-32"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setSelectedItem(null)}>
                  Cancel
                </Button>
                {selectedItem.status !== "completed" && (
                  <Button onClick={submitFeedback} disabled={!feedbackText}>
                    <Send className="w-4 h-4 mr-2" />
                    Submit Feedback
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
