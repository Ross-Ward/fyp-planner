"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, CheckCircle, Download, Edit, Home, ArrowRight } from "lucide-react"
import Link from "next/link"

interface Milestone {
  id: string
  title: string
  description: string
  startDate: string
  endDate: string
  duration: number
  progress: number
  status: "completed" | "in-progress" | "upcoming" | "overdue"
  dependencies: string[]
  tasks: string[]
}

const mockMilestones: Milestone[] = [
  {
    id: "1",
    title: "Project Proposal",
    description: "Complete and submit initial project proposal",
    startDate: "2024-09-01",
    endDate: "2024-09-15",
    duration: 14,
    progress: 100,
    status: "completed",
    dependencies: [],
    tasks: ["Literature search", "Proposal writing", "Supervisor review", "Final submission"],
  },
  {
    id: "2",
    title: "Literature Review",
    description: "Comprehensive review of existing research",
    startDate: "2024-09-16",
    endDate: "2024-10-15",
    duration: 30,
    progress: 75,
    status: "in-progress",
    dependencies: ["1"],
    tasks: ["Database searches", "Paper analysis", "Synthesis writing", "Citation management"],
  },
  {
    id: "3",
    title: "Methodology Design",
    description: "Design research methodology and data collection plan",
    startDate: "2024-10-01",
    endDate: "2024-10-30",
    duration: 30,
    progress: 45,
    status: "in-progress",
    dependencies: ["2"],
    tasks: ["Method selection", "Ethics approval", "Tool development", "Pilot testing"],
  },
  {
    id: "4",
    title: "Data Collection",
    description: "Collect primary and secondary data",
    startDate: "2024-11-01",
    endDate: "2024-12-15",
    duration: 45,
    progress: 0,
    status: "upcoming",
    dependencies: ["3"],
    tasks: ["Participant recruitment", "Data gathering", "Quality checks", "Data organization"],
  },
  {
    id: "5",
    title: "Data Analysis",
    description: "Analyze collected data and generate insights",
    startDate: "2024-12-16",
    endDate: "2025-01-15",
    duration: 30,
    progress: 0,
    status: "upcoming",
    dependencies: ["4"],
    tasks: ["Statistical analysis", "Qualitative coding", "Result interpretation", "Visualization"],
  },
  {
    id: "6",
    title: "Thesis Writing",
    description: "Write complete thesis document",
    startDate: "2025-01-16",
    endDate: "2025-02-28",
    duration: 43,
    progress: 0,
    status: "upcoming",
    dependencies: ["5"],
    tasks: ["Chapter drafting", "Supervisor feedback", "Revisions", "Final formatting"],
  },
  {
    id: "7",
    title: "Final Submission & Viva",
    description: "Submit thesis and prepare for viva presentation",
    startDate: "2025-03-01",
    endDate: "2025-03-15",
    duration: 14,
    progress: 0,
    status: "upcoming",
    dependencies: ["6"],
    tasks: ["Thesis submission", "Viva preparation", "Presentation practice", "Defense"],
  },
]

