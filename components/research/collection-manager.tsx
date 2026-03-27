'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  FolderPlus, 
  Folder, 
  FolderOpen,
  Users, 
  Share2, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Download,
  Upload,
  BookOpen,
  Tag,
  Globe,
  Lock,
  UserPlus,
  Copy,
  FileDown
} from 'lucide-react';
import { toast } from 'sonner';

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
  citationType: string;
  citationStyle: string;
  tags?: string[];
}

interface Collection {
  id: string;
  name: string;
  description?: string;
  isPublic: boolean;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  citations: Array<{
    id: string;
    citation: Citation;
    addedAt: string;
  }>;
  collaborators: Array<{
    id: string;
    permission: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
}

interface CollectionManagerProps {
  projectId: string;
  availableCitations: Citation[];
  onRefresh: () => void;
}

export function CollectionManager({ projectId, availableCitations, onRefresh }: CollectionManagerProps) {
  const [collections, setCollections] = useState<{
    ownCollections: Collection[];
    sharedCollections: Collection[];
  }>({ ownCollections: [], sharedCollections: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCollaboratorDialogOpen, setIsCollaboratorDialogOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isPublic: false,
    tags: [] as string[],
    selectedCitations: [] as string[],
  });
  const [newTag, setNewTag] = useState('');
  const [collaboratorEmail, setCollaboratorEmail] = useState('');
  const [collaboratorPermission, setCollaboratorPermission] = useState<'read' | 'write' | 'admin'>('read');

  useEffect(() => {
    fetchCollections();
  }, [projectId]);

  const fetchCollections = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/citations/collections?projectId=${projectId}&includeShared=true`);
      if (response.ok) {
        const data = await response.json();
        setCollections(data);
      } else {
        throw new Error('Failed to fetch collections');
      }
    } catch (error) {
      console.error('Error fetching collections:', error);
      toast.error('Failed to load collections');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateCollection = async () => {
    try {
      const response = await fetch('/api/citations/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          projectId,
          citationIds: formData.selectedCitations,
        }),
      });

      if (response.ok) {
        const { collection } = await response.json();
        setCollections(prev => ({
          ...prev,
          ownCollections: [collection, ...prev.ownCollections],
        }));
        setIsCreateDialogOpen(false);
        resetForm();
        toast.success('Collection created successfully');
      } else {
        throw new Error('Failed to create collection');
      }
    } catch (error) {
      console.error('Error creating collection:', error);
      toast.error('Failed to create collection');
    }
  };

  const handleUpdateCollection = async () => {
    if (!selectedCollection) return;

    try {
      const response = await fetch(`/api/citations/collections/${selectedCollection.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          isPublic: formData.isPublic,
          tags: formData.tags,
        }),
      });

      if (response.ok) {
        const { collection } = await response.json();
        setCollections(prev => ({
          ...prev,
          ownCollections: prev.ownCollections.map(c => 
            c.id === collection.id ? collection : c
          ),
        }));
        setIsEditDialogOpen(false);
        setSelectedCollection(null);
        resetForm();
        toast.success('Collection updated successfully');
      } else {
        throw new Error('Failed to update collection');
      }
    } catch (error) {
      console.error('Error updating collection:', error);
      toast.error('Failed to update collection');
    }
  };

  const handleDeleteCollection = async (collectionId: string) => {
    if (!confirm('Are you sure you want to delete this collection? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`/api/citations/collections/${collectionId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setCollections(prev => ({
          ...prev,
          ownCollections: prev.ownCollections.filter(c => c.id !== collectionId),
        }));
        toast.success('Collection deleted successfully');
      } else {
        throw new Error('Failed to delete collection');
      }
    } catch (error) {
      console.error('Error deleting collection:', error);
      toast.error('Failed to delete collection');
    }
  };

  const handleAddCollaborator = async () => {
    if (!selectedCollection || !collaboratorEmail) return;

    try {
      const response = await fetch(`/api/citations/collections/${selectedCollection.id}/collaborators`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: collaboratorEmail,
          permission: collaboratorPermission,
        }),
      });

      if (response.ok) {
        const { collaborator } = await response.json();
        setSelectedCollection(prev => prev ? {
          ...prev,
          collaborators: [...prev.collaborators, collaborator],
        } : null);
        setCollaboratorEmail('');
        setCollaboratorPermission('read');
        toast.success('Collaborator added successfully');
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add collaborator');
      }
    } catch (error) {
      console.error('Error adding collaborator:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to add collaborator');
    }
  };

  const handleRemoveCollaborator = async (userId: string) => {
    if (!selectedCollection) return;

    try {
      const response = await fetch(`/api/citations/collections/${selectedCollection.id}/collaborators?userId=${userId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setSelectedCollection(prev => prev ? {
          ...prev,
          collaborators: prev.collaborators.filter(c => c.user.id !== userId),
        } : null);
        toast.success('Collaborator removed successfully');
      } else {
        throw new Error('Failed to remove collaborator');
      }
    } catch (error) {
      console.error('Error removing collaborator:', error);
      toast.error('Failed to remove collaborator');
    }
  };

  const handleExportCollection = async (collectionId: string, format: 'bibtex' | 'ris' | 'json') => {
    try {
      const response = await fetch(`/api/citations/collections/${collectionId}/export?format=${format}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `collection-${collectionId}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Collection exported successfully');
      } else {
        throw new Error('Failed to export collection');
      }
    } catch (error) {
      console.error('Error exporting collection:', error);
      toast.error('Failed to export collection');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isPublic: false,
      tags: [],
      selectedCitations: [],
    });
    setNewTag('');
  };

  const openEditDialog = (collection: Collection) => {
    setSelectedCollection(collection);
    setFormData({
      name: collection.name,
      description: collection.description || '',
      isPublic: collection.isPublic,
      tags: collection.tags || [],
      selectedCitations: [],
    });
    setIsEditDialogOpen(true);
  };

  const openCollaboratorDialog = (collection: Collection) => {
    setSelectedCollection(collection);
    setIsCollaboratorDialogOpen(true);
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove),
    }));
  };

  const toggleCitationSelection = (citationId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedCitations: prev.selectedCitations.includes(citationId)
        ? prev.selectedCitations.filter(id => id !== citationId)
        : [...prev.selectedCitations, citationId],
    }));
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading collections...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Reference Collections</h2>
          <p className="text-muted-foreground">
            Organize and share your citations in collections
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <FolderPlus className="h-4 w-4 mr-2" />
              New Collection
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Collection</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Collection Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter collection name"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description"
                  rows={3}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={formData.isPublic}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPublic: checked }))}
                />
                <label className="text-sm font-medium">Make collection public</label>
              </div>
              
              {/* Tags */}
              <div>
                <label className="text-sm font-medium">Tags</label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add a tag"
                    onKeyPress={(e) => e.key === 'Enter' && addTag()}
                  />
                  <Button type="button" onClick={addTag} size="sm">
                    <Tag className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {formData.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => removeTag(tag)}>
                      {tag} ×
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Citation Selection */}
              <div>
                <label className="text-sm font-medium">Select Citations to Include</label>
                <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-2">
                  {availableCitations.map(citation => (
                    <div key={citation.id} className="flex items-start space-x-2">
                      <Checkbox
                        checked={formData.selectedCitations.includes(citation.id)}
                        onCheckedChange={() => toggleCitationSelection(citation.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{citation.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {citation.authors.map(a => `${a.firstName} ${a.lastName}`).join(', ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateCollection} disabled={!formData.name.trim()}>
                Create Collection
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Own Collections */}
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Folder className="h-5 w-5" />
          My Collections ({collections.ownCollections.length})
        </h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collections.ownCollections.map(collection => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              isOwner={true}
              onEdit={() => openEditDialog(collection)}
              onDelete={() => handleDeleteCollection(collection.id)}
              onManageCollaborators={() => openCollaboratorDialog(collection)}
              onExport={(format) => handleExportCollection(collection.id, format)}
            />
          ))}
        </div>
      </div>

      {/* Shared Collections */}
      {collections.sharedCollections.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Users className="h-5 w-5" />
            Shared with Me ({collections.sharedCollections.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {collections.sharedCollections.map(collection => (
              <CollectionCard
                key={collection.id}
                collection={collection}
                isOwner={false}
                onExport={(format) => handleExportCollection(collection.id, format)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Collection</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Collection Name</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter collection name"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Optional description"
                rows={3}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                checked={formData.isPublic}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPublic: checked }))}
              />
              <label className="text-sm font-medium">Make collection public</label>
            </div>
            
            {/* Tags */}
            <div>
              <label className="text-sm font-medium">Tags</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Add a tag"
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                />
                <Button type="button" onClick={addTag} size="sm">
                  <Tag className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1">
                {formData.tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => removeTag(tag)}>
                    {tag} ×
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateCollection} disabled={!formData.name.trim()}>
              Update Collection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Collaborator Management Dialog */}
      <Dialog open={isCollaboratorDialogOpen} onOpenChange={setIsCollaboratorDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Collaborators</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Add Collaborator */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Add Collaborator</label>
              <div className="flex gap-2">
                <Input
                  value={collaboratorEmail}
                  onChange={(e) => setCollaboratorEmail(e.target.value)}
                  placeholder="Enter email address"
                  type="email"
                />
                <Select value={collaboratorPermission} onValueChange={(value: any) => setCollaboratorPermission(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="read">Read</SelectItem>
                    <SelectItem value="write">Write</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleAddCollaborator} disabled={!collaboratorEmail.trim()}>
                  <UserPlus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Current Collaborators */}
            <div>
              <label className="text-sm font-medium">Current Collaborators</label>
              <div className="space-y-2 mt-2">
                {selectedCollection?.collaborators.map(collaborator => (
                  <div key={collaborator.id} className="flex items-center justify-between p-2 border rounded">
                    <div>
                      <p className="font-medium">
                        {collaborator.user.firstName} {collaborator.user.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">{collaborator.user.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{collaborator.permission}</Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveCollaborator(collaborator.user.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {selectedCollection?.collaborators.length === 0 && (
                  <p className="text-muted-foreground text-center py-4">No collaborators yet</p>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsCollaboratorDialogOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface CollectionCardProps {
  collection: Collection;
  isOwner: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onManageCollaborators?: () => void;
  onExport: (format: 'bibtex' | 'ris' | 'json') => void;
}

function CollectionCard({ 
  collection, 
  isOwner, 
  onEdit, 
  onDelete, 
  onManageCollaborators, 
  onExport 
}: CollectionCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            {collection.isPublic ? (
              <Globe className="h-4 w-4 text-green-600" />
            ) : (
              <Lock className="h-4 w-4 text-gray-600" />
            )}
            <CardTitle className="text-lg">{collection.name}</CardTitle>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isOwner && onEdit && (
                <DropdownMenuItem onClick={onEdit}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </DropdownMenuItem>
              )}
              {isOwner && onManageCollaborators && (
                <DropdownMenuItem onClick={onManageCollaborators}>
                  <Users className="h-4 w-4 mr-2" />
                  Collaborators
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onExport('bibtex')}>
                <Download className="h-4 w-4 mr-2" />
                Export BibTeX
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport('ris')}>
                <Download className="h-4 w-4 mr-2" />
                Export RIS
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport('json')}>
                <Download className="h-4 w-4 mr-2" />
                Export JSON
              </DropdownMenuItem>
              {isOwner && onDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onDelete} className="text-destructive">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        {collection.description && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
            {collection.description}
          </p>
        )}
        
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BookOpen className="h-4 w-4" />
            <span>{collection.citations.length} citations</span>
          </div>
          
          {collection.collaborators.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{collection.collaborators.length} collaborators</span>
            </div>
          )}

          {collection.tags && collection.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {collection.tags.slice(0, 3).map(tag => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {collection.tags.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{collection.tags.length - 3} more
                </Badge>
              )}
            </div>
          )}

          <div className="text-xs text-muted-foreground">
            Created by {collection.createdBy.firstName} {collection.createdBy.lastName}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}