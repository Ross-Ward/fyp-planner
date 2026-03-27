'use client';

import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  FileText, 
  MessageSquare, 
  Plus,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Target,
  Users,
  Award,
  RefreshCw,
  Wifi,
  WifiOff,
  Bell
} from 'lucide-react';
import { formatDistanceToNow, format, isAfter, isBefore, addDays } from 'date-fns';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { ProgressRing } from '@/components/ui/progress-ring';

interface Project {
  id: string;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  progressPercentage: number;
  student: {
    user: {
      firstName: string;
      lastName: string;
    };
  };
  lecturer: {
    user: {
      firstName: string;
      lastName: string;
    };
  } | null;
  tasks: Task[];
  submissions: Submission[];
  _count: {
    tasks: number;
    submissions: number;
    files: number;
  };
}

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  completedAt: string | null;
}

interface Submission {
  id: string;
  title: string;
  status: string;
  submittedAt: string | null;
  grade: number | null;
  feedback: Feedback[];
}

interface Feedback {
  id: string;
  content: string;
  score: number | null;
  createdAt: string;
  lecturer: {
    user: {
      firstName: string;
      lastName: string;
    };
  };
}

export function StudentDashboard() {
  const { data: session } = useSession();
  const { 
    projects, 
    tasks, 
    notifications,
    loading, 
    error, 
    lastUpdated,
    isConnected,
    refreshData,
    markNotificationAsRead
  } = useDashboardData();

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
          <Button onClick={refreshData} variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // Calculate dashboard metrics
  const activeProject = projects.find(p => p.status === 'IN_PROGRESS') || projects[0];
  const upcomingTasks = tasks
    .filter(task => 
      task.status !== 'COMPLETED' && 
      task.dueDate && 
      isAfter(new Date(task.dueDate), new Date()) &&
      isBefore(new Date(task.dueDate), addDays(new Date(), 7))
    )
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 5);

  const overdueTasks = tasks.filter(task => 
    task.status !== 'COMPLETED' && 
    task.dueDate && 
    isBefore(new Date(task.dueDate), new Date())
  );

  const recentFeedback = projects
    .flatMap(p => p.submissions)
    .flatMap(s => s.feedback)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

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

  const unreadNotifications = notifications.filter(n => !n.read);

  return (
    <div className="space-y-6">
      {/* Welcome Section with Real-time Status */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">
              Welcome back, {session?.user?.firstName}!
            </h1>
            <p className="text-blue-100">
              Here's an overview of your Final Year Project progress and upcoming tasks.
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* Real-time Connection Status */}
            <div className="flex items-center gap-2 text-sm">
              {isConnected ? (
                <>
                  <Wifi className="h-4 w-4 text-green-300" />
                  <span className="text-green-300">Live</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4 text-yellow-300" />
                  <span className="text-yellow-300">Offline</span>
                </>
              )}
            </div>
            
            {/* Notifications */}
            {unreadNotifications.length > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <Bell className="h-4 w-4 text-yellow-300" />
                <span className="text-yellow-300">{unreadNotifications.length} new</span>
              </div>
            )}
            
            {/* Refresh Button */}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={refreshData}
              className="text-white border-white/20 hover:bg-white/10"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>
        
        {/* Last Updated */}
        <div className="mt-4 text-xs text-blue-200">
          Last updated: {formatDistanceToNow(lastUpdated, { addSuffix: true })}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Projects</p>
                <p className="text-2xl font-bold">{projects.length}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {projects.filter(p => p.status === 'IN_PROGRESS').length} in progress
                </p>
              </div>
              <div className="relative">
                <BookOpen className="h-8 w-8 text-blue-500" />
                {isConnected && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Task Completion</p>
                <p className="text-2xl font-bold">{completionRate}%</p>
                <p className="text-xs text-gray-500 mt-1">
                  {completedTasks} of {totalTasks} completed
                </p>
              </div>
              <Target className={`h-8 w-8 ${completionRate >= 75 ? 'text-green-500' : completionRate >= 50 ? 'text-yellow-500' : 'text-red-500'}`} />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Overdue Tasks</p>
                <p className="text-2xl font-bold text-red-600">{overdueTasks.length}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {upcomingTasks.length} due soon
                </p>
              </div>
              <div className="relative">
                <AlertTriangle className="h-8 w-8 text-red-500" />
                {overdueTasks.length > 0 && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-bounce" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Notifications</p>
                <p className="text-2xl font-bold">{unreadNotifications.length}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {notifications.length} total
                </p>
              </div>
              <div className="relative">
                <Bell className="h-8 w-8 text-purple-500" />
                {unreadNotifications.length > 0 && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Project Overview */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    {activeProject ? 'Current Project' : 'No Active Project'}
                  </CardTitle>
                  <CardDescription>
                    {activeProject ? 'Your main project progress and details' : 'Start a new project to get going'}
                  </CardDescription>
                </div>
                <Button size="sm" className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  New Project
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {activeProject ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-lg">{activeProject.title}</h3>
                      <Badge className={getStatusColor(activeProject.status)}>
                        {activeProject.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-gray-600 text-sm mb-4">{activeProject.description}</p>
                    
                    <div className="flex items-center gap-6">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Overall Progress</span>
                          <span className="font-medium">{activeProject.progressPercentage}%</span>
                        </div>
                        <Progress value={activeProject.progressPercentage} className="h-3" />
                        
                        {/* Project Timeline */}
                        <div className="flex items-center justify-between text-xs text-gray-500 mt-2">
                          <span>Started: {format(new Date(activeProject.startDate), 'MMM dd, yyyy')}</span>
                          <span>Due: {format(new Date(activeProject.endDate), 'MMM dd, yyyy')}</span>
                        </div>
                      </div>
                      
                      <div className="flex-shrink-0">
                        <ProgressRing 
                          progress={activeProject.progressPercentage} 
                          size={80}
                          strokeWidth={6}
                          color={activeProject.progressPercentage >= 75 ? '#10b981' : activeProject.progressPercentage >= 50 ? '#f59e0b' : '#ef4444'}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-sm text-gray-600">
                        <CheckCircle className="h-4 w-4" />
                        Tasks
                      </div>
                      <p className="font-semibold">{activeProject._count.tasks}</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-sm text-gray-600">
                        <FileText className="h-4 w-4" />
                        Submissions
                      </div>
                      <p className="font-semibold">{activeProject._count.submissions}</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-sm text-gray-600">
                        <Users className="h-4 w-4" />
                        Files
                      </div>
                      <p className="font-semibold">{activeProject._count.files}</p>
                    </div>
                  </div>

                  {activeProject.lecturer && (
                    <div className="pt-4 border-t">
                      <p className="text-sm text-gray-600">Supervised by</p>
                      <p className="font-medium">
                        {activeProject.lecturer.user.firstName} {activeProject.lecturer.user.lastName}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No active projects yet</p>
                  <Button>Create Your First Project</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Deadlines */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Upcoming Deadlines
              </CardTitle>
              <CardDescription>Tasks due in the next 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingTasks.length > 0 ? (
                <div className="space-y-3">
                  {upcomingTasks.map((task) => (
                    <div key={task.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className={`w-2 h-2 rounded-full mt-2 ${getPriorityColor(task.priority)}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{task.title}</p>
                        <p className="text-xs text-gray-600">
                          Due {formatDistanceToNow(new Date(task.dueDate!), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Calendar className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">No upcoming deadlines</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Feedback */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Recent Feedback
            </CardTitle>
            <CardDescription>Latest feedback from your supervisor</CardDescription>
          </CardHeader>
          <CardContent>
            {recentFeedback.length > 0 ? (
              <div className="space-y-4">
                {recentFeedback.map((feedback) => (
                  <div key={feedback.id} className="border-l-4 border-blue-500 pl-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-medium text-sm">
                        {feedback.lecturer.user.firstName} {feedback.lecturer.user.lastName}
                      </p>
                      {feedback.score && (
                        <Badge variant="outline">{feedback.score}/100</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{feedback.content}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDistanceToNow(new Date(feedback.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <MessageSquare className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">No recent feedback</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </div>
              {unreadNotifications.length > 0 && (
                <Badge variant="destructive">{unreadNotifications.length}</Badge>
              )}
            </CardTitle>
            <CardDescription>Recent updates and alerts</CardDescription>
          </CardHeader>
          <CardContent>
            {notifications.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {notifications.slice(0, 5).map((notification) => (
                  <div 
                    key={notification.id} 
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      notification.read 
                        ? 'bg-gray-50 border-gray-200' 
                        : 'bg-blue-50 border-blue-200'
                    }`}
                    onClick={() => !notification.read && markNotificationAsRead(notification.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-sm ${!notification.read ? 'text-blue-900' : 'text-gray-900'}`}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                          {notification.content}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-1 flex-shrink-0" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <Bell className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">No notifications</p>
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and shortcuts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2 hover:bg-blue-50 hover:border-blue-200"
              onClick={() => {/* TODO: Open new task modal */}}
            >
              <Plus className="h-5 w-5 text-blue-600" />
              <span className="text-sm">New Task</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2 hover:bg-green-50 hover:border-green-200"
              onClick={() => {/* TODO: Open file upload modal */}}
            >
              <FileText className="h-5 w-5 text-green-600" />
              <span className="text-sm">Upload File</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2 hover:bg-purple-50 hover:border-purple-200"
              onClick={() => {/* TODO: Open meeting scheduler */}}
            >
              <Calendar className="h-5 w-5 text-purple-600" />
              <span className="text-sm">Schedule Meeting</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col items-center gap-2 hover:bg-orange-50 hover:border-orange-200"
              onClick={() => {/* TODO: Navigate to progress page */}}
            >
              <TrendingUp className="h-5 w-5 text-orange-600" />
              <span className="text-sm">View Progress</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Overdue Tasks Alert */}
      {overdueTasks.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              Overdue Tasks ({overdueTasks.length})
            </CardTitle>
            <CardDescription className="text-red-600">
              These tasks are past their due date and need immediate attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {overdueTasks.slice(0, 3).map((task) => (
                <div key={task.id} className="flex items-center justify-between p-2 bg-white rounded border">
                  <div>
                    <p className="font-medium text-sm">{task.title}</p>
                    <p className="text-xs text-red-600">
                      Due {format(new Date(task.dueDate!), 'MMM dd, yyyy')}
                    </p>
                  </div>
                  <Button size="sm" variant="outline">
                    View Task
                  </Button>
                </div>
              ))}
              {overdueTasks.length > 3 && (
                <p className="text-sm text-red-600 text-center pt-2">
                  And {overdueTasks.length - 3} more overdue tasks...
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}