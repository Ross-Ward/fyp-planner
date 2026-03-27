'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Users, 
  MessageCircle, 
  FileText, 
  Search,
  Plus,
  Lock,
  Globe,
  UserPlus,
  UserMinus
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface StudyGroup {
  id: string;
  name: string;
  description?: string;
  courseId?: string;
  maxMembers: number;
  isPublic: boolean;
  createdAt: string;
  isMember?: boolean;
  userRole?: string;
  _count: {
    members: number;
    discussions: number;
    resources: number;
  };
}

interface StudyGroupListProps {
  groups: StudyGroup[];
  onJoinGroup: (groupId: string) => Promise<void>;
  onLeaveGroup: (groupId: string) => Promise<void>;
  onCreateGroup: () => void;
  onViewGroup: (groupId: string) => void;
  isLoading?: boolean;
}

export function StudyGroupList({
  groups,
  onJoinGroup,
  onLeaveGroup,
  onCreateGroup,
  onViewGroup,
  isLoading
}: StudyGroupListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'joined' | 'public'>('all');

  const filteredGroups = groups.filter(group => {
    const matchesSearch = group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         group.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         group.courseId?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filter === 'all' || 
                         (filter === 'joined' && group.isMember) ||
                         (filter === 'public' && group.isPublic);
    
    return matchesSearch && matchesFilter;
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3 mb-4"></div>
              <div className="flex gap-2">
                <div className="h-6 bg-gray-200 rounded w-16"></div>
                <div className="h-6 bg-gray-200 rounded w-20"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Study Groups</h2>
          <p className="text-gray-600">Join or create study groups to collaborate with peers</p>
        </div>
        <Button onClick={onCreateGroup} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Group
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search groups..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('all')}
          >
            All Groups
          </Button>
          <Button
            variant={filter === 'joined' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('joined')}
          >
            My Groups
          </Button>
          <Button
            variant={filter === 'public' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('public')}
          >
            Public
          </Button>
        </div>
      </div>

      {/* Groups List */}
      {filteredGroups.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm ? 'No groups found' : 'No study groups yet'}
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm 
                ? 'Try adjusting your search terms or filters'
                : 'Create your first study group to start collaborating with peers'
              }
            </p>
            {!searchTerm && (
              <Button onClick={onCreateGroup}>
                <Plus className="h-4 w-4 mr-2" />
                Create Study Group
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group) => (
            <Card key={group.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      {group.isPublic ? (
                        <Globe className="h-4 w-4 text-green-600" />
                      ) : (
                        <Lock className="h-4 w-4 text-gray-600" />
                      )}
                      {group.name}
                    </CardTitle>
                    {group.courseId && (
                      <Badge variant="outline" className="text-xs">
                        {group.courseId}
                      </Badge>
                    )}
                  </div>
                  {group.isMember && (
                    <Badge variant="default" className="text-xs">
                      {group.userRole === 'admin' ? 'Admin' : 'Member'}
                    </Badge>
                  )}
                </div>
                {group.description && (
                  <p className="text-sm text-gray-600 line-clamp-2 mt-2">
                    {group.description}
                  </p>
                )}
              </CardHeader>
              
              <CardContent className="pt-0">
                <div className="space-y-4">
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4 text-gray-500" />
                      <span>{group._count.members}/{group.maxMembers}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MessageCircle className="h-4 w-4 text-gray-500" />
                      <span>{group._count.discussions}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <span>{group._count.resources}</span>
                    </div>
                  </div>

                  {/* Created date */}
                  <p className="text-xs text-gray-500">
                    Created {formatDistanceToNow(new Date(group.createdAt), { addSuffix: true })}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onViewGroup(group.id)}
                      className="flex-1"
                    >
                      View
                    </Button>
                    {group.isMember ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onLeaveGroup(group.id)}
                        className="flex items-center gap-1"
                      >
                        <UserMinus className="h-3 w-3" />
                        Leave
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => onJoinGroup(group.id)}
                        disabled={group._count.members >= group.maxMembers}
                        className="flex items-center gap-1"
                      >
                        <UserPlus className="h-3 w-3" />
                        {group._count.members >= group.maxMembers ? 'Full' : 'Join'}
                      </Button>
                    )}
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