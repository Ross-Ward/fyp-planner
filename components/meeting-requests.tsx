"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Calendar, Clock, User, MessageSquare, CheckCircle, X, AlertTriangle, Video, MapPin } from "lucide-react"

interface MeetingRequest {
  id: string
  student: string
  studentEmail: string
  project: string
  requestedDate: string
  requestedTime: string
  alternativeDate?: string
  alternativeTime?: string
  type: "supervision" | "progress" | "methodology" | "emergency" | "presentation"
  priority: "low" | "medium" | "high" | "urgent"
  message: string
  status: "pending" | "approved" | "declined" | "rescheduled"
  submittedAt: string
  location?: string
  meetingType: "in-person" | "online" | "hybrid"
}

const mockMeetingRequests: MeetingRequest[] = [
  {
    id: "1",
    student: "Alice Chen",
    studentEmail: "alice.chen@university.edu",
    project: "ML in Educational Assessment",
    requestedDate: "2024-02-08",
    requestedTime: "14:00",
    type: "progress",
    priority: "medium",
    message:
      "Hi Dr. Johnson, I'd like to discuss my progress on the data analysis phase and get feedback on my preliminary results. I have some questions about the statistical methods I'm using.",
    status: "pending",
    submittedAt: "2024-02-05T10:30:00Z",
    meetingType: "in-person",
    location: "Office 204B",
  },
  {
    id: "2",
    student: "Marcus Johnson",
    studentEmail: "marcus.j@university.edu",
    project: "Blockchain in Academic Credentials",
    requestedDate: "2024-02-09",
    requestedTime: "10:00",
    alternativeDate: "2024-02-10",
    alternativeTime: "15:00",
    type: "methodology",
    priority: "high",
    message:
      "I need urgent guidance on my methodology chapter. I'm struggling with the technical implementation details and would appreciate your expertise on blockchain architecture.",
    status: "pending",
    submittedAt: "2024-02-06T14:15:00Z",
    meetingType: "online",
  },
  {
    id: "3",
    student: "Emma Rodriguez",
    studentEmail: "emma.rodriguez@university.edu",
    project: "VR Learning Environments",
    requestedDate: "2024-02-10",
    requestedTime: "15:00",
    type: "supervision",
    priority: "medium",
    message:
      "Regular bi-weekly supervision meeting. I want to update you on my literature review progress and discuss the next steps for my research design.",
    status: "approved",
    submittedAt: "2024-02-04T09:00:00Z",
    meetingType: "hybrid",
    location: "Conference Room A / Zoom",
  },
  {
    id: "4",
    student: "David Kim",
    studentEmail: "david.kim@university.edu",
    project: "AI-Powered Learning Systems",
    requestedDate: "2024-02-07",
    requestedTime: "11:00",
    type: "emergency",
    priority: "urgent",
    message:
      "URGENT: I've encountered a major issue with my data collection that could impact my timeline. I need immediate guidance on how to proceed. Available anytime this week.",
    status: "pending",
    submittedAt: "2024-02-06T16:45:00Z",
    meetingType: "online",
  },
  {
    id: "5",
    student: "Sarah Wilson",
    studentEmail: "sarah.wilson@university.edu",
    project: "Cybersecurity in EdTech",
    requestedDate: "2024-02-12",
    requestedTime: "13:00",
    type: "presentation",
    priority: "medium",
    message:
      "I'd like to schedule a practice presentation for my thesis defense. I want to run through my slides and get feedback on my presentation style and content.",
    status: "rescheduled",
    submittedAt: "2024-02-03T11:20:00Z",
    meetingType: "in-person",
    location: "Presentation Room 301",
  },
]

