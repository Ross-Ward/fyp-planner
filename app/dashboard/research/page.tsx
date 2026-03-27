'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Modal } from '@/components/ui/modal';
import { CitationForm } from '@/components/research/citation-form';
import { CitationList } from '@/components/research/citation-list';
import { CitationImport } from '@/components/research/citation-import';
import { BibliographyGenerator } from '@/components/research/bibliography-generator';
import { CollectionManager } from '@/components/research/collection-manager';
import { CitationAnnotations } from '@/components/research/citation-annotations';
import { ReferenceBackup } from '@/components/research/reference-backup';
import { 
  BookOpen, 
  Plus, 
  Download, 
  FileText, 
  Search,
  Loader2,
  Folder,
  MessageSquare,
  Database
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
  doi?: string;
  url?: string;
  citationType: string;
  citationStyle: string;
  notes?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

interface Project {
  id: string;
  title: string;
}

export default function ResearchPage() {
  const { data: session } = useSession();
  const [citations, setCitations] = useState<Citation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal states
  const [showAddForm, setShowAddForm] = useState(false);
  const [showImportForm, setShowImportForm] = useState(false);
  const [showBibliographyGenerator, setShowBibliographyGenerator] = useState(false);
  const [editingCitation, setEditingCitation] = useState<Citation | null>(null);
  const [selectedCitationForAnnotations, setSelectedCitationForAnnotations] = useState<Citation | null>(null);
  const [activeTab, setActiveTab] = useState('citations');

  // Fetch user's projects
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch('/api/projects');
        if (response.ok) {
          const data = await response.json();
          setProjects(data.projects || []);
          if (data.projects?.length > 0) {
            setSelectedProject(data.projects[0].id);
          }
        }
      } catch (error) {
        console.error('Error fetching projects:', error);
        toast.error('Failed to load projects');
      }
    };

    if (session?.user) {
      fetchProjects();
    }
  }, [session]);

  // Fetch citations for selected project
  useEffect(() => {
    const fetchCitations = async () => {
      if (!selectedProject) {
        setCitations([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const response = await fetch(`/api/citations?projectId=${selectedProject}`);
        if (response.ok) {
          const data = await response.json();
          setCitations(data.citations || []);
        } else {
          toast.error('Failed to load citations');
        }
      } catch (error) {
        console.error('Error fetching citations:', error);
        toast.error('Failed to load citations');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCitations();
  }, [selectedProject]);

  const handleAddCitation = async (data: any) => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/citations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, projectId: selectedProject }),
      });

      if (response.ok) {
        const result = await response.json();
        setCitations([result.citation, ...citations]);
        setShowAddForm(false);
        toast.success('Citation added successfully');
      } else {
        const error = await response.json();
        if (response.status === 409) {
          toast.error('This citation already exists in your library');
        } else {
          toast.error(error.error || 'Failed to add citation');
        }
      }
    } catch (error) {
      console.error('Error adding citation:', error);
      toast.error('Network error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditCitation = async (data: any) => {
    if (!editingCitation) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/citations/${editingCitation.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        setCitations(citations.map(c => c.id === editingCitation.id ? result.citation : c));
        setEditingCitation(null);
        toast.success('Citation updated successfully');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to update citation');
      }
    } catch (error) {
      console.error('Error updating citation:', error);
      toast.error('Network error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCitation = async (citationId: string) => {
    if (!confirm('Are you sure you want to delete this citation?')) return;

    try {
      const response = await fetch(`/api/citations/${citationId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setCitations(citations.filter(c => c.id !== citationId));
        toast.success('Citation deleted successfully');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete citation');
      }
    } catch (error) {
      console.error('Error deleting citation:', error);
      toast.error('Network error occurred');
    }
  };

  const handleImportSuccess = (citation: Citation) => {
    setCitations([citation, ...citations]);
    setShowImportForm(false);
    toast.success('Citation imported successfully');
  };

  const handleViewAnnotations = (citation: Citation) => {
    setSelectedCitationForAnnotations(citation);
    setActiveTab('annotations');
  };

  const refreshCitations = () => {
    // Trigger re-fetch by updating the dependency
    if (selectedProject) {
      const fetchCitations = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`/api/citations?projectId=${selectedProject}`);
          if (response.ok) {
            const data = await response.json();
            setCitations(data.citations || []);
          }
        } catch (error) {
          console.error('Error refreshing citations:', error);
        } finally {
          setIsLoading(false);
        }
      };
      fetchCitations();
    }
  };

  const getProjectStats = () => {
    const totalCitations = citations.length;
    const citationTypes = citations.reduce((acc, citation) => {
      acc[citation.citationType] = (acc[citation.citationType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const citationStyles = citations.reduce((acc, citation) => {
      acc[citation.citationStyle] = (acc[citation.citationStyle] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return { totalCitations, citationTypes, citationStyles };
  };

  const stats = getProjectStats();

  if (!session?.user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
          <p className="text-muted-foreground">Please sign in to access the research management system.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BookOpen className="h-8 w-8" />
            Research Management
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your citations, references, and bibliography
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button 
            onClick={() => setShowImportForm(true)}
            variant="outline"
            disabled={!selectedProject}
          >
            <Download className="h-4 w-4 mr-2" />
            Import Citation
          </Button>
          <Button 
            onClick={() => setShowAddForm(true)}
            disabled={!selectedProject}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Citation
          </Button>
        </div>
      </div>

      {/* Project Selection */}
      {projects.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Project</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {projects.map((project) => (
                <Button
                  key={project.id}
                  variant={selectedProject === project.id ? "default" : "outline"}
                  onClick={() => setSelectedProject(project.id)}
                >
                  {project.title}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Project State */}
      {projects.length === 0 && !isLoading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
            <p className="text-muted-foreground text-center">
              You need to have at least one project to manage citations. 
              Please create a project first.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      {selectedProject && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="citations">Citations</TabsTrigger>
            <TabsTrigger value="collections">
              <Folder className="h-4 w-4 mr-2" />
              Collections
            </TabsTrigger>
            <TabsTrigger value="annotations">
              <MessageSquare className="h-4 w-4 mr-2" />
              Annotations
            </TabsTrigger>
            <TabsTrigger value="import">Import</TabsTrigger>
            <TabsTrigger value="backup">
              <Database className="h-4 w-4 mr-2" />
              Backup
            </TabsTrigger>
            <TabsTrigger value="statistics">Statistics</TabsTrigger>
          </TabsList>

          <TabsContent value="citations" className="space-y-6">
            {/* Quick Actions */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-wrap gap-2">
                  <Button 
                    onClick={() => setShowBibliographyGenerator(true)}
                    variant="outline"
                    disabled={citations.length === 0}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Generate Bibliography
                  </Button>
                  <Button 
                    onClick={refreshCitations}
                    variant="outline"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4 mr-2" />
                    )}
                    Refresh
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Citations List */}
            {isLoading ? (
              <Card>
                <CardContent className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin mr-2" />
                  <span>Loading citations...</span>
                </CardContent>
              </Card>
            ) : (
              <CitationList
                citations={citations}
                onEdit={setEditingCitation}
                onDelete={handleDeleteCitation}
                onRefresh={refreshCitations}
                onViewAnnotations={handleViewAnnotations}
                isLoading={isLoading}
              />
            )}
          </TabsContent>

          <TabsContent value="collections" className="space-y-6">
            <CollectionManager
              projectId={selectedProject}
              availableCitations={citations}
              onRefresh={refreshCitations}
            />
          </TabsContent>

          <TabsContent value="annotations" className="space-y-6">
            {selectedCitationForAnnotations ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCitationForAnnotations(null)}
                  >
                    ← Back to Citations
                  </Button>
                </div>
                <CitationAnnotations
                  citation={selectedCitationForAnnotations}
                  currentUserId={session.user.id}
                />
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Citation Annotations</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    Select a citation from the Citations tab to view and add annotations.
                  </p>
                  <Button onClick={() => setActiveTab('citations')} variant="outline">
                    <BookOpen className="h-4 w-4 mr-2" />
                    Browse Citations
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="import" className="space-y-6">
            <CitationImport
              projectId={selectedProject}
              onImportSuccess={handleImportSuccess}
              onCancel={() => {}}
            />
          </TabsContent>

          <TabsContent value="backup" className="space-y-6">
            <ReferenceBackup projectId={selectedProject} />
          </TabsContent>

          <TabsContent value="statistics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Total Citations */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Citations</CardTitle>
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalCitations}</div>
                </CardContent>
              </Card>

              {/* Citation Types */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Citation Types</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {Object.entries(stats.citationTypes).map(([type, count]) => (
                    <div key={type} className="flex justify-between">
                      <span className="capitalize">{type}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Citation Styles */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Citation Styles</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {Object.entries(stats.citationStyles).map(([style, count]) => (
                    <div key={style} className="flex justify-between">
                      <span>{style}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      )}

      {/* Modals */}
      <Modal open={showAddForm} onOpenChange={setShowAddForm}>
        <CitationForm
          projectId={selectedProject}
          onSubmit={handleAddCitation}
          onCancel={() => setShowAddForm(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      <Modal open={!!editingCitation} onOpenChange={(open) => !open && setEditingCitation(null)}>
        {editingCitation && (
          <CitationForm
            projectId={selectedProject}
            citation={editingCitation}
            onSubmit={handleEditCitation}
            onCancel={() => setEditingCitation(null)}
            isLoading={isSubmitting}
          />
        )}
      </Modal>

      <Modal open={showImportForm} onOpenChange={setShowImportForm}>
        <CitationImport
          projectId={selectedProject}
          onImportSuccess={handleImportSuccess}
          onCancel={() => setShowImportForm(false)}
        />
      </Modal>

      <Modal open={showBibliographyGenerator} onOpenChange={setShowBibliographyGenerator}>
        <BibliographyGenerator
          projectId={selectedProject}
          citations={citations}
          onClose={() => setShowBibliographyGenerator(false)}
        />
      </Modal>
    </div>
  );
}