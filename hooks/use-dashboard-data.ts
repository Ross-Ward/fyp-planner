'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSocket } from './use-socket';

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
  project?: {
    id: string;
    title: string;
  };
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

interface Notification {
  id: string;
  title: string;
  content: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export function useDashboardData() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const { isConnected, on, off } = useSocket();

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch projects
      const projectsResponse = await fetch('/api/projects');
      if (!projectsResponse.ok) {
        throw new Error('Failed to fetch projects');
      }
      const projectsData = await projectsResponse.json();
      setProjects(projectsData);

      // Fetch tasks
      const tasksResponse = await fetch('/api/tasks');
      if (!tasksResponse.ok) {
        throw new Error('Failed to fetch tasks');
      }
      const tasksData = await tasksResponse.json();
      setTasks(tasksData);

      // Fetch notifications
      const notificationsResponse = await fetch('/api/notifications');
      if (notificationsResponse.ok) {
        const notificationsData = await notificationsResponse.json();
        setNotifications(notificationsData);
      }

      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial data fetch
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Real-time updates
  useEffect(() => {
    if (!isConnected) return;

    const handleProjectUpdate = (data: any) => {
      const { projectId, updateType, updateData } = data;
      
      setProjects(prev => prev.map(project => 
        project.id === projectId 
          ? { ...project, ...updateData, progressPercentage: updateData.progressPercentage || project.progressPercentage }
          : project
      ));
      setLastUpdated(new Date());
    };

    const handleTaskUpdate = (data: any) => {
      const { taskId, updateType, updateData } = data;
      
      if (updateType === 'created') {
        setTasks(prev => [updateData, ...prev]);
      } else if (updateType === 'updated') {
        setTasks(prev => prev.map(task => 
          task.id === taskId ? { ...task, ...updateData } : task
        ));
      } else if (updateType === 'deleted') {
        setTasks(prev => prev.filter(task => task.id !== taskId));
      }
      
      // Update project progress if task status changed
      if (updateData.status) {
        fetchDashboardData();
      }
      
      setLastUpdated(new Date());
    };

    const handleSubmissionUpdate = (data: any) => {
      const { submissionId, projectId, updateType, updateData } = data;
      
      setProjects(prev => prev.map(project => {
        if (project.id === projectId) {
          let updatedSubmissions = [...project.submissions];
          
          if (updateType === 'created') {
            updatedSubmissions = [updateData, ...updatedSubmissions];
          } else if (updateType === 'updated') {
            updatedSubmissions = updatedSubmissions.map(sub => 
              sub.id === submissionId ? { ...sub, ...updateData } : sub
            );
          }
          
          return { ...project, submissions: updatedSubmissions };
        }
        return project;
      }));
      setLastUpdated(new Date());
    };

    const handleNewNotification = (notification: Notification) => {
      setNotifications(prev => [notification, ...prev]);
      setLastUpdated(new Date());
    };

    const handleFeedbackUpdate = (data: any) => {
      const { submissionId, projectId, feedback } = data;
      
      setProjects(prev => prev.map(project => {
        if (project.id === projectId) {
          const updatedSubmissions = project.submissions.map(sub => {
            if (sub.id === submissionId) {
              return { ...sub, feedback: [feedback, ...sub.feedback] };
            }
            return sub;
          });
          return { ...project, submissions: updatedSubmissions };
        }
        return project;
      }));
      setLastUpdated(new Date());
    };

    // Register event listeners
    on('project_updated', handleProjectUpdate);
    on('task_updated', handleTaskUpdate);
    on('submission_updated', handleSubmissionUpdate);
    on('new_notification', handleNewNotification);
    on('feedback_updated', handleFeedbackUpdate);

    return () => {
      // Cleanup event listeners
      off('project_updated', handleProjectUpdate);
      off('task_updated', handleTaskUpdate);
      off('submission_updated', handleSubmissionUpdate);
      off('new_notification', handleNewNotification);
      off('feedback_updated', handleFeedbackUpdate);
    };
  }, [isConnected, on, off, fetchDashboardData]);

  const refreshData = useCallback(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const markNotificationAsRead = useCallback(async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PUT',
      });
      
      if (response.ok) {
        setNotifications(prev => prev.map(notif => 
          notif.id === notificationId ? { ...notif, read: true } : notif
        ));
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }, []);

  return {
    projects,
    tasks,
    notifications,
    loading,
    error,
    lastUpdated,
    isConnected,
    refreshData,
    markNotificationAsRead,
  };
}