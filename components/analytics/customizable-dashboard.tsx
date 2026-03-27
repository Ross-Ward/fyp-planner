'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult
} from '@hello-pangea/dnd';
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
  Settings,
  Plus,
  Trash2,
  Move,
  Eye,
  EyeOff,
  RotateCcw,
  Save,
  Download,
  Upload,
  Grid3X3,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Clock,
  Target,
  Users,
  Award,
  Calendar
} from 'lucide-react';

interface CustomizableDashboardProps {
  userId?: string;
  userRole: 'STUDENT' | 'LECTURER' | 'ADMIN';
}

interface Widget {
  id: string;
  type: 'metric' | 'chart' | 'list' | 'progress' | 'calendar';
  title: string;
  size: 'small' | 'medium' | 'large';
  position: { x: number; y: number };
  visible: boolean;
  config: {
    dataSource: string;
    chartType?: 'bar' | 'line' | 'pie' | 'area';
    timeframe?: string;
    filters?: Record<string, any>;
    refreshInterval?: number;
  };
  data?: any;
}

interface DashboardLayout {
  id: string;
  name: string;
  widgets: Widget[];
  isDefault: boolean;
  createdAt: string;
}

const WIDGET_TEMPLATES = [
  {
    id: 'task-completion',
    type: 'metric',
    title: 'Task Completion Rate',
    icon: Target,
    description: 'Shows your current task completion percentage',
    defaultSize: 'small',
    dataSource: 'tasks'
  },
  {
    id: 'engagement-trend',
    type: 'chart',
    title: 'Engagement Trend',
    icon: TrendingUp,
    description: 'Line chart showing engagement over time',
    defaultSize: 'medium',
    dataSource: 'engagement'
  },
  {
    id: 'grade-distribution',
    type: 'chart',
    title: 'Grade Distribution',
    icon: BarChart3,
    description: 'Bar chart of your grades across submissions',
    defaultSize: 'medium',
    dataSource: 'grades'
  },
  {
    id: 'time-tracking',
    type: 'metric',
    title: 'Time Spent Today',
    icon: Clock,
    description: 'Total time spent on platform today',
    defaultSize: 'small',
    dataSource: 'time'
  },
  {
    id: 'upcoming-deadlines',
    type: 'list',
    title: 'Upcoming Deadlines',
    icon: Calendar,
    description: 'List of tasks and submissions due soon',
    defaultSize: 'medium',
    dataSource: 'deadlines'
  },
  {
    id: 'performance-radar',
    type: 'chart',
    title: 'Performance Overview',
    icon: PieChartIcon,
    description: 'Radar chart showing performance across dimensions',
    defaultSize: 'large',
    dataSource: 'performance'
  },
  {
    id: 'peer-comparison',
    type: 'metric',
    title: 'Peer Ranking',
    icon: Users,
    description: 'Your ranking compared to peers',
    defaultSize: 'small',
    dataSource: 'ranking'
  },
  {
    id: 'achievement-progress',
    type: 'progress',
    title: 'Achievement Progress',
    icon: Award,
    description: 'Progress towards various achievements',
    defaultSize: 'medium',
    dataSource: 'achievements'
  }
];

