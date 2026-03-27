'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Calendar, 
  Users, 
  FileText, 
  BarChart3, 
  Eye,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Assignment {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: string;
  isAnonymous: boolean;
  maxReviews: number;
  minReviews: number;
  createdAt: string;
  _count: {
    submissions: number;
    reviews: number;
  };
  submissions: Array<{
    id: string;
    reviewsReceived: Array<{ id: string; status: string }>;
  }>;
}

interface AssignmentListProps {
  assignments: Assignment[];
  onViewAssignment: (id: string) => void;
  onViewAnalytics: (id: string) => void;
  isLoading?: boolean;
}

export function AssignmentList({ 
  assignments, 
  onViewAssignment, 
  onViewAnalytics,
  isLoading 
}: AssignmentListProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3 mb-4"></div>
              <div className="flex gap-2">
                <div className="h-6 bg-gray-200 rounded w-16"></div>
                <div className="h-6 bg-gray-200 rounded w-20"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (assignments.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No peer review assignments yet
          </h3>
          <p className="text-gray-600">
            Create your first peer review assignment to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = (status: string, dueDate: string) => {
    const now = new Date();
    const due = new Date(dueDate);
    
    if (status === 'completed') return 'bg-green-100 text-green-800';
    if (status === 'cancelled') return 'bg-gray-100 text-gray-800';
    if (due < now) return 'bg-red-100 text-red-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getStatusIcon = (status: string, dueDate: string) => {
    const now = new Date();
    const due = new Date(dueDate);
    
    if (status === 'completed') return <CheckCircle className="h-4 w-4" />;
    if (status === 'cancelled') return <AlertCircle className="h-4 w-4" />;
    if (due < now) return <Clock className="h-4 w-4" />;
    return <Calendar className="h-4 w-4" />;
  };

  const calculateProgress = (assignment: Assignment) => {
    const totalExpectedReviews = assignment._count.submissions * assignment.minReviews;
    const completedReviews = assignment.submissions.reduce((total, submission) => {
      return total + submission.reviewsReceived.filter(review => review.status === 'COMPLETED').length;
    }, 0);
    
    return totalExpectedReviews > 0 ? (completedReviews / totalExpectedReviews) * 100 : 0;
  };

  return (
    <div className="space-y-4">
      {assignments.map((assignment) => {
        const progress = calculateProgress(assignment);
        const isOverdue = new Date(assignment.dueDate) < new Date() && assignment.status === 'active';
        
        return (
          <Card key={assignment.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{assignment.title}</CardTitle>
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {assignment.description}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge 
                    className={getStatusColor(assignment.status, assignment.dueDate)}
                    variant="secondary"
                  >
                    {getStatusIcon(assignment.status, assignment.dueDate)}
                    {assignment.status === 'active' && isOverdue ? 'Overdue' : assignment.status}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0">
              <div className="space-y-4">
                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Review Progress</span>
                    <span>{Math.round(progress)}% complete</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-500" />
                    <span>{assignment._count.submissions} submissions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-gray-500" />
                    <span>{assignment._count.reviews} reviews</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span>Due {formatDistanceToNow(new Date(assignment.dueDate), { addSuffix: true })}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-gray-500" />
                    <span>{assignment.isAnonymous ? 'Anonymous' : 'Named'}</span>
                  </div>
                </div>

                {/* Review Settings */}
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span>{assignment.minReviews}-{assignment.maxReviews} reviews per student</span>
                  <span>•</span>
                  <span>Created {formatDistanceToNow(new Date(assignment.createdAt), { addSuffix: true })}</span>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onViewAnalytics(assignment.id)}
                    className="flex items-center gap-2"
                  >
                    <BarChart3 className="h-4 w-4" />
                    Analytics
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => onViewAssignment(assignment.id)}
                    className="flex items-center gap-2"
                  >
                    <Eye className="h-4 w-4" />
                    View Details
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}