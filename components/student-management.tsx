"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Users,
  Search,
  Filter,
  Calendar,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Mail,
  Phone,
} from "lucide-react"

interface Student {
  id: string
  name: string
  email: string
  phone: string
  project: string
  startDate: string
  expectedCompletion: string
  progress: number
  status: "on-track" | "behind" | "ahead" | "at-risk"
  lastMeeting: string
  nextMeeting: string
  milestone: string
  supervisor: string
  year: string
  department: string
}

const mockStudents: Student[] = [
  {
    id: "1",
    name: "Alice Chen",
    email: "alice.chen@university.edu",
    phone: "+1 (555) 123-4567",
    project: "Machine Learning Applications in Educational Assessment",
    startDate: "2024-09-01",
    expectedCompletion: "2025-05-15",
    progress: 85,
    status: "on-track",
    lastMeeting: "2024-01-28",
    nextMeeting: "2024-02-08",
    milestone: "Data Analysis",
    supervisor: "Dr. Sarah Johnson",
    year: "Final Year",
    department: "Computer Science",
  },
  {
    id: "2",
    name: "Marcus Johnson",
    email: "marcus.j@university.edu",
    phone: "+1 (555) 234-5678",
    project: "Blockchain Technology in Academic Credential Verification",
    startDate: "2024-09-01",
    expectedCompletion: "2025-05-15",
    progress: 72,
    status: "on-track",
    lastMeeting: "2024-02-01",
    nextMeeting: "2024-02-09",
    milestone: "Implementation",
    supervisor: "Dr. Sarah Johnson",
    year: "Final Year",
    department: "Computer Science",
  },
  {
    id: "3",
    name: "Emma Rodriguez",
    email: "emma.rodriguez@university.edu",
    phone: "+1 (555) 345-6789",
    project: "Virtual Reality Learning Environments for STEM Education",
    startDate: "2024-09-01",
    expectedCompletion: "2025-05-15",
    progress: 45,
    status: "behind",
    lastMeeting: "2024-01-25",
    nextMeeting: "2024-02-10",
    milestone: "Literature Review",
    supervisor: "Dr. Sarah Johnson",
    year: "Final Year",
    department: "Computer Science",
  },
  {
    id: "4",
    name: "David Kim",
    email: "david.kim@university.edu",
    phone: "+1 (555) 456-7890",
    project: "AI-Powered Personalized Learning Recommendation Systems",
    startDate: "2024-09-01",
    expectedCompletion: "2025-05-15",
    progress: 90,
    status: "ahead",
    lastMeeting: "2024-02-02",
    nextMeeting: "2024-02-12",
    milestone: "Thesis Writing",
    supervisor: "Dr. Sarah Johnson",
    year: "Final Year",
    department: "Computer Science",
  },
  {
    id: "5",
    name: "Sarah Wilson",
    email: "sarah.wilson@university.edu",
    phone: "+1 (555) 567-8901",
    project: "Cybersecurity in Educational Technology Platforms",
    startDate: "2024-09-01",
    expectedCompletion: "2025-05-15",
    progress: 38,
    status: "at-risk",
    lastMeeting: "2024-01-20",
    nextMeeting: "2024-02-07",
    milestone: "Methodology",
    supervisor: "Dr. Sarah Johnson",
    year: "Final Year",
    department: "Computer Science",
  },
]

