"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Brain,
  Lightbulb,
  TrendingUp,
  Clock,
  BookOpen,
  Users,
  Target,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Zap,
} from "lucide-react"

interface Recommendation {
  id: string
  type: "productivity" | "academic" | "timeline" | "resource" | "collaboration" | "wellness"
  priority: "high" | "medium" | "low"
  title: string
  description: string
  action: string
  impact: string
  confidence: number
  category: string
  dueDate?: string
}

const mockRecommendations: Recommendation[] = [
  {
    id: "1",
    type: "timeline",
    priority: "high",
    title: "Ethics Approval Deadline Risk",
    description:
      "Your ethics approval is due in 5 days, but similar applications typically take 7-10 days for review. Consider expediting or preparing contingency plans.",
    action: "Contact ethics committee for expedited review",
    impact: "Prevents 2-3 week project delay",
    confidence: 92,
    category: "Risk Management",
    dueDate: "2024-02-20",
  },
  {
    id: "2",
    type: "academic",
    priority: "high",
    title: "Literature Gap Identified",
    description:
      "Based on your research focus, you're missing key papers on 'Explainable AI in Education' - a growing area that could strengthen your contribution.",
    action: "Review 8 suggested papers on XAI in EdTech",
    impact: "Enhances literature review depth by 25%",
    confidence: 88,
    category: "Research Quality",
  },
  {
    id: "3",
    type: "productivity",
    priority: "medium",
    title: "Task Batching Opportunity",
    description:
      "You have 4 writing tasks scattered across different weeks. Batching similar tasks can improve focus and reduce context switching.",
    action: "Reorganize writing tasks into 2-day blocks",
    impact: "Increases writing efficiency by 30%",
    confidence: 85,
    category: "Time Management",
  },
  {
    id: "4",
    type: "resource",
    priority: "medium",
    title: "Conference Opportunity",
    description:
      "AIED 2024 call for papers deadline is March 15th. Your research aligns well with their 'Personalized Learning' track.",
    action: "Prepare conference paper submission",
    impact: "Potential publication and networking",
    confidence: 78,
    category: "Academic Opportunities",
  },
  {
    id: "5",
    type: "collaboration",
    priority: "medium",
    title: "Expert Interview Suggestion",
    description:
      "Dr. Maria Rodriguez at Stanford has published extensively on ML recommendation systems in education. An interview could provide valuable insights.",
    action: "Reach out for expert interview",
    impact: "Adds expert validation to methodology",
    confidence: 82,
    category: "Research Enhancement",
  },
  {
    id: "6",
    type: "wellness",
    priority: "low",
    title: "Workload Balance Alert",
    description:
      "You've scheduled 45+ hours of work for next week. Research shows productivity decreases after 40 hours. Consider redistributing tasks.",
    action: "Rebalance weekly workload to 35-40 hours",
    impact: "Maintains sustainable productivity",
    confidence: 90,
    category: "Work-Life Balance",
  },
  {
    id: "7",
    type: "academic",
    priority: "medium",
    title: "Methodology Validation Needed",
    description:
      "Your mixed-methods approach would benefit from a pilot study with 5-10 participants before the main data collection phase.",
    action: "Design and conduct pilot study",
    impact: "Reduces main study risks by 60%",
    confidence: 87,
    category: "Research Methodology",
  },
  {
    id: "8",
    type: "resource",
    priority: "low",
    title: "Tool Recommendation",
    description:
      "Based on your data analysis needs, consider using ATLAS.ti for qualitative coding instead of manual methods. It could save 15+ hours.",
    action: "Explore ATLAS.ti for qualitative analysis",
    impact: "Saves 15+ hours of manual coding",
    confidence: 75,
    category: "Research Tools",
  },
]

