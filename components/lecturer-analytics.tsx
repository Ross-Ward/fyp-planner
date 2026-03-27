"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BarChart3, TrendingUp, Users, Clock, CheckCircle, AlertTriangle, Calendar, Star, Target } from "lucide-react"

export function LecturerAnalytics() {
  const studentPerformanceData = [
    { name: "Alice Chen", progress: 85, grade: 88, meetings: 8, onTime: 95 },
    { name: "Marcus Johnson", progress: 72, grade: 78, meetings: 6, onTime: 83 },
    { name: "Emma Rodriguez", progress: 45, grade: 65, meetings: 4, onTime: 75 },
    { name: "David Kim", progress: 90, grade: 92, meetings: 9, onTime: 100 },
    { name: "Sarah Wilson", progress: 38, grade: 58, meetings: 3, onTime: 60 },
  ]

  const monthlyStats = [
    { month: "Sep", meetings: 12, submissions: 8, avgGrade: 78 },
    { month: "Oct", meetings: 15, submissions: 12, avgGrade: 82 },
    { month: "Nov", meetings: 18, submissions: 15, avgGrade: 79 },
    { month: "Dec", meetings: 14, submissions: 10, avgGrade: 85 },
    { month: "Jan", meetings: 16, submissions: 13, avgGrade: 81 },
    { month: "Feb", meetings: 11, submissions: 9, avgGrade: 83 },
  ]

  const supervisionMetrics = {
    totalStudents: 15,
    averageProgress: 68,
    onTimeSubmissions: 78,
    meetingAttendance: 85,
    averageGrade: 81,
    completionRate: 92,
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="w-5 h-5 mr-2" />
            Supervision Analytics
          </CardTitle>
          <CardDescription>Comprehensive insights into your supervision effectiveness</CardDescription>
        </CardHeader>
      </Card>

      {/* Key Metrics Overview */}
      <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{supervisionMetrics.totalStudents}</div>
              <div className="text-sm text-gray-600">Total Students</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{supervisionMetrics.averageProgress}%</div>
              <div className="text-sm text-gray-600">Avg Progress</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{supervisionMetrics.onTimeSubmissions}%</div>
              <div className="text-sm text-gray-600">On-Time Rate</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{supervisionMetrics.meetingAttendance}%</div>
              <div className="text-sm text-gray-600">Meeting Attendance</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{supervisionMetrics.averageGrade}%</div>
              <div className="text-sm text-gray-600">Avg Grade</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{supervisionMetrics.completionRate}%</div>
              <div className="text-sm text-gray-600">Completion Rate</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="performance" className="space-y-4">
        <TabsList>
          <TabsTrigger value="performance">Student Performance</TabsTrigger>
          <TabsTrigger value="trends">Trends & Patterns</TabsTrigger>
          <TabsTrigger value="workload">Workload Analysis</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Individual Student Performance</CardTitle>
              <CardDescription>Detailed breakdown of each student's progress and performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {studentPerformanceData.map((student, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-lg">{student.name}</h3>
                      <div className="flex space-x-2">
                        <Badge variant="outline">
                          <Star className="w-3 h-3 mr-1" />
                          {student.grade}%
                        </Badge>
                        <Badge
                          className={
                            student.progress >= 80
                              ? "bg-green-100 text-green-800"
                              : student.progress >= 60
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                          }
                        >
                          {student.progress}% Progress
                        </Badge>
                      </div>
                    </div>
                    <div className="grid md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Project Progress</p>
                        <Progress value={student.progress} className="h-2" />
                        <p className="text-xs text-gray-400 mt-1">{student.progress}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Average Grade</p>
                        <Progress value={student.grade} className="h-2" />
                        <p className="text-xs text-gray-400 mt-1">{student.grade}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Meetings Attended</p>
                        <div className="flex items-center space-x-2">
                          <Users className="w-4 h-4 text-gray-400" />
                          <span className="text-sm font-medium">{student.meetings}</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">On-Time Submissions</p>
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span className="text-sm font-medium">{student.onTime}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Activity Trends</CardTitle>
                <CardDescription>Track supervision activity over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {monthlyStats.map((month, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <span className="font-medium">{month.month} 2024</span>
                      </div>
                      <div className="flex space-x-4 text-sm">
                        <div className="text-center">
                          <div className="font-medium text-blue-600">{month.meetings}</div>
                          <div className="text-gray-500">Meetings</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium text-green-600">{month.submissions}</div>
                          <div className="text-gray-500">Submissions</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium text-purple-600">{month.avgGrade}%</div>
                          <div className="text-gray-500">Avg Grade</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Performance Distribution</CardTitle>
                <CardDescription>Student performance categories</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="font-medium">Excellent (80%+)</span>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600">3 students</div>
                      <div className="text-sm text-green-500">20%</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-5 h-5 text-yellow-600" />
                      <span className="font-medium">Good (60-79%)</span>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-yellow-600">8 students</div>
                      <div className="text-sm text-yellow-500">53%</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      <span className="font-medium">Needs Support (&lt;60%)</span>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-red-600">4 students</div>
                      <div className="text-sm text-red-500">27%</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="workload" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Weekly Supervision Load</CardTitle>
                <CardDescription>Your supervision time allocation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Meetings per week</span>
                    <span className="font-medium">4.2 hours</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Feedback time per week</span>
                    <span className="font-medium">6.8 hours</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Email correspondence</span>
                    <span className="font-medium">2.1 hours</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Administrative tasks</span>
                    <span className="font-medium">1.5 hours</span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex items-center justify-between font-medium">
                      <span>Total supervision time</span>
                      <span className="text-blue-600">14.6 hours/week</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Efficiency Metrics</CardTitle>
                <CardDescription>Supervision effectiveness indicators</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Response Time (avg)</span>
                      <span className="text-sm font-medium">1.2 days</span>
                    </div>
                    <Progress value={85} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Meeting Efficiency</span>
                      <span className="text-sm font-medium">92%</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Student Satisfaction</span>
                      <span className="text-sm font-medium">4.6/5</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Project Success Rate</span>
                      <span className="text-sm font-medium">94%</span>
                    </div>
                    <Progress value={94} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>AI-Generated Insights</CardTitle>
              <CardDescription>Intelligent analysis of your supervision patterns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <TrendingUp className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900">Positive Trend Identified</h4>
                      <p className="text-sm text-blue-700 mt-1">
                        Student performance has improved by 12% over the last 3 months. Your consistent feedback
                        approach is showing excellent results.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Target className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-yellow-900">Optimization Opportunity</h4>
                      <p className="text-sm text-yellow-700 mt-1">
                        Consider scheduling shorter, more frequent meetings with struggling students. Data shows this
                        approach increases engagement by 23%.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-green-900">Best Practice Recognition</h4>
                      <p className="text-sm text-green-700 mt-1">
                        Your detailed written feedback correlates with 18% higher student satisfaction scores compared
                        to department average.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Calendar className="w-5 h-5 text-purple-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-purple-900">Workload Balance Insight</h4>
                      <p className="text-sm text-purple-700 mt-1">
                        Your supervision load is 15% above department average but with 22% better outcomes. Consider
                        sharing your methods with colleagues.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