export function MeetingRequests() {
  const [requests, setRequests] = useState<MeetingRequest[]>(mockMeetingRequests)
  const [selectedRequest, setSelectedRequest] = useState<MeetingRequest | null>(null)
  const [responseMessage, setResponseMessage] = useState("")

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800 border-red-200"
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "low":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800"
      case "declined":
        return "bg-red-100 text-red-800"
      case "rescheduled":
        return "bg-blue-100 text-blue-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "supervision":
        return <User className="w-4 h-4" />
      case "progress":
        return <CheckCircle className="w-4 h-4" />
      case "methodology":
        return <MessageSquare className="w-4 h-4" />
      case "emergency":
        return <AlertTriangle className="w-4 h-4" />
      case "presentation":
        return <Video className="w-4 h-4" />
      default:
        return <Calendar className="w-4 h-4" />
    }
  }

  const handleResponse = (requestId: string, action: "approve" | "decline" | "reschedule") => {
    setRequests(
      requests.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: action === "approve" ? "approved" : action === "decline" ? "declined" : "rescheduled",
            }
          : req,
      ),
    )
    setSelectedRequest(null)
    setResponseMessage("")
  }

  const pendingRequests = requests.filter((req) => req.status === "pending")
  const upcomingMeetings = requests.filter((req) => req.status === "approved")
  const allRequests = requests

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="w-5 h-5 mr-2" />
            Meeting Management
          </CardTitle>
          <CardDescription>Handle student meeting requests and schedule supervision sessions</CardDescription>
        </CardHeader>
      </Card>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{pendingRequests.length}</div>
              <div className="text-sm text-gray-600">Pending Requests</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{upcomingMeetings.length}</div>
              <div className="text-sm text-gray-600">Scheduled Meetings</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {requests.filter((r) => r.priority === "urgent").length}
              </div>
              <div className="text-sm text-gray-600">Urgent Requests</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {requests.filter((r) => r.meetingType === "online").length}
              </div>
              <div className="text-sm text-gray-600">Online Meetings</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">Pending Requests ({pendingRequests.length})</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled Meetings ({upcomingMeetings.length})</TabsTrigger>
          <TabsTrigger value="all">All Requests ({allRequests.length})</TabsTrigger>
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {pendingRequests.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Requests</h3>
                <p className="text-gray-600">All meeting requests have been processed.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingRequests
                .sort((a, b) => {
                  const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
                  return priorityOrder[b.priority] - priorityOrder[a.priority]
                })
                .map((request) => (
                  <Card key={request.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="text-lg font-semibold">{request.student}</h3>
                            <Badge className={getPriorityColor(request.priority)}>{request.priority} priority</Badge>
                            <Badge variant="outline" className="capitalize">
                              {getTypeIcon(request.type)}
                              <span className="ml-1">{request.type}</span>
                            </Badge>
                          </div>
                          <p className="text-gray-600 mb-3 line-clamp-1">{request.project}</p>
                          <div className="grid md:grid-cols-2 gap-4 text-sm mb-4">
                            <div>
                              <p className="text-gray-500">Requested Date & Time</p>
                              <div className="flex items-center space-x-2">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                <span className="font-medium">
                                  {new Date(request.requestedDate).toLocaleDateString()}
                                </span>
                                <Clock className="w-4 h-4 text-gray-400" />
                                <span className="font-medium">{request.requestedTime}</span>
                              </div>
                            </div>
                            <div>
                              <p className="text-gray-500">Meeting Type</p>
                              <div className="flex items-center space-x-2">
                                {request.meetingType === "online" ? (
                                  <Video className="w-4 h-4 text-gray-400" />
                                ) : (
                                  <MapPin className="w-4 h-4 text-gray-400" />
                                )}
                                <span className="font-medium capitalize">{request.meetingType}</span>
                                {request.location && <span className="text-gray-500">• {request.location}</span>}
                              </div>
                            </div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded-lg">
                            <p className="text-sm text-gray-700 line-clamp-2">{request.message}</p>
                          </div>
                        </div>
                        <div className="flex flex-col space-y-2 ml-4">
                          <Button size="sm" onClick={() => setSelectedRequest(request)}>
                            Review
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-green-50 text-green-700 border-green-200"
                            onClick={() => handleResponse(request.id, "approve")}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-red-50 text-red-700 border-red-200"
                            onClick={() => handleResponse(request.id, "decline")}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Decline
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="scheduled" className="space-y-4">
          <div className="space-y-4">
            {upcomingMeetings.map((meeting) => (
              <Card key={meeting.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold">{meeting.student}</h3>
                        <Badge className={getStatusColor(meeting.status)}>{meeting.status}</Badge>
                        <Badge variant="outline" className="capitalize">
                          {getTypeIcon(meeting.type)}
                          <span className="ml-1">{meeting.type}</span>
                        </Badge>
                      </div>
                      <p className="text-gray-600 mb-2">{meeting.project}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(meeting.requestedDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{meeting.requestedTime}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          {meeting.meetingType === "online" ? (
                            <Video className="w-4 h-4" />
                          ) : (
                            <MapPin className="w-4 h-4" />
                          )}
                          <span className="capitalize">{meeting.meetingType}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" className="bg-transparent">
                        Reschedule
                      </Button>
                      <Button size="sm" variant="outline" className="bg-transparent">
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          <div className="space-y-4">
            {allRequests.map((request) => (
              <Card key={request.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium">{request.student}</span>
                        <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                        <Badge className={getPriorityColor(request.priority)}>{request.priority}</Badge>
                      </div>
                      <p className="text-sm text-gray-600">{request.project}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(request.requestedDate).toLocaleDateString()} at {request.requestedTime}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setSelectedRequest(request)}>
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="calendar">
          <Card>
            <CardHeader>
              <CardTitle>Calendar View</CardTitle>
              <CardDescription>Visual calendar with all meetings and requests</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">Calendar Integration</p>
                <p>Interactive calendar showing all meeting requests, scheduled meetings, and availability slots.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Meeting Request Detail Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Meeting Request Details</DialogTitle>
            <DialogDescription>Review and respond to the meeting request</DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700">Student</Label>
                  <p className="text-sm">{selectedRequest.student}</p>
                  <p className="text-xs text-gray-500">{selectedRequest.studentEmail}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Project</Label>
                  <p className="text-sm">{selectedRequest.project}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Requested Date & Time</Label>
                  <p className="text-sm">
                    {new Date(selectedRequest.requestedDate).toLocaleDateString()} at {selectedRequest.requestedTime}
                  </p>
                  {selectedRequest.alternativeDate && (
                    <p className="text-xs text-gray-500">
                      Alternative: {new Date(selectedRequest.alternativeDate).toLocaleDateString()} at{" "}
                      {selectedRequest.alternativeTime}
                    </p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Meeting Type</Label>
                  <p className="text-sm capitalize">{selectedRequest.meetingType}</p>
                  {selectedRequest.location && <p className="text-xs text-gray-500">{selectedRequest.location}</p>}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">Student Message</Label>
                <div className="mt-1 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-700">{selectedRequest.message}</p>
                </div>
              </div>

              <div>
                <Label htmlFor="response">Response Message (Optional)</Label>
                <Textarea
                  id="response"
                  value={responseMessage}
                  onChange={(e) => setResponseMessage(e.target.value)}
                  placeholder="Add a message for the student..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setSelectedRequest(null)}>
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  className="bg-red-50 text-red-700 border-red-200"
                  onClick={() => handleResponse(selectedRequest.id, "decline")}
                >
                  Decline
                </Button>
                <Button
                  variant="outline"
                  className="bg-blue-50 text-blue-700 border-blue-200"
                  onClick={() => handleResponse(selectedRequest.id, "reschedule")}
                >
                  Reschedule
                </Button>
                <Button
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => handleResponse(selectedRequest.id, "approve")}
                >
                  Approve Meeting
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
