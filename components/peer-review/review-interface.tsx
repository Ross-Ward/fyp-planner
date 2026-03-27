'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  FileText, 
  Clock, 
  Star, 
  Send,
  Download,
  Eye
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const reviewSchema = z.object({
  score: z.number().min(0).max(100).optional(),
  feedback: z.string().min(10, 'Feedback must be at least 10 characters'),
  rubricScores: z.record(z.number()).optional(),
});

type ReviewFormData = z.infer<typeof reviewSchema>;

interface RubricCriteria {
  name: string;
  description: string;
  weight: number;
  levels: Array<{
    name: string;
    description: string;
    points: number;
  }>;
}

interface Review {
  id: string;
  status: string;
  dueDate: string;
  assignment: {
    title: string;
    description: string;
    instructions?: string;
    isAnonymous: boolean;
  };
  submission: {
    id: string;
    title: string;
    content?: string;
    files?: any[];
    submittedAt: string;
  };
  rubric?: {
    name: string;
    criteria: RubricCriteria[];
    maxScore: number;
  };
}

interface ReviewInterfaceProps {
  review: Review;
  onSubmit: (data: ReviewFormData) => Promise<void>;
  isLoading?: boolean;
}

export function ReviewInterface({ review, onSubmit, isLoading }: ReviewInterfaceProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({});

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
  });

  const isOverdue = new Date(review.dueDate) < new Date();
  const isCompleted = review.status === 'COMPLETED';

  const handleFormSubmit = async (data: ReviewFormData) => {
    setIsSubmitting(true);
    try {
      const totalScore = review.rubric 
        ? Object.entries(rubricScores).reduce((total, [criteriaName, score]) => {
            const criteria = review.rubric!.criteria.find(c => c.name === criteriaName);
            return total + (score * (criteria?.weight || 0) / 100);
          }, 0)
        : data.score;

      await onSubmit({
        ...data,
        score: totalScore,
        rubricScores: review.rubric ? rubricScores : undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRubricScore = (criteriaName: string, score: number) => {
    setRubricScores(prev => ({
      ...prev,
      [criteriaName]: score,
    }));
  };

  const calculateTotalScore = () => {
    if (!review.rubric) return 0;
    return Object.entries(rubricScores).reduce((total, [criteriaName, score]) => {
      const criteria = review.rubric!.criteria.find(c => c.name === criteriaName);
      return total + (score * (criteria?.weight || 0) / 100);
    }, 0);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Assignment Info */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {review.assignment.title}
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                {review.assignment.description}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={isOverdue ? 'destructive' : isCompleted ? 'default' : 'secondary'}>
                <Clock className="h-3 w-3 mr-1" />
                {isCompleted ? 'Completed' : isOverdue ? 'Overdue' : 'In Progress'}
              </Badge>
            </div>
          </div>
        </CardHeader>
        
        {review.assignment.instructions && (
          <CardContent className="pt-0">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Instructions</h4>
              <p className="text-sm text-blue-800">{review.assignment.instructions}</p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Submission to Review */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Submission to Review</span>
            <span className="text-sm font-normal text-gray-600">
              Submitted {formatDistanceToNow(new Date(review.submission.submittedAt), { addSuffix: true })}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-medium mb-2">{review.submission.title}</h4>
            {review.submission.content && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm whitespace-pre-wrap">{review.submission.content}</p>
              </div>
            )}
          </div>

          {review.submission.files && review.submission.files.length > 0 && (
            <div>
              <h5 className="font-medium mb-2">Attached Files</h5>
              <div className="space-y-2">
                {review.submission.files.map((file: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <span className="text-sm">{file.name || `File ${index + 1}`}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button size="sm" variant="outline">
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Form */}
      <Card>
        <CardHeader>
          <CardTitle>Your Review</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
            {/* Rubric Scoring */}
            {review.rubric && (
              <div className="space-y-4">
                <h4 className="font-medium">Evaluation Criteria</h4>
                {review.rubric.criteria.map((criteria) => (
                  <div key={criteria.name} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h5 className="font-medium">{criteria.name}</h5>
                        <p className="text-sm text-gray-600">{criteria.description}</p>
                      </div>
                      <Badge variant="outline">{criteria.weight}%</Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 mt-3">
                      {criteria.levels.map((level) => (
                        <button
                          key={level.name}
                          type="button"
                          onClick={() => handleRubricScore(criteria.name, level.points)}
                          className={`p-3 text-left border rounded-lg transition-colors ${
                            rubricScores[criteria.name] === level.points
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="font-medium text-sm">{level.name}</div>
                          <div className="text-xs text-gray-600 mt-1">{level.description}</div>
                          <div className="text-xs font-medium text-blue-600 mt-1">
                            {level.points} points
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Total Score</span>
                    <span className="text-lg font-bold">
                      {calculateTotalScore().toFixed(1)} / {review.rubric.maxScore}
                    </span>
                  </div>
                  <Progress 
                    value={(calculateTotalScore() / review.rubric.maxScore) * 100} 
                    className="mt-2"
                  />
                </div>
              </div>
            )}

            {/* Manual Score (if no rubric) */}
            {!review.rubric && (
              <div className="space-y-2">
                <Label htmlFor="score">Score (0-100)</Label>
                <input
                  id="score"
                  type="number"
                  min="0"
                  max="100"
                  {...register('score', { valueAsNumber: true })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Enter score"
                />
                {errors.score && (
                  <p className="text-sm text-red-500">{errors.score.message}</p>
                )}
              </div>
            )}

            <Separator />

            {/* Feedback */}
            <div className="space-y-2">
              <Label htmlFor="feedback">Written Feedback</Label>
              <Textarea
                id="feedback"
                {...register('feedback')}
                placeholder="Provide constructive feedback on the submission..."
                rows={6}
                className={errors.feedback ? 'border-red-500' : ''}
              />
              {errors.feedback && (
                <p className="text-sm text-red-500">{errors.feedback.message}</p>
              )}
              <p className="text-xs text-gray-600">
                Provide specific, constructive feedback to help your peer improve their work.
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-4">
              <Button type="button" variant="outline">
                Save Draft
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting || isLoading || isCompleted}
                className="min-w-[120px]"
              >
                {isSubmitting ? (
                  'Submitting...'
                ) : isCompleted ? (
                  'Completed'
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Submit Review
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Due Date Warning */}
      {!isCompleted && (
        <Card className={isOverdue ? 'border-red-200 bg-red-50' : 'border-yellow-200 bg-yellow-50'}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className={`h-4 w-4 ${isOverdue ? 'text-red-600' : 'text-yellow-600'}`} />
              <span className={`text-sm font-medium ${isOverdue ? 'text-red-800' : 'text-yellow-800'}`}>
                {isOverdue 
                  ? `This review was due ${formatDistanceToNow(new Date(review.dueDate), { addSuffix: true })}`
                  : `Due ${formatDistanceToNow(new Date(review.dueDate), { addSuffix: true })}`
                }
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}