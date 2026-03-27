'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { ProjectTimeline } from '@/components/student/project-timeline';
import { TaskFormModal } from '@/components/student/task-form-modal';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Calendar, Target } from 'lucide-react';
import Link from 'next/link';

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

export default function TimelinePage() {
  const { data: session } = useSession();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [availableTasks, setAvailableTasks] = useState<Task[]>([]);

  // Mock project data - in real app, this would come from API
  const projects = [
    { id: '1', title: 'AI-Powered Recommendation System' },
    { id: '2', title: 'Mobile App Development' },
    { id: '3', title: 'Data Analysis Platform' },
  ];

  const handleSaveTask = async (taskData: Partial<Task>) => {
    try {
      const url = selectedTask ? `/api/tasks/${selectedTask.id}` : '/api/tasks';
      const method = selectedTask ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      });

      if (!response.ok) {
        throw new Error('Failed to save task');
      }

      // Refresh the timeline
      window.location.reload();
    } catch (error) {
      console.error('Error saving task:', error);
      throw error;
    }
  };

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Authentication Required</h1>
          <p className="text-gray-600">Please sign in to view your project timeline.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Calendar className="h-8 w-8" />
              Project Timeline
            </h1>
            <p className="text-gray-600">Manage your project milestones and tasks</p>
          </div>
        </div>
      </div>

      {/* Project Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Select Project
          </CardTitle>
          <CardDescription>
            Choose a project to view its timeline and manage tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-w-md">
            <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a project to view timeline" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Timeline Component */}
      {selectedProjectId ? (
        <ProjectTimeline projectId={selectedProjectId} />
      ) : (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Project Selected</h3>
              <p className="text-gray-600">
                Please select a project above to view its timeline and manage tasks.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Task Form Modal */}
      <TaskFormModal
        isOpen={showTaskForm}
        onClose={() => {
          setShowTaskForm(false);
          setSelectedTask(null);
        }}
        onSave={handleSaveTask}
        task={selectedTask}
        projectId={selectedProjectId}
        availableTasks={availableTasks}
      />
    </div>
  );
}