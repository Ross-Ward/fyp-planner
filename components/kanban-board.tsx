"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Calendar,
  Flag,
  Clock,
  AlertTriangle,
  CheckCircle,
  Brain,
  Lightbulb,
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface Task {
  id: string
  title: string
  description: string
  priority: "low" | "medium" | "high" | "urgent"
  dueDate: string
  assignee: string
  milestone: string
  tags: string[]
  estimatedHours: number
  status: "backlog" | "todo" | "in-progress" | "review" | "done"
  createdAt: string
  updatedAt: string
}

interface Column {
  id: string
  title: string
  color: string
  tasks: Task[]
}

const initialTasks: Task[] = [
  {
    id: "1",
    title: "Complete literature review draft",
    description:
      "Write comprehensive literature review covering ML in EdTech, focusing on personalized learning systems and student performance prediction.",
    priority: "high",
    dueDate: "2024-02-15",
    assignee: "You",
    milestone: "Literature Review",
    tags: ["writing", "research", "critical"],
    estimatedHours: 20,
    status: "in-progress",
    createdAt: "2024-01-15",
    updatedAt: "2024-02-01",
  },
  {
    id: "2",
    title: "Submit ethics approval form",
    description:
      "Complete and submit ethics approval form for user studies. Include participant information sheets and consent forms.",
    priority: "urgent",
    dueDate: "2024-02-20",
    assignee: "You",
    milestone: "Methodology Design",
    tags: ["ethics", "forms", "deadline"],
    estimatedHours: 8,
    status: "todo",
    createdAt: "2024-01-20",
    updatedAt: "2024-01-20",
  },
  {
    id: "3",
    title: "Design ML algorithm architecture",
    description:
      "Create detailed architecture for the recommendation system, including data flow, algorithm selection, and evaluation metrics.",
    priority: "high",
    dueDate: "2024-02-25",
    assignee: "You",
    milestone: "System Design",
    tags: ["technical", "architecture", "ml"],
    estimatedHours: 15,
    status: "todo",
    createdAt: "2024-01-25",
    updatedAt: "2024-01-25",
  },
  {
    id: "4",
    title: "Schedule supervisor meeting",
    description:
      "Schedule bi-weekly meeting with Dr. Johnson to discuss literature review progress and methodology planning.",
    priority: "medium",
    dueDate: "2024-02-12",
    assignee: "You",
    milestone: "General",
    tags: ["meeting", "supervisor"],
    estimatedHours: 1,
    status: "backlog",
    createdAt: "2024-02-01",
    updatedAt: "2024-02-01",
  },
  {
    id: "5",
    title: "Finalize project proposal",
    description: "Complete final revisions to project proposal based on supervisor feedback and submit to department.",
    priority: "medium",
    dueDate: "2024-01-30",
    assignee: "You",
    milestone: "Project Proposal",
    tags: ["proposal", "writing"],
    estimatedHours: 6,
    status: "done",
    createdAt: "2024-01-10",
    updatedAt: "2024-01-28",
  },
  {
    id: "6",
    title: "Set up development environment",
    description: "Install and configure Python, TensorFlow, Jupyter, and other required tools for system development.",
    priority: "medium",
    dueDate: "2024-02-05",
    assignee: "You",
    milestone: "System Design",
    tags: ["setup", "technical"],
    estimatedHours: 4,
    status: "done",
    createdAt: "2024-01-15",
    updatedAt: "2024-02-03",
  },
  {
    id: "7",
    title: "Review methodology chapter draft",
    description: "Review and provide feedback on methodology chapter draft from supervisor.",
    priority: "low",
    dueDate: "2024-02-18",
    assignee: "Dr. Johnson",
    milestone: "Methodology Design",
    tags: ["review", "feedback"],
    estimatedHours: 3,
    status: "review",
    createdAt: "2024-02-01",
    updatedAt: "2024-02-01",
  },
]

