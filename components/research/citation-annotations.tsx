'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator 
} from '@/components/ui/dropdown-menu';
import { 
  MessageSquare, 
  Plus, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff,
  User,
  Clock,
  Save,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface Annotation {
  id: string;
  content: string;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface Citation {
  id: string;
  title: string;
  authors: Array<{
    firstName: string;
    lastName: string;
    middleName?: string;
  }>;
  publication?: string;
  year?: number;
}

interface CitationAnnotationsProps {
  citation: Citation;
  currentUserId: string;
}

export function CitationAnnotations({ citation, currentUserId }: CitationAnnotationsProps) {
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingAnnotation, setEditingAnnotation] = useState<Annotation | null>(null);
  const [newAnnotation, setNewAnnotation] = useState({
    content: '',
    isPrivate: true,
  });

  useEffect(() => {
    fetchAnnotations();
  }, [citation.id]);

  const fetchAnnotations = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/citations/${citation.id}/annotations`);
      if (response.ok) {
        const { annotations } = await response.json();
        setAnnotations(annotations);
      } else {
        throw new Error('Failed to fetch annotations');
      }
    } catch (error) {
      console.error('Error fetching annotations:', error);
      toast.error('Failed to load annotations');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAnnotation = async () => {
    if (!newAnnotation.content.trim()) return;

    try {
      const response = await fetch(`/api/citations/${citation.id}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAnnotation),
      });

      if (response.ok) {
        const { annotation } = await response.json();
        setAnnotations(prev => [annotation, ...prev]);
        setNewAnnotation({ content: '', isPrivate: true });
        setIsAddDialogOpen(false);
        toast.success('Annotation added successfully');
      } else {
        throw new Error('Failed to create annotation');
      }
    } catch (error) {
      console.error('Error creating annotation:', error);
      toast.error('Failed to add annotation');
    }
  };

  const handleUpdateAnnotation = async (annotationId: string, updates: Partial<Annotation>) => {
    try {
      const response = await fetch(`/api/citations/${citation.id}/annotations`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          annotationId,
          ...updates,
        }),
      });

      if (response.ok) {
        const { annotation } = await response.json();
        setAnnotations(prev => prev.map(a => a.id === annotationId ? annotation : a));
        setEditingAnnotation(null);
        toast.success('Annotation updated successfully');
      } else {
        throw new Error('Failed to update annotation');
      }
    } catch (error) {
      console.error('Error updating annotation:', error);
      toast.error('Failed to update annotation');
    }
  };

  const handleDeleteAnnotation = async (annotationId: string) => {
    if (!confirm('Are you sure you want to delete this annotation?')) return;

    try {
      const response = await fetch(`/api/citations/${citation.id}/annotations?annotationId=${annotationId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setAnnotations(prev => prev.filter(a => a.id !== annotationId));
        toast.success('Annotation deleted successfully');
      } else {
        throw new Error('Failed to delete annotation');
      }
    } catch (error) {
      console.error('Error deleting annotation:', error);
      toast.error('Failed to delete annotation');
    }
  };

  const formatAuthors = (authors: Citation['authors']) => {
    if (authors.length === 0) return 'Unknown Author';
    if (authors.length === 1) {
      const author = authors[0];
      return `${author.firstName} ${author.lastName}`;
    }
    if (authors.length === 2) {
      return `${authors[0].firstName} ${authors[0].lastName} & ${authors[1].firstName} ${authors[1].lastName}`;
    }
    return `${authors[0].firstName} ${authors[0].lastName} et al.`;
  };

  const resetNewAnnotation = () => {
    setNewAnnotation({ content: '', isPrivate: true });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading annotations...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Citation Header */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{citation.title}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {formatAuthors(citation.authors)}
            {citation.year && ` (${citation.year})`}
            {citation.publication && ` • ${citation.publication}`}
          </p>
        </CardHeader>
      </Card>

      {/* Annotations Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          <h3 className="text-lg font-semibold">
            Annotations ({annotations.length})
          </h3>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Note
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Annotation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Your notes and thoughts</label>
                <Textarea
                  value={newAnnotation.content}
                  onChange={(e) => setNewAnnotation(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="Write your annotation here..."
                  rows={6}
                  className="mt-1"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={newAnnotation.isPrivate}
                  onCheckedChange={(checked) => setNewAnnotation(prev => ({ ...prev, isPrivate: checked }))}
                />
                <label className="text-sm font-medium">Keep private</label>
                <span className="text-xs text-muted-foreground">
                  {newAnnotation.isPrivate ? 'Only you can see this annotation' : 'Visible to project collaborators'}
                </span>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setIsAddDialogOpen(false);
                resetNewAnnotation();
              }}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreateAnnotation} 
                disabled={!newAnnotation.content.trim()}
              >
                Add Annotation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Annotations List */}
      <div className="space-y-3">
        {annotations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No annotations yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Start taking notes on this citation to organize your thoughts and insights.
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Annotation
              </Button>
            </CardContent>
          </Card>
        ) : (
          annotations.map((annotation) => (
            <AnnotationCard
              key={annotation.id}
              annotation={annotation}
              currentUserId={currentUserId}
              isEditing={editingAnnotation?.id === annotation.id}
              onEdit={() => setEditingAnnotation(annotation)}
              onCancelEdit={() => setEditingAnnotation(null)}
              onSave={(updates) => handleUpdateAnnotation(annotation.id, updates)}
              onDelete={() => handleDeleteAnnotation(annotation.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface AnnotationCardProps {
  annotation: Annotation;
  currentUserId: string;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: (updates: Partial<Annotation>) => void;
  onDelete: () => void;
}

function AnnotationCard({ 
  annotation, 
  currentUserId, 
  isEditing, 
  onEdit, 
  onCancelEdit, 
  onSave, 
  onDelete 
}: AnnotationCardProps) {
  const [editContent, setEditContent] = useState(annotation.content);
  const [editIsPrivate, setEditIsPrivate] = useState(annotation.isPrivate);
  const isOwner = annotation.user.id === currentUserId;

  const handleSave = () => {
    if (!editContent.trim()) return;
    onSave({
      content: editContent,
      isPrivate: editIsPrivate,
    });
  };

  const handleCancel = () => {
    setEditContent(annotation.content);
    setEditIsPrivate(annotation.isPrivate);
    onCancelEdit();
  };

  if (isEditing) {
    return (
      <Card className="border-primary">
        <CardContent className="p-4">
          <div className="space-y-4">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={4}
              className="resize-none"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Switch
                  checked={editIsPrivate}
                  onCheckedChange={setEditIsPrivate}
                />
                <label className="text-sm font-medium">Keep private</label>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleCancel}>
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSave} disabled={!editContent.trim()}>
                  <Save className="h-4 w-4 mr-1" />
                  Save
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <User className="h-3 w-3" />
                <span className="font-medium">
                  {isOwner ? 'You' : `${annotation.user.firstName} ${annotation.user.lastName}`}
                </span>
              </div>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>{formatDistanceToNow(new Date(annotation.createdAt), { addSuffix: true })}</span>
              </div>
              <Badge variant={annotation.isPrivate ? "secondary" : "outline"} className="text-xs">
                {annotation.isPrivate ? (
                  <>
                    <EyeOff className="h-3 w-3 mr-1" />
                    Private
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3 mr-1" />
                    Shared
                  </>
                )}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {annotation.content}
            </p>
            {annotation.updatedAt !== annotation.createdAt && (
              <p className="text-xs text-muted-foreground mt-2">
                Edited {formatDistanceToNow(new Date(annotation.updatedAt), { addSuffix: true })}
              </p>
            )}
          </div>
          
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onEdit}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onDelete} className="text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardContent>
    </Card>
  );
}