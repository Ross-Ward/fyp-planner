'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  Filter,
  Heart,
  MessageCircle,
  Eye,
  ExternalLink,
  Github,
  Star,
  TrendingUp,
  Calendar
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ProjectShowcase {
  id: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  tags?: string[];
  mediaUrls?: string[];
  demoUrl?: string;
  repoUrl?: string;
  isPublic: boolean;
  isFeatured: boolean;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  _count: {
    comments: number;
    votes: number;
  };
}

interface ProjectShowcaseGalleryProps {
  showcases: ProjectShowcase[];
  categories: string[];
  onViewShowcase: (showcaseId: string) => void;
  onVoteShowcase: (showcaseId: string, value: number) => Promise<void>;
  onFilterChange: (filters: {
    category?: string;
    search?: string;
    featured?: boolean;
  }) => void;
  currentUserId: string;
  isLoading?: boolean;
}

export function ProjectShowcaseGallery({
  showcases,
  categories,
  onViewShowcase,
  onVoteShowcase,
  onFilterChange,
  currentUserId,
  isLoading
}: ProjectShowcaseGalleryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'trending'>('recent');
  const [showFeatured, setShowFeatured] = useState(false);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    onFilterChange({
      search: value || undefined,
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      featured: showFeatured || undefined,
    });
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    onFilterChange({
      search: searchTerm || undefined,
      category: category !== 'all' ? category : undefined,
      featured: showFeatured || undefined,
    });
  };

  const handleFeaturedToggle = () => {
    const newShowFeatured = !showFeatured;
    setShowFeatured(newShowFeatured);
    onFilterChange({
      search: searchTerm || undefined,
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      featured: newShowFeatured || undefined,
    });
  };

  const sortedShowcases = [...showcases].sort((a, b) => {
    switch (sortBy) {
      case 'popular':
        return (b.likeCount + b._count.comments) - (a.likeCount + a._count.comments);
      case 'trending':
        return b.viewCount - a.viewCount;
      case 'recent':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-gray-200 rounded-t-lg"></div>
              <CardContent className="p-4">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-full mb-4"></div>
                <div className="flex gap-2">
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                  <div className="h-6 bg-gray-200 rounded w-20"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Project Showcase</h2>
          <p className="text-gray-600">Discover amazing projects from the community</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={showFeatured ? 'default' : 'outline'}
            size="sm"
            onClick={handleFeaturedToggle}
            className="flex items-center gap-2"
          >
            <Star className="h-4 w-4" />
            Featured
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Select value={selectedCategory} onValueChange={handleCategoryChange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recent</SelectItem>
              <SelectItem value="popular">Popular</SelectItem>
              <SelectItem value="trending">Trending</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Showcases Grid */}
      {sortedShowcases.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="text-gray-400 mb-4">
              <TrendingUp className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm ? 'No projects found' : 'No showcases yet'}
            </h3>
            <p className="text-gray-600">
              {searchTerm 
                ? 'Try adjusting your search terms or filters'
                : 'Be the first to showcase your project'
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedShowcases.map((showcase) => (
            <Card key={showcase.id} className="group hover:shadow-lg transition-all duration-200">
              {/* Project Image/Media */}
              <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600 rounded-t-lg overflow-hidden">
                {showcase.mediaUrls && showcase.mediaUrls.length > 0 ? (
                  <img
                    src={showcase.mediaUrls[0]}
                    alt={showcase.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white">
                    <TrendingUp className="h-12 w-12" />
                  </div>
                )}
                
                {/* Featured Badge */}
                {showcase.isFeatured && (
                  <Badge className="absolute top-2 left-2 bg-yellow-500 text-yellow-900">
                    <Star className="h-3 w-3 mr-1" />
                    Featured
                  </Badge>
                )}

                {/* Category Badge */}
                <Badge 
                  variant="secondary" 
                  className="absolute top-2 right-2 bg-black/50 text-white"
                >
                  {showcase.category}
                </Badge>
              </div>

              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Title and Description */}
                  <div>
                    <h3 
                      className="font-semibold text-lg cursor-pointer hover:text-blue-600 line-clamp-1"
                      onClick={() => onViewShowcase(showcase.id)}
                    >
                      {showcase.title}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                      {showcase.description}
                    </p>
                  </div>

                  {/* Tags */}
                  {showcase.tags && showcase.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {showcase.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {showcase.tags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{showcase.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Stats */}
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        <span>{showcase.viewCount}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Heart className="h-4 w-4" />
                        <span>{showcase.likeCount}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageCircle className="h-4 w-4" />
                        <span>{showcase._count.comments}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDistanceToNow(new Date(showcase.createdAt), { addSuffix: true })}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex gap-2">
                      {showcase.demoUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(showcase.demoUrl, '_blank')}
                          className="flex items-center gap-1"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Demo
                        </Button>
                      )}
                      {showcase.repoUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(showcase.repoUrl, '_blank')}
                          className="flex items-center gap-1"
                        >
                          <Github className="h-3 w-3" />
                          Code
                        </Button>
                      )}
                    </div>

                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onVoteShowcase(showcase.id, 1)}
                        className="flex items-center gap-1 h-8 px-2"
                      >
                        <Heart className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => onViewShowcase(showcase.id)}
                        className="h-8 px-3"
                      >
                        View
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}