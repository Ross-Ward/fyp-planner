'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  MessageCircle, 
  Plus, 
  Search,
  Pin,
  Lock,
  ThumbsUp,
  ThumbsDown,
  Reply,
  Send
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ForumTopic {
  id: string;
  title: string;
  description?: string;
  authorId: string;
  isPinned: boolean;
  isLocked: boolean;
  tags?: string[];
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  _count: {
    posts: number;
  };
}

interface ForumPost {
  id: string;
  authorId: string;
  content: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
  replies: ForumPost[];
  votes: Array<{ userId: string; value: number }>;
  _count: {
    replies: number;
    votes: number;
  };
}

interface ForumInterfaceProps {
  topics: ForumTopic[];
  selectedTopic?: ForumTopic;
  posts: ForumPost[];
  onCreateTopic: (data: { title: string; description?: string; tags?: string[] }) => Promise<void>;
  onSelectTopic: (topicId: string) => void;
  onCreatePost: (data: { content: string; parentId?: string }) => Promise<void>;
  onVotePost: (postId: string, value: number) => Promise<void>;
  currentUserId: string;
  isLoading?: boolean;
}

export function ForumInterface({
  topics,
  selectedTopic,
  posts,
  onCreateTopic,
  onSelectTopic,
  onCreatePost,
  onVotePost,
  currentUserId,
  isLoading
}: ForumInterfaceProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [replyToPost, setReplyToPost] = useState<string | null>(null);
  const [newTopicData, setNewTopicData] = useState({
    title: '',
    description: '',
    tags: [] as string[],
  });
  const [newPostContent, setNewPostContent] = useState('');

  const filteredTopics = topics.filter(topic =>
    topic.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    topic.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateTopic = async () => {
    if (!newTopicData.title.trim()) return;
    
    await onCreateTopic(newTopicData);
    setNewTopicData({ title: '', description: '', tags: [] });
    setShowCreateTopic(false);
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) return;
    
    await onCreatePost({
      content: newPostContent,
      parentId: replyToPost || undefined,
    });
    setNewPostContent('');
    setShowCreatePost(false);
    setReplyToPost(null);
  };

  const getUserVote = (post: ForumPost) => {
    const userVote = post.votes.find(vote => vote.userId === currentUserId);
    return userVote?.value || 0;
  };

  const getVoteScore = (post: ForumPost) => {
    return post.votes.reduce((sum, vote) => sum + vote.value, 0);
  };

  const renderPost = (post: ForumPost, isReply = false) => (
    <div key={post.id} className={`border rounded-lg p-4 ${isReply ? 'ml-8 mt-2' : ''}`}>
      <div className="flex items-start gap-3">
        <Avatar className="h-8 w-8">
          <AvatarFallback>U</AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>User {post.authorId.slice(0, 8)}</span>
            <span>•</span>
            <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
          </div>
          <p className="text-sm whitespace-pre-wrap">{post.content}</p>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant={getUserVote(post) === 1 ? 'default' : 'ghost'}
                onClick={() => onVotePost(post.id, getUserVote(post) === 1 ? 0 : 1)}
                className="h-6 px-2"
              >
                <ThumbsUp className="h-3 w-3" />
              </Button>
              <span className="text-sm font-medium">{getVoteScore(post)}</span>
              <Button
                size="sm"
                variant={getUserVote(post) === -1 ? 'default' : 'ghost'}
                onClick={() => onVotePost(post.id, getUserVote(post) === -1 ? 0 : -1)}
                className="h-6 px-2"
              >
                <ThumbsDown className="h-3 w-3" />
              </Button>
            </div>
            
            {!isReply && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setReplyToPost(post.id)}
                className="h-6 px-2 flex items-center gap-1"
              >
                <Reply className="h-3 w-3" />
                Reply
              </Button>
            )}
          </div>

          {replyToPost === post.id && (
            <div className="mt-3 space-y-2">
              <Textarea
                placeholder="Write your reply..."
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                rows={3}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleCreatePost}>
                  <Send className="h-3 w-3 mr-1" />
                  Reply
                </Button>
                <Button size="sm" variant="outline" onClick={() => setReplyToPost(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {post.replies.length > 0 && (
        <div className="mt-4 space-y-2">
          {post.replies.map(reply => renderPost(reply, true))}
        </div>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
      {/* Topics Sidebar */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Discussion Topics</h3>
          <Button size="sm" onClick={() => setShowCreateTopic(true)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {showCreateTopic && (
          <Card>
            <CardContent className="p-4 space-y-3">
              <Input
                placeholder="Topic title"
                value={newTopicData.title}
                onChange={(e) => setNewTopicData(prev => ({ ...prev, title: e.target.value }))}
              />
              <Textarea
                placeholder="Description (optional)"
                value={newTopicData.description}
                onChange={(e) => setNewTopicData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleCreateTopic}>
                  Create
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowCreateTopic(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredTopics.map((topic) => (
            <Card
              key={topic.id}
              className={`cursor-pointer transition-colors ${
                selectedTopic?.id === topic.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
              }`}
              onClick={() => onSelectTopic(topic.id)}
            >
              <CardContent className="p-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <h4 className="font-medium text-sm line-clamp-2">{topic.title}</h4>
                    <div className="flex gap-1">
                      {topic.isPinned && <Pin className="h-3 w-3 text-blue-600" />}
                      {topic.isLocked && <Lock className="h-3 w-3 text-gray-600" />}
                    </div>
                  </div>
                  
                  {topic.tags && topic.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {topic.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <MessageCircle className="h-3 w-3" />
                      <span>{topic._count.posts}</span>
                    </div>
                    <span>{formatDistanceToNow(new Date(topic.updatedAt), { addSuffix: true })}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Discussion Area */}
      <div className="lg:col-span-2 space-y-4">
        {selectedTopic ? (
          <>
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {selectedTopic.isPinned && <Pin className="h-4 w-4 text-blue-600" />}
                      {selectedTopic.isLocked && <Lock className="h-4 w-4 text-gray-600" />}
                      {selectedTopic.title}
                    </CardTitle>
                    {selectedTopic.description && (
                      <p className="text-sm text-gray-600 mt-1">{selectedTopic.description}</p>
                    )}
                  </div>
                  {!selectedTopic.isLocked && (
                    <Button size="sm" onClick={() => setShowCreatePost(true)}>
                      <Plus className="h-4 w-4 mr-1" />
                      New Post
                    </Button>
                  )}
                </div>
                
                {selectedTopic.tags && selectedTopic.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {selectedTopic.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardHeader>
            </Card>

            {showCreatePost && !selectedTopic.isLocked && (
              <Card>
                <CardContent className="p-4 space-y-3">
                  <Textarea
                    placeholder="Share your thoughts..."
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    rows={4}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleCreatePost}>
                      <Send className="h-3 w-3 mr-1" />
                      Post
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setShowCreatePost(false)}>
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {posts.filter(post => !post.parentId).map(post => renderPost(post))}
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Select a topic to view discussion
              </h3>
              <p className="text-gray-600">
                Choose a topic from the sidebar to join the conversation
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}