'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Pause,
  Square,
  Maximize,
  Users,
  MessageCircle,
  Heart,
  Share2
} from 'lucide-react';

interface Slide {
  id: string;
  type: 'title' | 'content' | 'image' | 'video' | 'chart';
  title?: string;
  content?: string;
  imageUrl?: string;
  videoUrl?: string;
  chartData?: any;
}

interface PresentationViewerProps {
  slides: Slide[];
  title: string;
  description?: string;
  isLive?: boolean;
  attendeeCount?: number;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onJoinSession?: () => void;
  onLeaveSession?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export function PresentationViewer({
  slides,
  title,
  description,
  isLive = false,
  attendeeCount = 0,
  onLike,
  onComment,
  onShare,
  onJoinSession,
  onLeaveSession,
  isFullscreen = false,
  onToggleFullscreen
}: PresentationViewerProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isPlaying && isLive) {
      interval = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % slides.length);
      }, 5000); // Auto-advance every 5 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, isLive, slides.length]);

  const nextSlide = () => {
    setCurrentSlide(prev => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide(prev => (prev - 1 + slides.length) % slides.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const handleJoinSession = () => {
    setHasJoined(true);
    onJoinSession?.();
  };

  const handleLeaveSession = () => {
    setHasJoined(false);
    onLeaveSession?.();
  };

  const renderSlide = (slide: Slide) => {
    const baseClasses = isFullscreen 
      ? "w-full h-screen flex items-center justify-center bg-white p-8"
      : "w-full h-96 flex items-center justify-center bg-white p-6";

    switch (slide.type) {
      case 'title':
        return (
          <div className={`${baseClasses} text-center`}>
            <div>
              <h1 className={`font-bold mb-4 ${isFullscreen ? 'text-6xl' : 'text-4xl'}`}>
                {slide.title}
              </h1>
              <p className={`text-gray-600 ${isFullscreen ? 'text-2xl' : 'text-xl'}`}>
                {slide.content}
              </p>
            </div>
          </div>
        );

      case 'content':
        return (
          <div className={`${baseClasses} text-left`}>
            <div className="max-w-4xl">
              <h2 className={`font-bold mb-6 ${isFullscreen ? 'text-4xl' : 'text-3xl'}`}>
                {slide.title}
              </h2>
              <div className={`text-gray-700 whitespace-pre-wrap leading-relaxed ${
                isFullscreen ? 'text-xl' : 'text-lg'
              }`}>
                {slide.content}
              </div>
            </div>
          </div>
        );

      case 'image':
        return (
          <div className={`${baseClasses} flex-col`}>
            <h2 className={`font-bold mb-6 text-center ${isFullscreen ? 'text-4xl' : 'text-3xl'}`}>
              {slide.title}
            </h2>
            {slide.imageUrl && (
              <div className="flex-1 flex items-center justify-center">
                <img 
                  src={slide.imageUrl} 
                  alt={slide.title}
                  className="max-w-full max-h-full object-contain rounded-lg"
                />
              </div>
            )}
            {slide.content && (
              <p className={`text-gray-600 text-center mt-4 ${
                isFullscreen ? 'text-xl' : 'text-lg'
              }`}>
                {slide.content}
              </p>
            )}
          </div>
        );

      default:
        return (
          <div className={`${baseClasses} text-center text-gray-500`}>
            <div>
              <h2 className="text-2xl font-bold mb-4">Slide Type: {slide.type}</h2>
              <p>Preview not available for this slide type</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={`${isFullscreen ? 'fixed inset-0 z-50 bg-black' : 'space-y-4'}`}>
      {/* Header (hidden in fullscreen) */}
      {!isFullscreen && (
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{title}</h2>
            {description && (
              <p className="text-gray-600">{description}</p>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isLive && (
              <div className="flex items-center gap-2">
                <Badge variant="destructive" className="animate-pulse">
                  LIVE
                </Badge>
                <div className="flex items-center gap-1 text-sm text-gray-600">
                  <Users className="h-4 w-4" />
                  <span>{attendeeCount} watching</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Presentation Area */}
      <Card className={isFullscreen ? 'h-full border-none' : ''}>
        <CardContent className="p-0 relative">
          {/* Slide Content */}
          <div className="relative">
            {slides[currentSlide] && renderSlide(slides[currentSlide])}
            
            {/* Navigation Arrows */}
            <Button
              variant="ghost"
              size="sm"
              onClick={prevSlide}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white"
              disabled={slides.length <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={nextSlide}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white"
              disabled={slides.length <= 1}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>

            {/* Slide Counter */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
              {currentSlide + 1} / {slides.length}
            </div>
          </div>

          {/* Progress Bar */}
          <Progress 
            value={((currentSlide + 1) / slides.length) * 100} 
            className="h-1 rounded-none"
          />
        </CardContent>
      </Card>

      {/* Controls */}
      <div className={`flex items-center justify-between ${isFullscreen ? 'absolute bottom-4 left-4 right-4 bg-black/50 p-4 rounded-lg' : ''}`}>
        <div className="flex items-center gap-2">
          {/* Slide Thumbnails */}
          <div className="flex gap-1 max-w-md overflow-x-auto">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                onClick={() => goToSlide(index)}
                className={`flex-shrink-0 w-12 h-8 border-2 rounded text-xs flex items-center justify-center ${
                  currentSlide === index 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Session Controls */}
          {isLive && (
            <>
              {!hasJoined ? (
                <Button size="sm" onClick={handleJoinSession}>
                  Join Session
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={handleLeaveSession}>
                  Leave Session
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
            </>
          )}

          {/* Action Buttons */}
          <div className="flex gap-1">
            {onLike && (
              <Button size="sm" variant="ghost" onClick={onLike}>
                <Heart className="h-4 w-4" />
              </Button>
            )}
            {onComment && (
              <Button size="sm" variant="ghost" onClick={onComment}>
                <MessageCircle className="h-4 w-4" />
              </Button>
            )}
            {onShare && (
              <Button size="sm" variant="ghost" onClick={onShare}>
                <Share2 className="h-4 w-4" />
              </Button>
            )}
            {onToggleFullscreen && (
              <Button size="sm" variant="ghost" onClick={onToggleFullscreen}>
                <Maximize className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}