export function AIRecommendations() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>(mockRecommendations)
  const [filter, setFilter] = useState<string>("all")
  const [dismissedIds, setDismissedIds] = useState<string[]>([])

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "productivity":
        return <Zap className="w-4 h-4" />
      case "academic":
        return <BookOpen className="w-4 h-4" />
      case "timeline":
        return <Clock className="w-4 h-4" />
      case "resource":
        return <Target className="w-4 h-4" />
      case "collaboration":
        return <Users className="w-4 h-4" />
      case "wellness":
        return <CheckCircle className="w-4 h-4" />
      default:
        return <Lightbulb className="w-4 h-4" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "productivity":
        return "bg-yellow-100 text-yellow-800"
      case "academic":
        return "bg-blue-100 text-blue-800"
      case "timeline":
        return "bg-red-100 text-red-800"
      case "resource":
        return "bg-green-100 text-green-800"
      case "collaboration":
        return "bg-purple-100 text-purple-800"
      case "wellness":
        return "bg-indigo-100 text-indigo-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-red-200 bg-red-50"
      case "medium":
        return "border-yellow-200 bg-yellow-50"
      case "low":
        return "border-green-200 bg-green-50"
      default:
        return "border-gray-200 bg-gray-50"
    }
  }

  const filteredRecommendations = recommendations.filter(
    (rec) => !dismissedIds.includes(rec.id) && (filter === "all" || rec.type === filter),
  )

  const dismissRecommendation = (id: string) => {
    setDismissedIds([...dismissedIds, id])
  }

  const implementRecommendation = (id: string) => {
    // In a real app, this would trigger the actual implementation
    console.log(`Implementing recommendation: ${id}`)
    dismissRecommendation(id)
  }

  return (
    <div className="space-y-6">
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
        <CardHeader>
          <CardTitle className="flex items-center text-blue-900">
            <Brain className="w-6 h-6 mr-2" />
            AI-Powered Recommendations
          </CardTitle>
          <CardDescription className="text-blue-700">
            Personalized suggestions to optimize your research project based on your progress, deadlines, and academic
            best practices.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button variant={filter === "all" ? "default" : "outline"} size="sm" onClick={() => setFilter("all")}>
          All ({filteredRecommendations.length})
        </Button>
        {["productivity", "academic", "timeline", "resource", "collaboration", "wellness"].map((type) => {
          const count = recommendations.filter((r) => r.type === type && !dismissedIds.includes(r.id)).length
          return (
            <Button
              key={type}
              variant={filter === type ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(type)}
              className="capitalize"
            >
              {type} ({count})
            </Button>
          )
        })}
      </div>

      {/* High Priority Alert */}
      {filteredRecommendations.some((r) => r.priority === "high") && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Urgent Action Required:</strong> You have{" "}
            {filteredRecommendations.filter((r) => r.priority === "high").length} high-priority recommendations that
            need immediate attention.
          </AlertDescription>
        </Alert>
      )}

      {/* Recommendations Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {filteredRecommendations
          .sort((a, b) => {
            const priorityOrder = { high: 3, medium: 2, low: 1 }
            return priorityOrder[b.priority] - priorityOrder[a.priority]
          })
          .map((recommendation) => (
            <Card key={recommendation.id} className={`${getPriorityColor(recommendation.priority)} border-l-4`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Badge className={getTypeColor(recommendation.type)}>
                      {getTypeIcon(recommendation.type)}
                      <span className="ml-1 capitalize">{recommendation.type}</span>
                    </Badge>
                    <Badge
                      variant={
                        recommendation.priority === "high"
                          ? "destructive"
                          : recommendation.priority === "medium"
                            ? "default"
                            : "secondary"
                      }
                    >
                      {recommendation.priority} priority
                    </Badge>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-600">{recommendation.confidence}%</div>
                    <div className="text-xs text-gray-500">confidence</div>
                  </div>
                </div>
                <CardTitle className="text-lg">{recommendation.title}</CardTitle>
                <CardDescription className="text-sm">{recommendation.category}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-700">{recommendation.description}</p>

                <div className="bg-white p-3 rounded-lg border">
                  <div className="flex items-center space-x-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">Expected Impact</span>
                  </div>
                  <p className="text-sm text-green-700">{recommendation.impact}</p>
                </div>

                {recommendation.dueDate && (
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>Due: {new Date(recommendation.dueDate).toLocaleDateString()}</span>
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button size="sm" onClick={() => implementRecommendation(recommendation.id)} className="flex-1">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    {recommendation.action}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => dismissRecommendation(recommendation.id)}>
                    Dismiss
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>

      {filteredRecommendations.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">All Caught Up!</h3>
            <p className="text-gray-600">
              {filter === "all"
                ? "You've addressed all current recommendations. Great work!"
                : `No ${filter} recommendations at this time.`}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