export function StudentManagement() {
  const [students] = useState<Student[]>(mockStudents)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.project.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || student.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on-track":
        return "bg-green-100 text-green-800"
      case "behind":
        return "bg-yellow-100 text-yellow-800"
      case "ahead":
        return "bg-blue-100 text-blue-800"
      case "at-risk":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "on-track":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "behind":
        return <Clock className="w-4 h-4 text-yellow-500" />
      case "ahead":
        return <TrendingUp className="w-4 h-4 text-blue-500" />
      case "at-risk":
        return <AlertTriangle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-500" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="w-5 h-5 mr-2" />
            Student Management
          </CardTitle>
          <CardDescription>Monitor and manage your supervised students</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search students or projects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Students</SelectItem>
                  <SelectItem value="on-track">On Track</SelectItem>
                  <SelectItem value="behind">Behind Schedule</SelectItem>
                  <SelectItem value="ahead">Ahead of Schedule</SelectItem>
                  <SelectItem value="at-risk">At Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student Statistics */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {students.filter((s) => s.status === "on-track").length}
              </div>
              <div className="text-sm text-gray-600">On Track</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {students.filter((s) => s.status === "behind").length}
              </div>
              <div className="text-sm text-gray-600">Behind</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {students.filter((s) => s.status === "ahead").length}
              </div>
              <div className="text-sm text-gray-600">Ahead</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {students.filter((s) => s.status === "at-risk").length}
              </div>
              <div className="text-sm text-gray-600">At Risk</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="list" className="space-y-4">
        <TabsList>
          <TabsTrigger value="list">Student List</TabsTrigger>
          <TabsTrigger value="progress">Progress Overview</TabsTrigger>
          <TabsTrigger value="timeline">Timeline View</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          <div className="grid gap-4">
            {filteredStudents.map((student) => (
              <Card key={student.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold">{student.name}</h3>
                        <Badge className={getStatusColor(student.status)}>
                          {getStatusIcon(student.status)}
                          <span className="ml-1 capitalize">{student.status.replace("-", " ")}</span>
                        </Badge>
                      </div>
                      <p className="text-gray-600 mb-3 line-clamp-1">{student.project}</p>
                      <div className="grid md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Current Milestone</p>
                          <p className="font-medium">{student.milestone}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Next Meeting</p>
                          <p className="font-medium">{new Date(student.nextMeeting).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Progress</p>
                          <div className="flex items-center space-x-2">
                            <Progress value={student.progress} className="flex-1 h-2" />
                            <span className="font-medium">{student.progress}%</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-gray-500">Expected Completion</p>
                          <p className="font-medium">{new Date(student.expectedCompletion).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-2 ml-4">
                      <Button size="sm" onClick={() => setSelectedStudent(student)}>
                        View Details
                      </Button>
                      <Button size="sm" variant="outline" className="bg-transparent">
                        <MessageSquare className="w-4 h-4 mr-1" />
                        Message
                      </Button>
                      <Button size="sm" variant="outline" className="bg-transparent">
                        <Calendar className="w-4 h-4 mr-1" />
                        Schedule
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="progress">
          <Card>
            <CardHeader>
              <CardTitle>Progress Overview</CardTitle>
              <CardDescription>Visual representation of all student progress</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {filteredStudents.map((student) => (
                  <div key={student.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-medium">{student.name}</span>
                        <p className="text-sm text-gray-500">{student.milestone}</p>
                      </div>
                      <div className="text-right">
                        <Badge className={getStatusColor(student.status)}>{student.status.replace("-", " ")}</Badge>
                        <p className="text-sm text-gray-500 mt-1">{student.progress}%</p>
                      </div>
                    </div>
                    <Progress value={student.progress} className="h-3" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>Timeline View</CardTitle>
              <CardDescription>Student project timelines and milestones</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">Timeline Visualization</p>
                <p>Interactive timeline showing all student project phases, deadlines, and milestones.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Student Detail Modal would go here */}
      {selectedStudent && (
        <Card className="fixed inset-4 z-50 bg-white shadow-2xl rounded-lg overflow-auto">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between">
              <CardTitle>{selectedStudent.name}</CardTitle>
              <Button variant="outline" onClick={() => setSelectedStudent(null)}>
                Close
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-3">Contact Information</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span>{selectedStudent.email}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span>{selectedStudent.phone}</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-3">Project Details</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-500">Project:</span>
                    <p className="font-medium">{selectedStudent.project}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Start Date:</span>
                    <p>{new Date(selectedStudent.startDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Expected Completion:</span>
                    <p>{new Date(selectedStudent.expectedCompletion).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
