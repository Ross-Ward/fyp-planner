'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import {
  FileText,
  Download,
  Share2,
  Calendar as CalendarIcon,
  Clock,
  Users,
  BarChart3,
  Settings,
  Plus,
  Edit,
  Trash2,
  Eye,
  Send,
  Filter,
  Search,
  RefreshCw,
  Save,
  Copy,
  Mail,
  Link,
  FileSpreadsheet,
  FileImage,
  Printer
} from 'lucide-react';
import { format } from 'date-fns';

interface ReportingSystemProps {
  userRole: 'STUDENT' | 'LECTURER' | 'ADMIN';
}

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: 'academic' | 'supervision' | 'administrative' | 'custom';
  stakeholders: string[];
  sections: ReportSection[];
  schedule?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annually' | 'custom';
    dayOfWeek?: number;
    dayOfMonth?: number;
    time?: string;
    enabled: boolean;
  };
  access: {
    viewers: string[];
    editors: string[];
    isPublic: boolean;
  };
  lastGenerated?: string;
  createdAt: string;
  updatedAt: string;
}

interface ReportSection {
  id: string;
  type: 'chart' | 'table' | 'metric' | 'text' | 'image';
  title: string;
  description?: string;
  dataSource: string;
  visualization?: {
    chartType: 'bar' | 'line' | 'pie' | 'area' | 'scatter';
    xAxis?: string;
    yAxis?: string;
    groupBy?: string;
  };
  filters?: Record<string, any>;
  formatting?: {
    showTitle: boolean;
    showDescription: boolean;
    size: 'small' | 'medium' | 'large';
    position: number;
  };
}

interface GeneratedReport {
  id: string;
  templateId: string;
  templateName: string;
  generatedAt: string;
  generatedBy: string;
  parameters: Record<string, any>;
  status: 'generating' | 'completed' | 'failed';
  fileUrl?: string;
  shareUrl?: string;
  recipients?: string[];
  downloadCount: number;
}

const REPORT_CATEGORIES = [
  { value: 'academic', label: 'Academic Performance', icon: BarChart3 },
  { value: 'supervision', label: 'Supervision Analytics', icon: Users },
  { value: 'administrative', label: 'Administrative Reports', icon: FileText },
  { value: 'custom', label: 'Custom Reports', icon: Settings }
];

const STAKEHOLDER_TYPES = [
  'Students',
  'Lecturers',
  'Department Heads',
  'Academic Coordinators',
  'External Examiners',
  'Quality Assurance',
  'Senior Management'
];

const DATA_SOURCES = [
  { value: 'student_performance', label: 'Student Performance Data' },
  { value: 'project_progress', label: 'Project Progress Metrics' },
  { value: 'supervision_analytics', label: 'Supervision Analytics' },
  { value: 'engagement_metrics', label: 'Engagement Metrics' },
  { value: 'feedback_analysis', label: 'Feedback Analysis' },
  { value: 'time_tracking', label: 'Time Tracking Data' },
  { value: 'submission_analytics', label: 'Submission Analytics' },
  { value: 'meeting_analytics', label: 'Meeting Analytics' },
  { value: 'communication_stats', label: 'Communication Statistics' },
  { value: 'system_usage', label: 'System Usage Analytics' }
];

