"use client"

import * as React from "react"
import { Upload, Camera, FileText, Image, X, Check, AlertCircle } from "lucide-react"
import { useDropzone } from "react-dropzone"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

interface FileUploadProgress {
  file: File
  progress: number
  status: 'uploading' | 'completed' | 'error'
  error?: string
}

interface MobileFileUploadProps {
  onFilesSelected?: (files: File[]) => void
  onUploadComplete?: (files: FileUploadProgress[]) => void
  maxFiles?: number
  maxSize?: number // in bytes
  acceptedTypes?: string[]
  className?: string
}

export function MobileFileUpload({
  onFilesSelected,
  onUploadComplete,
  maxFiles = 10,
  maxSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = ['image/*', 'application/pdf', '.doc', '.docx', '.txt'],
  className
}: MobileFileUploadProps) {
  const [uploadProgress, setUploadProgress] = React.useState<FileUploadProgress[]>([])
  const [isUploading, setIsUploading] = React.useState(false)
  const [showCamera, setShowCamera] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const cameraInputRef = React.useRef<HTMLInputElement>(null)

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleFileDrop,
    maxFiles,
    maxSize,
    accept: acceptedTypes.reduce((acc, type) => {
      acc[type] = []
      return acc
    }, {} as Record<string, string[]>),
    disabled: isUploading
  })

  function handleFileDrop(acceptedFiles: File[]) {
    if (acceptedFiles.length === 0) return

    onFilesSelected?.(acceptedFiles)
    startUpload(acceptedFiles)
  }

  function startUpload(files: File[]) {
    setIsUploading(true)
    const initialProgress = files.map(file => ({
      file,
      progress: 0,
      status: 'uploading' as const
    }))
    setUploadProgress(initialProgress)

    // Simulate upload progress
    files.forEach((file, index) => {
      simulateUpload(file, index)
    })
  }

  function simulateUpload(file: File, index: number) {
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        const updated = [...prev]
        if (updated[index]) {
          updated[index].progress += Math.random() * 20
          if (updated[index].progress >= 100) {
            updated[index].progress = 100
            updated[index].status = 'completed'
            clearInterval(interval)
          }
        }
        return updated
      })
    }, 200)

    // Complete upload after 3-5 seconds
    setTimeout(() => {
      clearInterval(interval)
      setUploadProgress(prev => {
        const updated = [...prev]
        if (updated[index]) {
          updated[index].progress = 100
          updated[index].status = 'completed'
        }
        return updated
      })
    }, 3000 + Math.random() * 2000)
  }

  React.useEffect(() => {
    const allCompleted = uploadProgress.length > 0 && 
      uploadProgress.every(p => p.status === 'completed' || p.status === 'error')
    
    if (allCompleted && isUploading) {
      setIsUploading(false)
      onUploadComplete?.(uploadProgress)
    }
  }, [uploadProgress, isUploading, onUploadComplete])

  const handleCameraCapture = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    if (files.length > 0) {
      handleFileDrop(files)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    if (files.length > 0) {
      handleFileDrop(files)
    }
  }

  const removeFile = (index: number) => {
    setUploadProgress(prev => prev.filter((_, i) => i !== index))
  }

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return Image
    if (file.type.includes('pdf')) return FileText
    return FileText
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
          "touch-manipulation", // Optimize for touch
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50",
          isUploading && "pointer-events-none opacity-50"
        )}
      >
        <input {...getInputProps()} />
        <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-sm font-medium mb-2">
          {isDragActive ? "Drop files here" : "Tap to upload files"}
        </p>
        <p className="text-xs text-muted-foreground mb-4">
          Or drag and drop files here
        </p>
        
        {/* Mobile-specific upload options */}
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              fileInputRef.current?.click()
            }}
            disabled={isUploading}
          >
            <FileText className="h-4 w-4 mr-2" />
            Choose Files
          </Button>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              cameraInputRef.current?.click()
            }}
            disabled={isUploading}
          >
            <Camera className="h-4 w-4 mr-2" />
            Take Photo
          </Button>
        </div>

        {/* Hidden inputs for mobile */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleCameraCapture}
          className="hidden"
        />
      </div>

      {/* Upload Progress */}
      {uploadProgress.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Uploading Files</h4>
          {uploadProgress.map((item, index) => {
            const FileIcon = getFileIcon(item.file)
            return (
              <div
                key={index}
                className="flex items-center space-x-3 p-3 bg-muted/50 rounded-lg"
              >
                <FileIcon className="h-8 w-8 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium truncate">
                      {item.file.name}
                    </p>
                    <div className="flex items-center space-x-2">
                      {item.status === 'completed' && (
                        <Check className="h-4 w-4 text-green-500" />
                      )}
                      {item.status === 'error' && (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                      {item.status === 'uploading' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => removeFile(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                    <span>{formatFileSize(item.file.size)}</span>
                    <span>{Math.round(item.progress)}%</span>
                  </div>
                  <Progress value={item.progress} className="h-1" />
                  {item.error && (
                    <p className="text-xs text-red-500 mt-1">{item.error}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Upload Guidelines */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="text-xs">
          Maximum file size: {formatFileSize(maxSize)}. 
          Accepted formats: {acceptedTypes.join(', ')}.
          Maximum {maxFiles} files at once.
        </AlertDescription>
      </Alert>
    </div>
  )
}