export function CustomizableDashboard({ userId, userRole }: CustomizableDashboardProps) {
  const [layouts, setLayouts] = useState<DashboardLayout[]>([]);
  const [currentLayout, setCurrentLayout] = useState<DashboardLayout | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showWidgetLibrary, setShowWidgetLibrary] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardLayouts();
  }, [userId]);

  useEffect(() => {
    if (currentLayout) {
      loadWidgetData();
    }
  }, [currentLayout]);

  const loadDashboardLayouts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/analytics/dashboard/layouts');
      if (response.ok) {
        const data = await response.json();
        setLayouts(data.layouts);
        setCurrentLayout(data.layouts.find((l: DashboardLayout) => l.isDefault) || data.layouts[0] || null);
      }
    } catch (error) {
      console.error('Failed to load dashboard layouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWidgetData = async () => {
    if (!currentLayout) return;

    const updatedWidgets = await Promise.all(
      currentLayout.widgets.map(async (widget) => {
        try {
          const params = new URLSearchParams({
            dataSource: widget.config.dataSource,
            timeframe: widget.config.timeframe || '30d',
            ...(userId && { studentId: userId })
          });

          const response = await fetch(`/api/analytics/widget-data?${params}`);
          if (response.ok) {
            const data = await response.json();
            return { ...widget, data };
          }
        } catch (error) {
          console.error(`Failed to load data for widget ${widget.id}:`, error);
        }
        return widget;
      })
    );

    setCurrentLayout(prev => prev ? { ...prev, widgets: updatedWidgets } : null);
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination || !currentLayout) return;

    const newWidgets = Array.from(currentLayout.widgets);
    const [reorderedWidget] = newWidgets.splice(result.source.index, 1);
    newWidgets.splice(result.destination.index, 0, reorderedWidget);

    setCurrentLayout({
      ...currentLayout,
      widgets: newWidgets
    });
  };

  const addWidget = (templateId: string) => {
    if (!currentLayout) return;

    const template = WIDGET_TEMPLATES.find(t => t.id === templateId);
    if (!template) return;

    const newWidget: Widget = {
      id: `${templateId}-${Date.now()}`,
      type: template.type as Widget['type'],
      title: template.title,
      size: template.defaultSize as Widget['size'],
      position: { x: 0, y: 0 },
      visible: true,
      config: {
        dataSource: template.dataSource,
        timeframe: '30d',
        refreshInterval: 300000 // 5 minutes
      }
    };

    setCurrentLayout({
      ...currentLayout,
      widgets: [...currentLayout.widgets, newWidget]
    });

    setShowWidgetLibrary(false);
  };

  const removeWidget = (widgetId: string) => {
    if (!currentLayout) return;

    setCurrentLayout({
      ...currentLayout,
      widgets: currentLayout.widgets.filter(w => w.id !== widgetId)
    });
  };

  const toggleWidgetVisibility = (widgetId: string) => {
    if (!currentLayout) return;

    setCurrentLayout({
      ...currentLayout,
      widgets: currentLayout.widgets.map(w =>
        w.id === widgetId ? { ...w, visible: !w.visible } : w
      )
    });
  };

  const updateWidgetConfig = (widgetId: string, config: Partial<Widget['config']>) => {
    if (!currentLayout) return;

    setCurrentLayout({
      ...currentLayout,
      widgets: currentLayout.widgets.map(w =>
        w.id === widgetId ? { ...w, config: { ...w.config, ...config } } : w
      )
    });
  };

  const saveLayout = async () => {
    if (!currentLayout) return;

    try {
      const response = await fetch('/api/analytics/dashboard/layouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentLayout)
      });

      if (response.ok) {
        setIsEditing(false);
        // Refresh layouts
        loadDashboardLayouts();
      }
    } catch (error) {
      console.error('Failed to save layout:', error);
    }
  };

  const createNewLayout = () => {
    const newLayout: DashboardLayout = {
      id: `layout-${Date.now()}`,
      name: `Custom Layout ${layouts.length + 1}`,
      widgets: [],
      isDefault: false,
      createdAt: new Date().toISOString()
    };

    setLayouts([...layouts, newLayout]);
    setCurrentLayout(newLayout);
    setIsEditing(true);
  };

  const exportLayout = () => {
    if (!currentLayout) return;

    const dataStr = JSON.stringify(currentLayout, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `dashboard-layout-${currentLayout.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
  };

  const importLayout = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedLayout = JSON.parse(e.target?.result as string);
        importedLayout.id = `imported-${Date.now()}`;
        importedLayout.name = `Imported ${importedLayout.name}`;
        importedLayout.isDefault = false;
        
        setLayouts([...layouts, importedLayout]);
        setCurrentLayout(importedLayout);
      } catch (error) {
        console.error('Failed to import layout:', error);
      }
    };
    reader.readAsText(file);
  };

  const renderWidget = (widget: Widget) => {
    if (!widget.visible) return null;

    const sizeClasses = {
      small: 'col-span-1 row-span-1',
      medium: 'col-span-2 row-span-1',
      large: 'col-span-2 row-span-2'
    };

    return (
      <Card key={widget.id} className={`${sizeClasses[widget.size]} relative group`}>
        {isEditing && (
          <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleWidgetVisibility(widget.id)}
              >
                {widget.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => removeWidget(widget.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}
        
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            {isEditing && <Move className="h-4 w-4 text-gray-400" />}
            {widget.title}
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          {renderWidgetContent(widget)}
        </CardContent>
      </Card>
    );
  };

  const renderWidgetContent = (widget: Widget) => {
    if (!widget.data) {
      return (
        <div className="flex items-center justify-center h-20">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    switch (widget.type) {
      case 'metric':
        return (
          <div className="space-y-2">
            <div className="text-2xl font-bold">{widget.data.value}</div>
            <div className="text-sm text-gray-600">{widget.data.label}</div>
            {widget.data.progress && (
              <Progress value={widget.data.progress} />
            )}
          </div>
        );

      case 'chart':
        return (
          <ResponsiveContainer width="100%" height={200}>
            {widget.config.chartType === 'line' && (
              <LineChart data={widget.data.chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="x" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="y" stroke="#8884d8" />
              </LineChart>
            )}
            {widget.config.chartType === 'bar' && (
              <BarChart data={widget.data.chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="x" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="y" fill="#8884d8" />
              </BarChart>
            )}
            {widget.config.chartType === 'pie' && (
              <PieChart>
                <Pie
                  data={widget.data.chartData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {widget.data.chartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 60%)`} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            )}
          </ResponsiveContainer>
        );

      case 'list':
        return (
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {widget.data.items?.map((item: any, index: number) => (
              <div key={index} className="flex justify-between items-center text-sm">
                <span>{item.title}</span>
                <Badge variant="outline">{item.status}</Badge>
              </div>
            ))}
          </div>
        );

      case 'progress':
        return (
          <div className="space-y-3">
            {widget.data.items?.map((item: any, index: number) => (
              <div key={index} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span>{item.progress}%</span>
                </div>
                <Progress value={item.progress} />
              </div>
            ))}
          </div>
        );

      default:
        return <div>Widget type not supported</div>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Grid3X3 className="h-6 w-6" />
            Analytics Dashboard
          </h2>
          <p className="text-gray-600">Customize your learning analytics view</p>
        </div>
        
        <div className="flex gap-2 flex-wrap">
          <Select 
            value={currentLayout?.id || ''} 
            onValueChange={(layoutId) => {
              const layout = layouts.find(l => l.id === layoutId);
              if (layout) setCurrentLayout(layout);
            }}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select layout" />
            </SelectTrigger>
            <SelectContent>
              {layouts.map(layout => (
                <SelectItem key={layout.id} value={layout.id}>
                  {layout.name} {layout.isDefault && '(Default)'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={createNewLayout}>
            <Plus className="h-4 w-4 mr-2" />
            New Layout
          </Button>
          
          <Button
            variant={isEditing ? 'default' : 'outline'}
            onClick={() => setIsEditing(!isEditing)}
          >
            <Settings className="h-4 w-4 mr-2" />
            {isEditing ? 'Done Editing' : 'Edit'}
          </Button>
          
          {isEditing && (
            <>
              <Button variant="outline" onClick={() => setShowWidgetLibrary(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Widget
              </Button>
              
              <Button onClick={saveLayout}>
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            </>
          )}
          
          <div className="flex gap-1">
            <Button variant="outline" size="sm" onClick={exportLayout}>
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" asChild>
              <label>
                <Upload className="h-4 w-4" />
                <input
                  type="file"
                  accept=".json"
                  onChange={importLayout}
                  className="hidden"
                />
              </label>
            </Button>
          </div>
        </div>
      </div>

      {/* Dashboard Grid */}
      {currentLayout && (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="dashboard" direction="horizontal">
            {(provided) => (
              <div
                {...provided.droppableProps}
                ref={provided.innerRef}
                className="grid grid-cols-4 gap-4 auto-rows-fr"
              >
                {currentLayout.widgets.map((widget, index) => (
                  <Draggable
                    key={widget.id}
                    draggableId={widget.id}
                    index={index}
                    isDragDisabled={!isEditing}
                  >
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                      >
                        {renderWidget(widget)}
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}

      {/* Widget Library Dialog */}
      <Dialog open={showWidgetLibrary} onOpenChange={setShowWidgetLibrary}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Widget Library</DialogTitle>
            <DialogDescription>
              Choose widgets to add to your dashboard
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {WIDGET_TEMPLATES.map(template => (
              <Card key={template.id} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <template.icon className="h-4 w-4" />
                    {template.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-gray-600 mb-3">{template.description}</p>
                  <Button 
                    size="sm" 
                    onClick={() => addWidget(template.id)}
                    className="w-full"
                  >
                    Add Widget
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}