export default function TimelinePage() {
  const [milestones] = useState<Milestone[]>(mockMilestones)
  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null)

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500"
      case "in-progress":
        return "bg-blue-500"
      case "upcoming":
        return "bg-gray-400"
      case "overdue":
        return "bg-red-500"
      default:
        return "bg-gray-400"
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-800">Completed</Badge>
      case "in-progress":
        return <Badge className="bg-blue-100 text-blue-800">In Progress</Badge>
      case "upcoming":
        return <Badge className="bg-gray-100 text-gray-800">Upcoming</Badge>
      case "overdue":
        return <Badge className="bg-red-100 text-red-800">Overdue</Badge>
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  const overallProgress = Math.round(milestones.reduce((acc, m) => acc + m.progress, 0) / milestones.length)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">Project Timeline</h1>
            </Link>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                <Edit className="w-4 h-4 mr-2" />
                Edit Timeline
              </Button>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" asChild>
                <Link href="/">
                  <Home className="w-4 h-4 mr-2" />
                  Home
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Project Overview */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  Machine Learning Applications in Educational Technology
                </h1>
                <p className="text-gray-600">September 2024 - March 2025 • 20 weeks</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-blue-600">{overallProgress}%</div>
                <div className="text-sm text-gray-500">Overall Progress</div>
              </div>
            </div>
            <Progress value={overallProgress} className="h-2" />
          </div>

          <Tabs defaultValue="timeline" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="timeline">Timeline View</TabsTrigger>
              <TabsTrigger value="gantt">Gantt Chart</TabsTrigger>
              <TabsTrigger value="calendar">Calendar View</TabsTrigger>
            </TabsList>

            <TabsContent value="timeline" className="space-y-6">
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Timeline */}
                <div className="lg:col-span-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Project Milestones</CardTitle>
                      <CardDescription>Track your progress through each phase of your research project</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        {milestones.map((milestone, index) => (
                          <div key={milestone.id} className="relative">
                            {/* Timeline line */}
                            {index < milestones.length - 1 && (
                              <div className="absolute left-6 top-12 w-0.5 h-16 bg-gray-200"></div>
                            )}

                            <div
                              className="flex items-start space-x-4 cursor-pointer hover:bg-gray-50 p-3 rounded-lg transition-colors"
                              onClick={() => setSelectedMilestone(milestone)}
                            >
                              {/* Status indicator */}
                              <div
                                className={`w-3 h-3 rounded-full ${getStatusColor(milestone.status)} mt-2 flex-shrink-0`}
                              ></div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-2">
                                  <h3 className="font-semibold text-gray-900">{milestone.title}</h3>
                                  {getStatusBadge(milestone.status)}
                                </div>
                                <p className="text-sm text-gray-600 mb-2">{milestone.description}</p>
                                <div className="flex items-center space-x-4 text-xs text-gray-500">
                                  <span className="flex items-center">
                                    <Calendar className="w-3 h-3 mr-1" />
                                    {milestone.startDate} - {milestone.endDate}
                                  </span>
                                  <span className="flex items-center">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {milestone.duration} days
                                  </span>
                                </div>
                                {milestone.progress > 0 && (
                                  <div className="mt-2">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                      <span>Progress</span>
                                      <span>{milestone.progress}%</span>
                                    </div>
                                    <Progress value={milestone.progress} className="h-1" />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Milestone Details */}
                <div>
                  <Card>
                    <CardHeader>
                      <CardTitle>{selectedMilestone ? selectedMilestone.title : "Select a Milestone"}</CardTitle>
                      <CardDescription>
                        {selectedMilestone ? "Detailed breakdown and tasks" : "Click on a milestone to view details"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {selectedMilestone ? (
                        <div className="space-y-4">
                          <div>
                            <h4 className="font-semibold text-sm text-gray-700 mb-2">Status</h4>
                            {getStatusBadge(selectedMilestone.status)}
                          </div>

                          <div>
                            <h4 className="font-semibold text-sm text-gray-700 mb-2">Duration</h4>
                            <p className="text-sm">{selectedMilestone.duration} days</p>
                          </div>

                          <div>
                            <h4 className="font-semibold text-sm text-gray-700 mb-2">Progress</h4>
                            <div className="flex items-center space-x-2">
                              <Progress value={selectedMilestone.progress} className="flex-1" />
                              <span className="text-sm font-medium">{selectedMilestone.progress}%</span>
                            </div>
                          </div>

                          <div>
                            <h4 className="font-semibold text-sm text-gray-700 mb-2">Key Tasks</h4>
                            <ul className="space-y-1">
                              {selectedMilestone.tasks.map((task, index) => (
                                <li key={index} className="flex items-center space-x-2 text-sm">
                                  <CheckCircle className="w-3 h-3 text-green-500" />
                                  <span>{task}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {selectedMilestone.dependencies.length > 0 && (
                            <div>
                              <h4 className="font-semibold text-sm text-gray-700 mb-2">Dependencies</h4>
                              <p className="text-sm text-gray-600">
                                Depends on: {selectedMilestone.dependencies.join(", ")}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                          <p>Select a milestone from the timeline to view detailed information and tasks.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Quick Stats */}
                  <Card className="mt-6">
                    <CardHeader>
                      <CardTitle>Quick Stats</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Completed</span>
                          <span className="font-semibold">
                            {milestones.filter((m) => m.status === "completed").length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">In Progress</span>
                          <span className="font-semibold">
                            {milestones.filter((m) => m.status === "in-progress").length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Upcoming</span>
                          <span className="font-semibold">
                            {milestones.filter((m) => m.status === "upcoming").length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Total Duration</span>
                          <span className="font-semibold">20 weeks</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="gantt">
              <Card>
                <CardHeader>
                  <CardTitle>Gantt Chart View</CardTitle>
                  <CardDescription>Visual representation of project timeline with dependencies</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-gray-500">
                    <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium mb-2">Interactive Gantt Chart</p>
                    <p>
                      This feature would show an interactive Gantt chart with drag-and-drop milestone editing,
                      dependency visualization, and resource allocation.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="calendar">
              <Card>
                <CardHeader>
                  <CardTitle>Calendar View</CardTitle>
                  <CardDescription>Monthly calendar with deadlines and milestones</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-gray-500">
                    <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium mb-2">Calendar Integration</p>
                    <p>
                      This feature would show a monthly calendar view with all deadlines, supervisor meetings, and
                      milestone dates clearly marked.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Action Buttons */}
          <div className="flex justify-center space-x-4 mt-8">
            <Button asChild variant="outline">
              <Link href="/research-plan">View Research Plan</Link>
            </Button>
            <Button
              asChild
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Link href="/dashboard">
                Go to Dashboard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
