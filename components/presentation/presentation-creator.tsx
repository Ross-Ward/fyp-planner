'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { 
  Presentation, 
  Plus, 
  Trash2, 
  Image, 
  Type,
  Video,
  BarChart3,
  Save,
  Play
} from 'lucide-react';

const presentationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  isPublic: z.boolean(),
  scheduledAt: z.string().optional(),
  duration: z.number().positive().optional(),
  maxAudience: z.number().positive().optional(),
});

type PresentationFormData = z.infer<typeof presentationSchema>;

interface Slide {
  id: string;
  type: 'title' | 'content' | 'image' | 'video' | 'chart';
  title?: string;
  content?: string;
  imageUrl?: string;
  videoUrl?: string;
  chartData?: any;
}

interface PresentationCreatorProps {
  onSave: (data: PresentationFormData & { content: Slide[] }) => Promise<void>;
  onPreview: (slides: Slide[]) => void;
  initialData?: {
    title: string;
    description?: string;
    isPublic: boolean;
    content: Slide[];
  };
  isLoading?: boolean;
}

export function PresentationCreator({
  onSave,
  onPreview,
  initialData,
  isLoading
}: PresentationCreatorProps) {
  const [slides, setSlides] = useState<Slide[]>(
    initialData?.content || [
      {
        id: '1',
        type: 'title',
        title: 'Presentation Title',
        content: 'Your subtitle here',
      },
    ]
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<PresentationFormData>({
    resolver: zodResolver(presentationSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      isPublic: initialData?.isPublic || false,
    },
  });

  const isPublic = watch('isPublic');

  const addSlide = (type: Slide['type']) => {
    const newSlide: Slide = {
      id: Date.now().toString(),
      type,
      title: type === 'title' ? 'New Title' : 'Slide Title',
      content: type === 'content' ? 'Your content here...' : '',
    };

    setSlides(prev => [...prev, newSlide]);
    setActiveSlide(slides.length);
  };

  const updateSlide = (index: number, updates: Partial<Slide>) => {
    setSlides(prev => prev.map((slide, i) => 
      i === index ? { ...slide, ...updates } : slide
    ));
  };

  const deleteSlide = (index: number) => {
    if (slides.length <= 1) return;
    
    setSlides(prev => prev.filter((_, i) => i !== index));
    setActiveSlide(Math.max(0, activeSlide - 1));
  };

  const moveSlide = (from: number, to: number) => {
    const newSlides = [...slides];
    const [moved] = newSlides.splice(from, 1);
    newSlides.splice(to, 0, moved);
    setSlides(newSlides);
    setActiveSlide(to);
  };

  const handleSave = async (data: PresentationFormData) => {
    setIsSaving(true);
    try {
      await onSave({
        ...data,
        content: slides,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const renderSlideEditor = (slide: Slide, index: number) => {
    switch (slide.type) {
      case 'title':
        return (
          <div className="space-y-4">
            <div>
              <Label>Main Title</Label>
              <Input
                value={slide.title || ''}
                onChange={(e) => updateSlide(index, { title: e.target.value })}
                placeholder="Enter main title"
              />
            </div>
            <div>
              <Label>Subtitle</Label>
              <Input
                value={slide.content || ''}
                onChange={(e) => updateSlide(index, { content: e.target.value })}
                placeholder="Enter subtitle"
              />
            </div>
          </div>
        );

      case 'content':
        return (
          <div className="space-y-4">
            <div>
              <Label>Slide Title</Label>
              <Input
                value={slide.title || ''}
                onChange={(e) => updateSlide(index, { title: e.target.value })}
                placeholder="Enter slide title"
              />
            </div>
            <div>
              <Label>Content</Label>
              <Textarea
                value={slide.content || ''}
                onChange={(e) => updateSlide(index, { content: e.target.value })}
                placeholder="Enter slide content"
                rows={6}
              />
            </div>
          </div>
        );

      case 'image':
        return (
          <div className="space-y-4">
            <div>
              <Label>Slide Title</Label>
              <Input
                value={slide.title || ''}
                onChange={(e) => updateSlide(index, { title: e.target.value })}
                placeholder="Enter slide title"
              />
            </div>
            <div>
              <Label>Image URL</Label>
              <Input
                value={slide.imageUrl || ''}
                onChange={(e) => updateSlide(index, { imageUrl: e.target.value })}
                placeholder="Enter image URL"
              />
            </div>
            <div>
              <Label>Caption</Label>
              <Textarea
                value={slide.content || ''}
                onChange={(e) => updateSlide(index, { content: e.target.value })}
                placeholder="Enter image caption"
                rows={3}
              />
            </div>
          </div>
        );

      default:
        return (
          <div className="text-center text-gray-500 py-8">
            Slide type "{slide.type}" editor not implemented
          </div>
        );
    }
  };

  const renderSlidePreview = (slide: Slide) => {
    switch (slide.type) {
      case 'title':
        return (
          <div className="text-center py-12">
            <h1 className="text-3xl font-bold mb-4">{slide.title}</h1>
            <p className="text-xl text-gray-600">{slide.content}</p>
          </div>
        );

      case 'content':
        return (
          <div className="py-8">
            <h2 className="text-2xl font-bold mb-6">{slide.title}</h2>
            <div className="text-gray-700 whitespace-pre-wrap">{slide.content}</div>
          </div>
        );

      case 'image':
        return (
          <div className="py-8">
            <h2 className="text-2xl font-bold mb-6">{slide.title}</h2>
            {slide.imageUrl && (
              <div className="mb-4">
                <img 
                  src={slide.imageUrl} 
                  alt={slide.title}
                  className="max-w-full h-auto rounded-lg"
                />
              </div>
            )}
            {slide.content && (
              <p className="text-gray-600 text-center">{slide.content}</p>
            )}
          </div>
        );

      default:
        return (
          <div className="text-center text-gray-500 py-8">
            Preview for "{slide.type}" not available
          </div>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Presentation className="h-5 w-5" />
            Create Presentation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(handleSave)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Presentation Title</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder="Enter presentation title"
                  className={errors.title ? 'border-red-500' : ''}
                />
                {errors.title && (
                  <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  {...register('duration', { valueAsNumber: true })}
                  placeholder="e.g., 30"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Brief description of your presentation"
                rows={3}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Switch
                  id="isPublic"
                  checked={isPublic}
                  onCheckedChange={(checked) => setValue('isPublic', checked)}
                />
                <Label htmlFor="isPublic">Make presentation public</Label>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onPreview(slides)}
                  className="flex items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  Preview
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving || isLoading}
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Saving...' : 'Save Presentation'}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Slide Navigation */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Slides</h3>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={() => addSlide('title')}
                title="Add Title Slide"
              >
                <Type className="h-3 w-3" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addSlide('content')}
                title="Add Content Slide"
              >
                <Plus className="h-3 w-3" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addSlide('image')}
                title="Add Image Slide"
              >
                <Image className="h-3 w-3" />
              </Button>
            </div>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {slides.map((slide, index) => (
              <Card
                key={slide.id}
                className={`cursor-pointer transition-colors ${
                  activeSlide === index ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                }`}
                onClick={() => setActiveSlide(index)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {index + 1}
                      </Badge>
                      <span className="text-sm font-medium truncate">
                        {slide.title || `Slide ${index + 1}`}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSlide(index);
                      }}
                      disabled={slides.length <= 1}
                      className="h-6 w-6 p-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Slide Editor */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Edit Slide {activeSlide + 1}</span>
                <Badge variant="outline">
                  {slides[activeSlide]?.type}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {slides[activeSlide] && renderSlideEditor(slides[activeSlide], activeSlide)}
            </CardContent>
          </Card>
        </div>

        {/* Slide Preview */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Preview</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="bg-white border rounded-lg p-4 min-h-48 text-xs">
                {slides[activeSlide] && renderSlidePreview(slides[activeSlide])}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}