const columns: Column[] = [
  { id: "backlog", title: "Backlog", color: "bg-gray-100", tasks: [] },
  { id: "todo", title: "To Do", color: "bg-blue-100", tasks: [] },
  { id: "in-progress", title: "In Progress", color: "bg-yellow-100", tasks: [] },
  { id: "review", title: "Review", color: "bg-purple-100", tasks: [] },
  { id: "done", title: "Done", color: "bg-green-100", tasks: [] },
]

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [isAddingTask, setIsAddingTask] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [newTask, setNewTask] = useState<Partial<Task>>({
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
    assignee: "You",
    milestone: "",
    tags: [],
    estimatedHours: 1,
    status: "backlog",
  })

  // Organize tasks by status
  const organizedColumns = columns.map((column) => ({
    ...column,
    tasks: tasks.filter((task) => task.status === column.id),
  }))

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

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "urgent":
        return <AlertTriangle className="w-3 h-3" />
      case "high":
        return <Flag className="w-3 h-3" />
      case "medium":
        return <Clock className="w-3 h-3" />
      case "low":
        return <CheckCircle className="w-3 h-3" />
      default:
        return <Clock className="w-3 h-3" />
    }
  }

  const addTask = () => {
    if (!newTask.title) return

    const task: Task = {
      id: Date.now().toString(),
      title: newTask.title!,
      description: newTask.description || "",
      priority: newTask.priority as Task["priority"],
      dueDate: newTask.dueDate || "",
      assignee: newTask.assignee || "You",
      milestone: newTask.milestone || "",
      tags: newTask.tags || [],
      estimatedHours: newTask.estimatedHours || 1,
      status: newTask.status as Task["status"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    setTasks([...tasks, task])
    setNewTask({
      title: "",
      description: "",
      priority: "medium",
      dueDate: "",
      assignee: "You",
      milestone: "",
      tags: [],
      estimatedHours: 1,
      status: "backlog",
    })
    setIsAddingTask(false)
  }

  const updateTask = (updatedTask: Task) => {
    setTasks(
      tasks.map((task) =>
        task.id === updatedTask.id ? { ...updatedTask, updatedAt: new Date().toISOString() } : task,
      ),
    )
    setEditingTask(null)
  }

  const deleteTask = (taskId: string) => {
    setTasks(tasks.filter((task) => task.id !== taskId))
  }

  const moveTask = (taskId: string, newStatus: Task["status"]) => {
    setTasks(
      tasks.map((task) =>
        task.id === taskId ? { ...task, status: newStatus, updatedAt: new Date().toISOString() } : task,
      ),
    )
  }

  const getRecommendations = () => {
    const overdueTasks = tasks.filter((task) => new Date(task.dueDate) < new Date() && task.status !== "done")
    const urgentTasks = tasks.filter((task) => task.priority === "urgent")
    const inProgressTasks = tasks.filter((task) => task.status === "in-progress")

    const recommendations = []

    if (overdueTasks.length > 0) {
      recommendations.push({
        type: "warning",
        title: "Overdue Tasks Detected",
        message: `You have ${overdueTasks.length} overdue task(s). Consider reprioritizing or extending deadlines.`,
        action: "Review overdue tasks",
      })
    }

    if (urgentTasks.length > 3) {
      recommendations.push({
        type: "alert",
        title: "Too Many Urgent Tasks",
        message: "Having too many urgent tasks may indicate poor planning. Consider redistributing priorities.",
        action: "Rebalance priorities",
      })
    }

    if (inProgressTasks.length > 5) {
      recommendations.push({
        type: "info",
        title: "Focus Recommendation",
        message: "You have many tasks in progress. Consider focusing on fewer tasks to improve completion rate.",
        action: "Reduce WIP limit",
      })
    }

    if (tasks.filter((t) => t.status === "backlog").length === 0) {
      recommendations.push({
        type: "success",
        title: "Plan Ahead",
        message: "Your backlog is empty. Consider adding upcoming tasks to maintain project momentum.",
        action: "Add future tasks",
      })
    }

    return recommendations
  }

  const recommendations = getRecommendations()

  return (
    <div className="space-y-6">
      {/* AI Recommendations */}
      {recommendations.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center text-blue-800">
              <Brain className="w-5 h-5 mr-2" />
              AI Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-white rounded-lg border">
                  <Lightbulb className="w-4 h-4 text-blue-600 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-medium text-sm text-blue-900">{rec.title}</h4>
                    <p className="text-sm text-blue-700 mt-1">{rec.message}</p>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs bg-transparent">
                    {rec.action}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Kanban Board Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Task Board</h2>
          <p className="text-gray-600">Manage your research project tasks with drag-and-drop simplicity</p>
        </div>
        <Button onClick={() => setIsAddingTask(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Task
        </Button>
      </div>

      {/* Board Statistics */}
      <div className="grid grid-cols-5 gap-4">
        {organizedColumns.map((column) => (
          <Card key={column.id} className="text-center">
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-gray-900">{column.tasks.length}</div>
              <div className="text-sm text-gray-600">{column.title}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-5 gap-4 min-h-[600px]">
        {organizedColumns.map((column) => (
          <div key={column.id} className="space-y-3">
            <div className={`${column.color} p-3 rounded-lg`}>
              <h3 className="font-semibold text-gray-800">{column.title}</h3>
              <p className="text-sm text-gray-600">{column.tasks.length} tasks</p>
            </div>

            <div className="space-y-3 min-h-[500px]">
              {column.tasks.map((task) => (
                <Card key={task.id} className="cursor-move hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-sm line-clamp-2">{task.title}</h4>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                            <MoreHorizontal className="w-3 h-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditingTask(task)}>
                            <Edit className="w-3 h-3 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => deleteTask(task.id)} className="text-red-600">
                            <Trash2 className="w-3 h-3 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {task.description && <p className="text-xs text-gray-600 mb-3 line-clamp-2">{task.description}</p>}

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge className={`${getPriorityColor(task.priority)} text-xs`}>
                          {getPriorityIcon(task.priority)}
                          <span className="ml-1">{task.priority}</span>
                        </Badge>
                        {task.estimatedHours && <span className="text-xs text-gray-500">{task.estimatedHours}h</span>}
                      </div>

                      {task.dueDate && (
                        <div className="flex items-center text-xs text-gray-500">
                          <Calendar className="w-3 h-3 mr-1" />
                          {new Date(task.dueDate).toLocaleDateString()}
                        </div>
                      )}

                      {task.milestone && (
                        <Badge variant="outline" className="text-xs">
                          {task.milestone}
                        </Badge>
                      )}

                      {task.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {task.tags.slice(0, 2).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {task.tags.length > 2 && (
                            <Badge variant="secondary" className="text-xs">
                              +{task.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Quick Move Buttons */}
                    <div className="flex gap-1 mt-3">
                      {column.id !== "backlog" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-6 bg-transparent"
                          onClick={() => {
                            const prevStatus = columns[columns.findIndex((c) => c.id === column.id) - 1]?.id
                            if (prevStatus) moveTask(task.id, prevStatus as Task["status"])
                          }}
                        >
                          ←
                        </Button>
                      )}
                      {column.id !== "done" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-6 bg-transparent"
                          onClick={() => {
                            const nextStatus = columns[columns.findIndex((c) => c.id === column.id) + 1]?.id
                            if (nextStatus) moveTask(task.id, nextStatus as Task["status"])
                          }}
                        >
                          →
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Add Task Dialog */}
      <Dialog open={isAddingTask} onOpenChange={setIsAddingTask}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Task</DialogTitle>
            <DialogDescription>Create a new task for your research project</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Task Title *</Label>
                <Input
                  id="title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="Enter task title"
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={newTask.status}
                  onValueChange={(value) => setNewTask({ ...newTask, status: value as Task["status"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="backlog">Backlog</SelectItem>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                placeholder="Describe the task in detail"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={newTask.priority}
                  onValueChange={(value) => setNewTask({ ...newTask, priority: value as Task["priority"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="dueDate">Due Date</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="estimatedHours">Estimated Hours</Label>
                <Input
                  id="estimatedHours"
                  type="number"
                  min="1"
                  value={newTask.estimatedHours}
                  onChange={(e) => setNewTask({ ...newTask, estimatedHours: Number.parseInt(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="milestone">Milestone</Label>
                <Select
                  value={newTask.milestone}
                  onValueChange={(value) => setNewTask({ ...newTask, milestone: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select milestone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Project Proposal">Project Proposal</SelectItem>
                    <SelectItem value="Literature Review">Literature Review</SelectItem>
                    <SelectItem value="Methodology Design">Methodology Design</SelectItem>
                    <SelectItem value="Data Collection">Data Collection</SelectItem>
                    <SelectItem value="Data Analysis">Data Analysis</SelectItem>
                    <SelectItem value="Thesis Writing">Thesis Writing</SelectItem>
                    <SelectItem value="Final Submission">Final Submission</SelectItem>
                    <SelectItem value="General">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="assignee">Assignee</Label>
                <Select value={newTask.assignee} onValueChange={(value) => setNewTask({ ...newTask, assignee: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="You">You</SelectItem>
                    <SelectItem value="Dr. Johnson">Dr. Johnson</SelectItem>
                    <SelectItem value="Research Team">Research Team</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                value={newTask.tags?.join(", ")}
                onChange={(e) =>
                  setNewTask({
                    ...newTask,
                    tags: e.target.value
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="research, writing, technical"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setIsAddingTask(false)}>
              Cancel
            </Button>
            <Button onClick={addTask} disabled={!newTask.title}>
              Add Task
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Task Dialog */}
      <Dialog open={!!editingTask} onOpenChange={() => setEditingTask(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>Update task details</DialogDescription>
          </DialogHeader>

          {editingTask && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-title">Task Title *</Label>
                  <Input
                    id="edit-title"
                    value={editingTask.title}
                    onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-status">Status</Label>
                  <Select
                    value={editingTask.status}
                    onValueChange={(value) => setEditingTask({ ...editingTask, status: value as Task["status"] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="backlog">Backlog</SelectItem>
                      <SelectItem value="todo">To Do</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="review">Review</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editingTask.description}
                  onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="edit-priority">Priority</Label>
                  <Select
                    value={editingTask.priority}
                    onValueChange={(value) => setEditingTask({ ...editingTask, priority: value as Task["priority"] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="edit-dueDate">Due Date</Label>
                  <Input
                    id="edit-dueDate"
                    type="date"
                    value={editingTask.dueDate}
                    onChange={(e) => setEditingTask({ ...editingTask, dueDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-estimatedHours">Estimated Hours</Label>
                  <Input
                    id="edit-estimatedHours"
                    type="number"
                    min="1"
                    value={editingTask.estimatedHours}
                    onChange={(e) =>
                      setEditingTask({ ...editingTask, estimatedHours: Number.parseInt(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-milestone">Milestone</Label>
                  <Select
                    value={editingTask.milestone}
                    onValueChange={(value) => setEditingTask({ ...editingTask, milestone: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Project Proposal">Project Proposal</SelectItem>
                      <SelectItem value="Literature Review">Literature Review</SelectItem>
                      <SelectItem value="Methodology Design">Methodology Design</SelectItem>
                      <SelectItem value="Data Collection">Data Collection</SelectItem>
                      <SelectItem value="Data Analysis">Data Analysis</SelectItem>
                      <SelectItem value="Thesis Writing">Thesis Writing</SelectItem>
                      <SelectItem value="Final Submission">Final Submission</SelectItem>
                      <SelectItem value="General">General</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="edit-assignee">Assignee</Label>
                  <Select
                    value={editingTask.assignee}
                    onValueChange={(value) => setEditingTask({ ...editingTask, assignee: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="You">You</SelectItem>
                      <SelectItem value="Dr. Johnson">Dr. Johnson</SelectItem>
                      <SelectItem value="Research Team">Research Team</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
                <Input
                  id="edit-tags"
                  value={editingTask.tags.join(", ")}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      tags: e.target.value
                        .split(",")
                        .map((tag) => tag.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setEditingTask(null)}>
              Cancel
            </Button>
            <Button onClick={() => editingTask && updateTask(editingTask)}>Update Task</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
