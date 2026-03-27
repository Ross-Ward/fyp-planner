'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Calendar,
  Clock,
  CheckCircle,
  Circle,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  ArrowRight,
  Target,
  Flag,
  Users
} from 'lucide-react';
import { format, isAfter, isBefore, differenceInDays, addDays } from 'date-fns';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate: string | null;
  completedAt: string | null;
  estimatedHours?: number;
  dependencies: string[];
  project: {
    id: string;
    title: string;
  };
}

interface Milestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  tasks: Task[];
  progress: number;
}

interface ProjectTimelineProps {
  projectId: string;
}

export function ProjectTimeline({ projectId }: ProjectTimelineProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showTaskForm, setShowTaskForm] = useState(false);

  useEffect(() => {
    fetchTimelineData();
  }, [projectId]);

  const fetchTimelineData = async () => {
    try {
      setLoading(true);
      
      // Fetch tasks for the project
      const tasksResponse = await fetch(`/api/tasks?projectId=${projectId}`);
      if (!tasksResponse.ok) {
        throw new Error('Failed to fetch tasks');
      }
      const tasksData = await tasksResponse.json();
      setTasks(tasksData);

      // Generate milestones from tasks (group by month or major deadlines)
      const generatedMilestones = generateMilestonesFromTasks(tasksData);
      setMilestones(generatedMilestones);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const generateMilestonesFromTasks = (tasks: Task[]): Milestone[] => {
    // Group tasks by month or create logical milestones
    const milestoneMap = new Map<string, Task[]>();
    
    tasks.forEach(task => {
      if (task.dueDate) {
        const monthKey = format(new Date(task.dueDate), 'yyyy-MM');
        const monthName = format(new Date(task.dueDate), 'MMMM yyyy');
        
        if (!milestoneMap.has(monthKey)) {
          milestoneMap.set(monthKey, []);
        }
        milestoneMap.get(monthKey)!.push(task);
      }
    });

    return Array.from(milestoneMap.entries()).map(([monthKey, monthTasks], index) => {
      const completedTasks = monthTasks.filter(t => t.status === 'COMPLETED').length;
      const progress = monthTasks.length > 0 ? (completedTasks / monthTasks.length) * 100 : 0;
      const latestDueDate = monthTasks.reduce((latest, task) => {
        if (!task.dueDate) return latest;
        return !latest || isAfter(new Date(task.dueDate), new Date(latest)) 
          ? task.dueDate 
          : latest;
      }, null as string | null);

      return {
        id: `milestone-${monthKey}`,
        title: format(new Date(monthKey + '-01'), 'MMMM yyyy'),
        description: `${monthTasks.length} tasks scheduled for this month`,
        dueDate: latestDueDate || monthKey + '-01',
        status: progress === 100 ? 'COMPLETED' : progress > 0 ? 'IN_PROGRESS' : 'PENDING',
        tasks: monthTasks,
        progress
      } as Milestone;
    }).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  };

  const handleDragEnd = async (result: any) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;
    
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    // Update task status based on the column it was dropped into
    const newStatus = destination.droppableId as Task['status'];
    const taskId = draggableId;

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
          completedAt: newStatus === 'COMPLETED' ? new Date().toISOString() : null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update task');
      }

      // Update local state
      setTasks(prev => prev.map(task => 
        task.id === taskId 
          ? { 
              ...task, 
              status: newStatus,
              completedAt: newStatus === 'COMPLETED' ? new Date().toISOString() : null
            }
          : task
      ));

      // Refresh milestones
      const updatedTasks = tasks.map(task => 
        task.id === taskId 
          ? { 
              ...task, 
              status: newStatus,
              completedAt: newStatus === 'COMPLETED' ? new Date().toISOString() : null
            }
          : task
      );
      setMilestones(generateMilestonesFromTasks(updatedTasks));

    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT': return 'bg-red-500';
      case 'HIGH': return 'bg-orange-500';
      case 'MEDIUM': return 'bg-yellow-500';
      case 'LOW': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'text-green-600 bg-green-50 border-green-200';
      case 'IN_PROGRESS': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'REVIEW': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'TODO': return 'text-gray-600 bg-gray-50 border-gray-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const isOverdue = (dueDate: string | null) => {
    return dueDate && isBefore(new Date(dueDate), new Date());
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={fetchTimelineData} variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Timeline Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Project Timeline</h2>
          <p className="text-gray-600">Track milestones and manage tasks</p>
        </div>
        <Button onClick={() => setShowTaskForm(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      {/* Milestones Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {milestones.map((milestone) => (
          <Card key={milestone.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Flag className="h-5 w-5" />
                  {milestone.title}
                </CardTitle>
                <Badge className={getStatusColor(milestone.status)}>
                  {milestone.status.replace('_', ' ')}
                </Badge>
              </div>
              <CardDescription>{milestone.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span>Progress</span>
                    <span className="font-medium">{Math.round(milestone.progress)}%</span>
                  </div>
                  <Progress value={milestone.progress} className="h-2" />
                </div>
                
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Due: {format(new Date(milestone.dueDate), 'MMM dd')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Target className="h-4 w-4" />
                    <span>{milestone.tasks.length} tasks</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Kanban Board */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Task Board
          </CardTitle>
          <CardDescription>Drag and drop tasks to update their status</CardDescription>
        </CardHeader>
        <CardContent>
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {['TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED'].map((status) => (
                <div key={status} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-700">
                      {status.replace('_', ' ')}
                    </h3>
                    <Badge variant="outline">
                      {tasks.filter(task => task.status === status).length}
                    </Badge>
                  </div>
                  
                  <Droppable droppableId={status}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`min-h-[200px] space-y-2 ${
                          snapshot.isDraggingOver ? 'bg-blue-50 border-2 border-blue-200 border-dashed' : ''
                        }`}
                      >
                        {tasks
                          .filter(task => task.status === status)
                          .map((task, index) => (
                            <Draggable key={task.id} draggableId={task.id} index={index}>
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  className={`bg-white p-3 rounded-lg border shadow-sm cursor-pointer hover:shadow-md transition-shadow ${
                                    snapshot.isDragging ? 'rotate-2 shadow-lg' : ''
                                  } ${isOverdue(task.dueDate) && task.status !== 'COMPLETED' ? 'border-red-200 bg-red-50' : ''}`}
                                  onClick={() => setSelectedTask(task)}
                                >
                                  <div className="flex items-start justify-between mb-2">
                                    <h4 className="font-medium text-sm line-clamp-2">{task.title}</h4>
                                    <div className={`w-2 h-2 rounded-full ${getPriorityColor(task.priority)}`} />
                                  </div>
                                  
                                  {task.description && (
                                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                                      {task.description}
                                    </p>
                                  )}
                                  
                                  <div className="flex items-center justify-between text-xs text-gray-500">
                                    {task.dueDate && (
                                      <div className={`flex items-center gap-1 ${
                                        isOverdue(task.dueDate) && task.status !== 'COMPLETED' ? 'text-red-600' : ''
                                      }`}>
                                        <Clock className="h-3 w-3" />
                                        <span>{format(new Date(task.dueDate), 'MMM dd')}</span>
                                      </div>
                                    )}
                                    
                                    {task.dependencies.length > 0 && (
                                      <div className="flex items-center gap-1">
                                        <ArrowRight className="h-3 w-3" />
                                        <span>{task.dependencies.length}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </DragDropContext>
        </CardContent>
      </Card>

      {/* Timeline View */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Timeline View
          </CardTitle>
          <CardDescription>Chronological view of all tasks and milestones</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
            
            <div className="space-y-6">
              {tasks
                .filter(task => task.dueDate)
                .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
                .map((task, index) => (
                  <div key={task.id} className="relative flex items-start gap-4">
                    {/* Timeline dot */}
                    <div className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                      task.status === 'COMPLETED' 
                        ? 'bg-green-500 border-green-500' 
                        : isOverdue(task.dueDate) 
                        ? 'bg-red-500 border-red-500'
                        : 'bg-white border-gray-300'
                    }`}>
                      {task.status === 'COMPLETED' ? (
                        <CheckCircle className="h-4 w-4 text-white" />
                      ) : (
                        <Circle className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                    
                    {/* Task content */}
                    <div className="flex-1 bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-medium">{task.title}</h4>
                          {task.description && (
                            <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${getPriorityColor(task.priority)}`} />
                          <Badge className={getStatusColor(task.status)}>
                            {task.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Due: {format(new Date(task.dueDate!), 'MMM dd, yyyy')}</span>
                          </div>
                          {task.estimatedHours && (
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              <span>{task.estimatedHours}h</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => setSelectedTask(task)}>
                            <Edit className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}