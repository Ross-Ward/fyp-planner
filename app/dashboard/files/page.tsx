'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { FileManager } from '@/components/student/file-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Files, HardDrive } from 'lucide-react';
import Link from 'next/link';

export default function FilesPage() {
  const { data: session } = useSession();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Mock project data - in real app, this would come from API
  const projects = [
    { id: '1', title: 'AI-Powered Recommendation System' },
    { id: '2', title: 'Mobile App Development' },
    { id: '3', title: 'Data Analysis Platform' },
  ];

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Authentication Required</h1>
          <p className="text-gray-600">Please sign in to access your files.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Files className="h-8 w-8" />
              File Manager
            </h1>
            <p className="text-gray-600">Upload, organize, and manage your project files</p>
          </div>
        </div>
      </div>

      {/* Project Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Select Project
          </CardTitle>
          <CardDescription>
            Choose a project to manage its files and folders
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-w-md">
            <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a project to manage files" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* File Manager Component */}
      {selectedProjectId ? (
        <FileManager projectId={selectedProjectId} />
      ) : (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <Files className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Project Selected</h3>
              <p className="text-gray-600">
                Please select a project above to manage its files and folders.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}