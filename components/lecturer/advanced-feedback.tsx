'use client';

import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { 
  Mic, 
  MicOff, 
  Play, 
  Pause, 
  Square, 
  Volume2,
  Users,
  History,
  TrendingUp,
  FileText,
  MessageSquare,
  Eye,
  Edit,
  Share,
  Download,
  BarChart3,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface AudioFeedback {
  id: string;
  url: string;
  duration: number;
  createdAt: string;
  transcript?: string;
}

interface FeedbackVersion {
  id: string;
  content: string;
  createdAt: string;
  createdBy: string;
  changes: Array<{
    type: 'added' | 'removed' | 'modified';
    content: string;
    position: number;
  }>;
}

interface CollaborativeReview {
  id: string;
  reviewers: Array<{
    id: string;
    name: string;
    role: string;
    status: 'pending' | 'in_progress' | 'completed';
    feedback?: string;
    grade?: number;
  }>;
  consensus: {
    averageGrade: number;
    agreementLevel: number;
    finalDecision: string;
  };
}

export function AdvancedFeedback({ submissionId }: { submissionId: string }) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioFeedbacks, setAudioFeedbacks] = useState<AudioFeedback[]>([]);
  const [currentAudio, setCurrentAudio] = useState<string | null>(null);
  const [feedbackVersions, setFeedbackVersions] = useState<FeedbackVersion[]>([]);
  const [collaborativeReview, setCollaborativeReview] = useState<CollaborativeReview | null>(null);
  const [feedbackAnalytics, setFeedbackAnalytics] = useState<any>(null);
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetchFeedbackData();
    fetchCollaborativeReview();
    fetchFeedbackAnalytics();
  }, [submissionId]);

  const fetchFeedbackData = async () => {
    try {
      // Fetch audio feedbacks and version history
      const response = await fetch(`/api/lecturer/feedback/${submissionId}/advanced`);
      if (response.ok) {
        const data = await response.json();
        setAudioFeedbacks(data.audioFeedbacks || []);
        setFeedbackVersions(data.versions || []);
      }
    } catch (error) {
      console.error('Error fetching feedback data:', error);
    }
  };

  const fetchCollaborativeReview = async () => {
    try {
      const response = await fetch(`/api/lecturer/feedback/${submissionId}/collaborative`);
      if (response.ok) {
        const data = await response.json();
        setCollaborativeReview(data);
      }
    } catch (error) {
      console.error('Error fetching collaborative review:', error);
    }
  };

  const fetchFeedbackAnalytics = async () => {
    try {
      const response = await fetch(`/api/lecturer/feedback/${submissionId}/analytics`);
      if (response.ok) {
        const data = await response.json();
        setFeedbackAnalytics(data);
      }
    } catch (error) {
      console.error('Error fetching feedback analytics:', error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        await saveAudioFeedback(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const saveAudioFeedback = async (audioBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'feedback.wav');
      formData.append('submissionId', submissionId);

      const response = await fetch('/api/lecturer/feedback/audio', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        fetchFeedbackData(); // Refresh audio feedbacks
      }
    } catch (error) {
      console.error('Error saving audio feedback:', error);
    }
  };

  const playAudio = (audioUrl: string) => {
    if (currentAudio === audioUrl) {
      // Stop current audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setCurrentAudio(null);
    } else {
      // Play new audio
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
      }
      setCurrentAudio(audioUrl);
    }
  };

  const generateFeedbackSuggestions = async (content: string) => {
    try {
      const response = await fetch('/api/lecturer/feedback/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, submissionId })
      });

      if (response.ok) {
        const suggestions = await response.json();
        return suggestions;
      }
    } catch (error) {
      console.error('Error generating suggestions:', error);
    }
    return [];
  };

  const inviteCollaborativeReviewer = async (reviewerEmail: string) => {
    try {
      const response = await fetch('/api/lecturer/feedback/collaborative/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, reviewerEmail })
      });

      if (response.ok) {
        fetchCollaborativeReview();
      }
    } catch (error) {
      console.error('Error inviting reviewer:', error);
    }
  };

  const compareFeedbackVersions = (version1: FeedbackVersion, version2: FeedbackVersion) => {
    // Simple diff algorithm for demonstration
    const changes = [];
    const words1 = version1.content.split(' ');
    const words2 = version2.content.split(' ');
    
    // This is a simplified diff - in production, you'd use a proper diff library
    for (let i = 0; i < Math.max(words1.length, words2.length); i++) {
      if (words1[i] !== words2[i]) {
        if (!words1[i]) {
          changes.push({ type: 'added', content: words2[i], position: i });
        } else if (!words2[i]) {
          changes.push({ type: 'removed', content: words1[i], position: i });
        } else {
          changes.push({ type: 'modified', content: `${words1[i]} → ${words2[i]}`, position: i });
        }
      }
    }
    
    return changes;
  };

  return (
    <div className="space-y-6">
      {/* Audio Feedback Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Volume2 className="h-5 w-5" />
            Audio Feedback
          </CardTitle>
          <CardDescription>
            Record voice feedback for more personal and detailed comments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Recording Controls */}
            <div className="flex items-center space-x-4">
              {!isRecording ? (
                <Button onClick={startRecording} className="flex items-center gap-2">
                  <Mic className="h-4 w-4" />
                  Start Recording
                </Button>
              ) : (
                <Button onClick={stopRecording} variant="destructive" className="flex items-center gap-2">
                  <Square className="h-4 w-4" />
                  Stop Recording
                </Button>
              )}
              
              {isRecording && (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-muted-foreground">Recording...</span>
                </div>
              )}
            </div>

            {/* Audio Feedbacks List */}
            <div className="space-y-2">
              {audioFeedbacks.map((audio) => (
                <div key={audio.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => playAudio(audio.url)}
                    >
                      {currentAudio === audio.url ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    </Button>
                    <div>
                      <p className="text-sm font-medium">
                        Audio Feedback • {Math.round(audio.duration)}s
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(audio.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline">
                      <Download className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="outline">
                      <Share className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
              
              {audioFeedbacks.length === 0 && (
                <p className="text-muted-foreground text-center py-4">
                  No audio feedback recorded yet
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Collaborative Review */}
      {collaborativeReview && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Collaborative Review
            </CardTitle>
            <CardDescription>
              Multiple reviewers working together on this submission
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Consensus Metrics */}
              <div className="grid grid-cols-3 gap-4 p-4 bg-blue-50 rounded-lg">
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {collaborativeReview.consensus.averageGrade.toFixed(1)}
                  </p>
                  <p className="text-sm text-muted-foreground">Average Grade</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {Math.round(collaborativeReview.consensus.agreementLevel * 100)}%
                  </p>
                  <p className="text-sm text-muted-foreground">Agreement</p>
                </div>
                <div className="text-center">
                  <Badge className="text-sm">
                    {collaborativeReview.consensus.finalDecision}
                  </Badge>
                  <p className="text-sm text-muted-foreground">Decision</p>
                </div>
              </div>

              {/* Reviewers */}
              <div className="space-y-2">
                {collaborativeReview.reviewers.map((reviewer) => (
                  <div key={reviewer.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-600">
                          {reviewer.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">{reviewer.name}</p>
                        <p className="text-sm text-muted-foreground">{reviewer.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {reviewer.grade && (
                        <span className="text-sm font-medium">{reviewer.grade}/100</span>
                      )}
                      <Badge 
                        className={
                          reviewer.status === 'completed' ? 'bg-green-100 text-green-800' :
                          reviewer.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }
                      >
                        {reviewer.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>

              <Button variant="outline" className="w-full">
                <Users className="h-3 w-3 mr-1" />
                Invite Reviewer
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feedback Version History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Feedback History & Version Control
          </CardTitle>
          <CardDescription>
            Track changes and compare different versions of feedback
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Version Timeline */}
            <div className="space-y-2">
              {feedbackVersions.map((version, index) => (
                <div key={version.id} className="flex items-center space-x-4 p-3 border rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-blue-600">
                        v{feedbackVersions.length - index}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {new Date(version.createdAt).toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        by {version.createdBy}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground truncate">
                      {version.content.substring(0, 100)}...
                    </p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline">
                      <Eye className="h-3 w-3" />
                    </Button>
                    {index > 0 && (
                      <Button size="sm" variant="outline">
                        <BarChart3 className="h-3 w-3" />
                        Compare
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {feedbackVersions.length === 0 && (
              <p className="text-muted-foreground text-center py-4">
                No feedback versions available
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Feedback Analytics */}
      {feedbackAnalytics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Feedback Effectiveness Analytics
            </CardTitle>
            <CardDescription>
              Analyze the impact and effectiveness of your feedback
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">
                  {feedbackAnalytics.responseRate}%
                </p>
                <p className="text-sm text-muted-foreground">Response Rate</p>
              </div>
              
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">
                  {feedbackAnalytics.averageResponseTime}h
                </p>
                <p className="text-sm text-muted-foreground">Avg Response Time</p>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <p className="text-2xl font-bold text-purple-600">
                  {feedbackAnalytics.improvementScore}
                </p>
                <p className="text-sm text-muted-foreground">Improvement Score</p>
              </div>
              
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <p className="text-2xl font-bold text-orange-600">
                  {feedbackAnalytics.clarityScore}/10
                </p>
                <p className="text-sm text-muted-foreground">Clarity Score</p>
              </div>
            </div>

            {/* Feedback Suggestions */}
            <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                AI-Generated Suggestions
              </h4>
              <ul className="text-sm space-y-1">
                <li>• Consider providing more specific examples in your feedback</li>
                <li>• Students respond better to feedback that includes actionable steps</li>
                <li>• Your feedback clarity has improved by 15% this semester</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Milestone Evaluation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Project Milestone Evaluation
          </CardTitle>
          <CardDescription>
            Evaluate progress against project milestones
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Sample milestones - in real app, these would come from API */}
            {[
              { name: 'Literature Review', progress: 85, status: 'completed', dueDate: '2024-03-15' },
              { name: 'Methodology', progress: 60, status: 'in_progress', dueDate: '2024-04-01' },
              { name: 'Data Collection', progress: 20, status: 'pending', dueDate: '2024-04-15' },
              { name: 'Analysis', progress: 0, status: 'pending', dueDate: '2024-05-01' }
            ].map((milestone, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{milestone.name}</span>
                  <div className="flex items-center space-x-2">
                    <Badge className={
                      milestone.status === 'completed' ? 'bg-green-100 text-green-800' :
                      milestone.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }>
                      {milestone.status.replace('_', ' ')}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      Due: {new Date(milestone.dueDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <Progress value={milestone.progress} />
                <p className="text-sm text-muted-foreground">
                  {milestone.progress}% complete
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Hidden audio element for playback */}
      <audio
        ref={audioRef}
        onEnded={() => setCurrentAudio(null)}
        style={{ display: 'none' }}
      />
    </div>
  );
}