export function ReportingSystem({ userRole }: ReportingSystemProps) {
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [generatedReports, setGeneratedReports] = useState<GeneratedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      const [templatesResponse, reportsResponse] = await Promise.all([
        fetch('/api/analytics/reports/templates'),
        fetch('/api/analytics/reports/generated')
      ]);

      if (templatesResponse.ok) {
        const templatesData = await templatesResponse.json();
        setTemplates(templatesData.templates);
      }

      if (reportsResponse.ok) {
        const reportsData = await reportsResponse.json();
        setGeneratedReports(reportsData.reports);
      }
    } catch (error) {
      console.error('Failed to fetch report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async (templateId: string, parameters: Record<string, any>) => {
    try {
      const response = await fetch('/api/analytics/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId, parameters })
      });

      if (response.ok) {
        const result = await response.json();
        setGeneratedReports(prev => [result.report, ...prev]);
        setShowReportGenerator(false);
      }
    } catch (error) {
      console.error('Failed to generate report:', error);
    }
  };

  const scheduleReport = async (templateId: string, schedule: any) => {
    try {
      const response = await fetch('/api/analytics/reports/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId, schedule })
      });

      if (response.ok) {
        fetchReportData(); // Refresh data
      }
    } catch (error) {
      console.error('Failed to schedule report:', error);
    }
  };

  const shareReport = async (reportId: string, recipients: string[], message?: string) => {
    try {
      const response = await fetch('/api/analytics/reports/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, recipients, message })
      });

      if (response.ok) {
        // Show success message
      }
    } catch (error) {
      console.error('Failed to share report:', error);
    }
  };

  const exportReport = async (reportId: string, format: 'pdf' | 'excel' | 'csv' | 'png') => {
    try {
      const response = await fetch(`/api/analytics/reports/${reportId}/export?format=${format}`);
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-${reportId}.${format}`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Failed to export report:', error);
    }
  };

  const filteredTemplates = templates.filter(template => {
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6" />
            Comprehensive Reporting System
          </h2>
          <p className="text-gray-600">Create, schedule, and share detailed analytics reports</p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={() => setShowTemplateEditor(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Template
          </Button>
          <Button variant="outline" onClick={() => setShowReportGenerator(true)}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-500" />
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {REPORT_CATEGORIES.map(category => (
                <SelectItem key={category.value} value={category.value}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex items-center gap-2 flex-1">
          <Search className="h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search templates and reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-md"
          />
        </div>
        
        <Button variant="outline" onClick={fetchReportData}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="templates" className="space-y-4">
        <TabsList>
          <TabsTrigger value="templates">Report Templates</TabsTrigger>
          <TabsTrigger value="generated">Generated Reports</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled Reports</TabsTrigger>
          <TabsTrigger value="analytics">Report Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map(template => (
              <Card key={template.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                      <CardDescription className="mt-1">
                        {template.description}
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="ml-2">
                      {template.category}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Users className="h-4 w-4" />
                      <span>{template.stakeholders.join(', ')}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <BarChart3 className="h-4 w-4" />
                      <span>{template.sections.length} sections</span>
                    </div>
                    
                    {template.schedule?.enabled && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4" />
                        <span>Scheduled {template.schedule.frequency}</span>
                      </div>
                    )}
                    
                    {template.lastGenerated && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <CalendarIcon className="h-4 w-4" />
                        <span>Last: {format(new Date(template.lastGenerated), 'MMM dd, yyyy')}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2 mt-4">
                    <Button 
                      size="sm" 
                      onClick={() => {
                        setSelectedTemplate(template);
                        setShowReportGenerator(true);
                      }}
                    >
                      <BarChart3 className="h-3 w-3 mr-1" />
                      Generate
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => {
                        setSelectedTemplate(template);
                        setShowTemplateEditor(true);
                      }}
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                    <Button size="sm" variant="outline">
                      <Eye className="h-3 w-3 mr-1" />
                      Preview
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="generated" className="space-y-4">
          <div className="space-y-4">
            {generatedReports.map(report => (
              <Card key={report.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{report.templateName}</CardTitle>
                      <CardDescription>
                        Generated on {format(new Date(report.generatedAt), 'MMM dd, yyyy HH:mm')}
                        {report.generatedBy && ` by ${report.generatedBy}`}
                      </CardDescription>
                    </div>
                    <Badge variant={
                      report.status === 'completed' ? 'default' :
                      report.status === 'generating' ? 'secondary' : 'destructive'
                    }>
                      {report.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Download className="h-4 w-4" />
                        {report.downloadCount} downloads
                      </span>
                      {report.recipients && (
                        <span className="flex items-center gap-1">
                          <Share2 className="h-4 w-4" />
                          Shared with {report.recipients.length} people
                        </span>
                      )}
                    </div>
                    
                    {report.status === 'completed' && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => exportReport(report.id, 'pdf')}>
                          <Download className="h-3 w-3 mr-1" />
                          PDF
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => exportReport(report.id, 'excel')}>
                          <FileSpreadsheet className="h-3 w-3 mr-1" />
                          Excel
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => exportReport(report.id, 'csv')}>
                          <FileText className="h-3 w-3 mr-1" />
                          CSV
                        </Button>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline">
                              <Share2 className="h-3 w-3 mr-1" />
                              Share
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Share Report</DialogTitle>
                              <DialogDescription>
                                Share this report with colleagues or stakeholders
                              </DialogDescription>
                            </DialogHeader>
                            <ShareReportForm 
                              reportId={report.id}
                              onShare={shareReport}
                            />
                          </DialogContent>
                        </Dialog>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="scheduled" className="space-y-4">
          <div className="space-y-4">
            {templates.filter(t => t.schedule?.enabled).map(template => (
              <Card key={template.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                      <CardDescription>
                        Scheduled to run {template.schedule?.frequency}
                        {template.schedule?.time && ` at ${template.schedule.time}`}
                      </CardDescription>
                    </div>
                    <Badge variant="secondary">
                      {template.schedule?.frequency}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      <p>Next run: {/* Calculate next run time */}</p>
                      <p>Recipients: {template.access.viewers.length} people</p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Edit className="h-3 w-3 mr-1" />
                        Edit Schedule
                      </Button>
                      <Button size="sm" variant="outline">
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Run Now
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Templates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{templates.length}</div>
                <p className="text-xs text-gray-600">Active report templates</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Reports Generated</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{generatedReports.length}</div>
                <p className="text-xs text-gray-600">This month</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Scheduled Reports</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {templates.filter(t => t.schedule?.enabled).length}
                </div>
                <p className="text-xs text-gray-600">Automated reports</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Downloads</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {generatedReports.reduce((sum, r) => sum + r.downloadCount, 0)}
                </div>
                <p className="text-xs text-gray-600">All time</p>
              </CardContent>
            </Card>
          </div>

          {/* Usage Analytics Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Report Generation Trends</CardTitle>
              <CardDescription>
                Number of reports generated over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={[
                  { month: 'Jan', reports: 12 },
                  { month: 'Feb', reports: 18 },
                  { month: 'Mar', reports: 15 },
                  { month: 'Apr', reports: 22 },
                  { month: 'May', reports: 28 },
                  { month: 'Jun', reports: 25 }
                ]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="reports" stroke="#8884d8" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Popular Templates */}
          <Card>
            <CardHeader>
              <CardTitle>Most Used Templates</CardTitle>
              <CardDescription>
                Templates ranked by usage frequency
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {templates.slice(0, 5).map((template, index) => (
                  <div key={template.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                      <div>
                        <div className="font-medium">{template.name}</div>
                        <div className="text-sm text-gray-600">{template.category}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{Math.floor(Math.random() * 50) + 10} uses</div>
                      <div className="text-sm text-gray-600">This month</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Template Editor Dialog */}
      <Dialog open={showTemplateEditor} onOpenChange={setShowTemplateEditor}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedTemplate ? 'Edit Report Template' : 'Create New Report Template'}
            </DialogTitle>
            <DialogDescription>
              Design a custom report template with multiple sections and data visualizations
            </DialogDescription>
          </DialogHeader>
          <TemplateEditor 
            template={selectedTemplate}
            onSave={(template) => {
              // Handle template save
              setShowTemplateEditor(false);
              setSelectedTemplate(null);
              fetchReportData();
            }}
            onCancel={() => {
              setShowTemplateEditor(false);
              setSelectedTemplate(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Report Generator Dialog */}
      <Dialog open={showReportGenerator} onOpenChange={setShowReportGenerator}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Generate Report</DialogTitle>
            <DialogDescription>
              Configure parameters and generate a new report
            </DialogDescription>
          </DialogHeader>
          <ReportGenerator 
            template={selectedTemplate}
            templates={templates}
            onGenerate={generateReport}
            onCancel={() => {
              setShowReportGenerator(false);
              setSelectedTemplate(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Template Editor Component
function TemplateEditor({ template, onSave, onCancel }: {
  template: ReportTemplate | null;
  onSave: (template: ReportTemplate) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<Partial<ReportTemplate>>({
    name: template?.name || '',
    description: template?.description || '',
    category: template?.category || 'custom',
    stakeholders: template?.stakeholders || [],
    sections: template?.sections || [],
    access: template?.access || { viewers: [], editors: [], isPublic: false }
  });

  const addSection = () => {
    const newSection: ReportSection = {
      id: `section-${Date.now()}`,
      type: 'chart',
      title: 'New Section',
      dataSource: 'student_performance',
      formatting: {
        showTitle: true,
        showDescription: true,
        size: 'medium',
        position: formData.sections?.length || 0
      }
    };

    setFormData(prev => ({
      ...prev,
      sections: [...(prev.sections || []), newSection]
    }));
  };

  const updateSection = (sectionId: string, updates: Partial<ReportSection>) => {
    setFormData(prev => ({
      ...prev,
      sections: prev.sections?.map(section => 
        section.id === sectionId ? { ...section, ...updates } : section
      ) || []
    }));
  };

  const removeSection = (sectionId: string) => {
    setFormData(prev => ({
      ...prev,
      sections: prev.sections?.filter(section => section.id !== sectionId) || []
    }));
  };

  const handleSave = () => {
    const templateData: ReportTemplate = {
      id: template?.id || `template-${Date.now()}`,
      name: formData.name || 'Untitled Template',
      description: formData.description || '',
      category: formData.category || 'custom',
      stakeholders: formData.stakeholders || [],
      sections: formData.sections || [],
      access: formData.access || { viewers: [], editors: [], isPublic: false },
      createdAt: template?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSave(templateData);
  };

  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div className="space-y-4">
        <div>
          <Label htmlFor="name">Template Name</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter template name"
          />
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Describe what this report covers"
            rows={3}
          />
        </div>

        <div>
          <Label htmlFor="category">Category</Label>
          <Select 
            value={formData.category} 
            onValueChange={(value: any) => setFormData(prev => ({ ...prev, category: value }))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPORT_CATEGORIES.map(category => (
                <SelectItem key={category.value} value={category.value}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Target Stakeholders</Label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {STAKEHOLDER_TYPES.map(stakeholder => (
              <div key={stakeholder} className="flex items-center space-x-2">
                <Checkbox
                  id={stakeholder}
                  checked={formData.stakeholders?.includes(stakeholder)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setFormData(prev => ({
                        ...prev,
                        stakeholders: [...(prev.stakeholders || []), stakeholder]
                      }));
                    } else {
                      setFormData(prev => ({
                        ...prev,
                        stakeholders: prev.stakeholders?.filter(s => s !== stakeholder) || []
                      }));
                    }
                  }}
                />
                <Label htmlFor={stakeholder} className="text-sm">{stakeholder}</Label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Report Sections */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">Report Sections</h3>
          <Button onClick={addSection}>
            <Plus className="h-4 w-4 mr-2" />
            Add Section
          </Button>
        </div>

        <div className="space-y-4">
          {formData.sections?.map((section, index) => (
            <Card key={section.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Section {index + 1}</CardTitle>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => removeSection(section.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Section Title</Label>
                    <Input
                      value={section.title}
                      onChange={(e) => updateSection(section.id, { title: e.target.value })}
                      placeholder="Section title"
                    />
                  </div>
                  <div>
                    <Label>Section Type</Label>
                    <Select 
                      value={section.type} 
                      onValueChange={(value: any) => updateSection(section.id, { type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="chart">Chart</SelectItem>
                        <SelectItem value="table">Table</SelectItem>
                        <SelectItem value="metric">Metric</SelectItem>
                        <SelectItem value="text">Text</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Data Source</Label>
                  <Select 
                    value={section.dataSource} 
                    onValueChange={(value) => updateSection(section.id, { dataSource: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DATA_SOURCES.map(source => (
                        <SelectItem key={source.value} value={source.value}>
                          {source.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {section.type === 'chart' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Chart Type</Label>
                      <Select 
                        value={section.visualization?.chartType} 
                        onValueChange={(value: any) => updateSection(section.id, { 
                          visualization: { ...section.visualization, chartType: value }
                        })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bar">Bar Chart</SelectItem>
                          <SelectItem value="line">Line Chart</SelectItem>
                          <SelectItem value="pie">Pie Chart</SelectItem>
                          <SelectItem value="area">Area Chart</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Size</Label>
                      <Select 
                        value={section.formatting?.size} 
                        onValueChange={(value: any) => updateSection(section.id, { 
                          formatting: { ...section.formatting, size: value }
                        })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="small">Small</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="large">Large</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave}>
          <Save className="h-4 w-4 mr-2" />
          Save Template
        </Button>
      </div>
    </div>
  );
}

// Report Generator Component
function ReportGenerator({ template, templates, onGenerate, onCancel }: {
  template: ReportTemplate | null;
  templates: ReportTemplate[];
  onGenerate: (templateId: string, parameters: Record<string, any>) => void;
  onCancel: () => void;
}) {
  const [selectedTemplateId, setSelectedTemplateId] = useState(template?.id || '');
  const [parameters, setParameters] = useState<Record<string, any>>({
    dateRange: { start: new Date(), end: new Date() },
    includeCharts: true,
    includeRawData: false,
    format: 'pdf'
  });

  const handleGenerate = () => {
    if (selectedTemplateId) {
      onGenerate(selectedTemplateId, parameters);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Label>Select Template</Label>
        <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a report template" />
          </SelectTrigger>
          <SelectContent>
            {templates.map(template => (
              <SelectItem key={template.id} value={template.id}>
                {template.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-4">
        <h3 className="font-medium">Report Parameters</h3>
        
        <div>
          <Label>Output Format</Label>
          <Select 
            value={parameters.format} 
            onValueChange={(value) => setParameters(prev => ({ ...prev, format: value }))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pdf">PDF Document</SelectItem>
              <SelectItem value="excel">Excel Spreadsheet</SelectItem>
              <SelectItem value="csv">CSV Data</SelectItem>
              <SelectItem value="html">HTML Report</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="includeCharts"
            checked={parameters.includeCharts}
            onCheckedChange={(checked) => setParameters(prev => ({ ...prev, includeCharts: checked }))}
          />
          <Label htmlFor="includeCharts">Include charts and visualizations</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="includeRawData"
            checked={parameters.includeRawData}
            onCheckedChange={(checked) => setParameters(prev => ({ ...prev, includeRawData: checked }))}
          />
          <Label htmlFor="includeRawData">Include raw data tables</Label>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleGenerate} disabled={!selectedTemplateId}>
          <BarChart3 className="h-4 w-4 mr-2" />
          Generate Report
        </Button>
      </div>
    </div>
  );
}

// Share Report Form Component
function ShareReportForm({ reportId, onShare }: {
  reportId: string;
  onShare: (reportId: string, recipients: string[], message?: string) => void;
}) {
  const [recipients, setRecipients] = useState<string>('');
  const [message, setMessage] = useState('');

  const handleShare = () => {
    const recipientList = recipients.split(',').map(email => email.trim()).filter(Boolean);
    onShare(reportId, recipientList, message);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="recipients">Recipients (comma-separated emails)</Label>
        <Textarea
          id="recipients"
          value={recipients}
          onChange={(e) => setRecipients(e.target.value)}
          placeholder="user1@example.com, user2@example.com"
          rows={3}
        />
      </div>

      <div>
        <Label htmlFor="message">Message (optional)</Label>
        <Textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Add a personal message..."
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline">
          <Copy className="h-4 w-4 mr-2" />
          Copy Link
        </Button>
        <Button onClick={handleShare}>
          <Send className="h-4 w-4 mr-2" />
          Share Report
        </Button>
      </div>
    </div>
  );
}