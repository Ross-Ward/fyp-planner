"use client"

import * as React from "react"
import { Camera, X, RotateCcw, Download, Zap, ZapOff } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface CameraIntegrationProps {
  onCapture: (file: File) => void
  onClose: () => void
  className?: string
}

export function CameraIntegration({ onCapture, onClose, className }: CameraIntegrationProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  
  const [isActive, setIsActive] = React.useState(false)
  const [hasFlash, setHasFlash] = React.useState(false)
  const [flashEnabled, setFlashEnabled] = React.useState(false)
  const [facingMode, setFacingMode] = React.useState<'user' | 'environment'>('environment')
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    startCamera()
    return () => {
      stopCamera()
    }
  }, [facingMode])

  const startCamera = async () => {
    try {
      setError(null)
      
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920, max: 1920 },
          height: { ideal: 1080, max: 1080 }
        }
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        setIsActive(true)
      }

      // Check if device has flash/torch
      const track = stream.getVideoTracks()[0]
      const capabilities = track.getCapabilities()
      setHasFlash('torch' in capabilities)
      
    } catch (err: any) {
      console.error('Camera access error:', err)
      setError(err.message || 'Failed to access camera')
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
      })
      streamRef.current = null
    }
    setIsActive(false)
  }

  const toggleFlash = async () => {
    if (!streamRef.current || !hasFlash) return

    try {
      const track = streamRef.current.getVideoTracks()[0]
      await track.applyConstraints({
        advanced: [{ torch: !flashEnabled } as any]
      })
      setFlashEnabled(!flashEnabled)
    } catch (err) {
      console.error('Flash toggle error:', err)
    }
  }

  const switchCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user')
  }

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')

    if (!context) return

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Convert to blob and create file
    canvas.toBlob((blob) => {
      if (blob) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
        const file = new File([blob], `document-scan-${timestamp}.jpg`, {
          type: 'image/jpeg'
        })
        onCapture(file)
        onClose()
      }
    }, 'image/jpeg', 0.9)
  }

  if (error) {
    return (
      <div className={cn("fixed inset-0 z-50 bg-black flex items-center justify-center", className)}>
        <Card className="m-4 max-w-sm">
          <CardContent className="p-6 text-center">
            <Camera className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Camera Access Error</h3>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <div className="space-y-2">
              <Button onClick={startCamera} className="w-full">
                Try Again
              </Button>
              <Button variant="outline" onClick={onClose} className="w-full">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={cn("fixed inset-0 z-50 bg-black", className)}>
      {/* Video Preview */}
      <div className="relative w-full h-full">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
        />
        
        {/* Overlay UI */}
        <div className="absolute inset-0 flex flex-col">
          {/* Top Controls */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/50 to-transparent">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-white hover:bg-white/20"
            >
              <X className="h-6 w-6" />
            </Button>
            
            <div className="flex items-center space-x-2">
              {hasFlash && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleFlash}
                  className={cn(
                    "text-white hover:bg-white/20",
                    flashEnabled && "bg-white/20"
                  )}
                >
                  {flashEnabled ? (
                    <Zap className="h-5 w-5" />
                  ) : (
                    <ZapOff className="h-5 w-5" />
                  )}
                </Button>
              )}
              
              <Button
                variant="ghost"
                size="icon"
                onClick={switchCamera}
                className="text-white hover:bg-white/20"
              >
                <RotateCcw className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Center - Document Frame Guide */}
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="relative w-full max-w-sm aspect-[3/4] border-2 border-white/50 rounded-lg">
              <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white rounded-br-lg" />
              
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-white/70 text-sm text-center px-4">
                  Position document within the frame
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="flex items-center justify-center p-8 bg-gradient-to-t from-black/50 to-transparent">
            <Button
              onClick={capturePhoto}
              size="icon"
              className="h-16 w-16 rounded-full bg-white hover:bg-white/90 text-black"
              disabled={!isActive}
            >
              <Camera className="h-8 w-8" />
            </Button>
          </div>
        </div>
      </div>

      {/* Hidden canvas for image capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}

// Document Scanner Hook
export function useDocumentScanner() {
  const [isOpen, setIsOpen] = React.useState(false)
  const [capturedFiles, setCapturedFiles] = React.useState<File[]>([])

  const openScanner = () => {
    setIsOpen(true)
  }

  const closeScanner = () => {
    setIsOpen(false)
  }

  const handleCapture = (file: File) => {
    setCapturedFiles(prev => [...prev, file])
  }

  const clearCaptured = () => {
    setCapturedFiles([])
  }

  return {
    isOpen,
    capturedFiles,
    openScanner,
    closeScanner,
    handleCapture,
    clearCaptured
  }
}

// QR Code Scanner Component
interface QRScannerProps {
  onScan: (data: string) => void
  onClose: () => void
  className?: string
}

export function QRScanner({ onScan, onClose, className }: QRScannerProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const [isScanning, setIsScanning] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    startScanner()
    return () => {
      stopScanner()
    }
  }, [])

  const startScanner = async () => {
    try {
      setError(null)
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      })
      
      streamRef.current = stream
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        setIsScanning(true)
      }
    } catch (err: any) {
      console.error('QR Scanner error:', err)
      setError(err.message || 'Failed to access camera')
    }
  }

  const stopScanner = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
      })
      streamRef.current = null
    }
    setIsScanning(false)
  }

  if (error) {
    return (
      <div className={cn("fixed inset-0 z-50 bg-black flex items-center justify-center", className)}>
        <Card className="m-4 max-w-sm">
          <CardContent className="p-6 text-center">
            <Camera className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Scanner Error</h3>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <Button onClick={onClose} className="w-full">
              Close
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={cn("fixed inset-0 z-50 bg-black", className)}>
      <div className="relative w-full h-full">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
        />
        
        {/* Overlay */}
        <div className="absolute inset-0 flex flex-col">
          {/* Top Controls */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/50 to-transparent">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-white hover:bg-white/20"
            >
              <X className="h-6 w-6" />
            </Button>
            <h2 className="text-white font-semibold">Scan QR Code</h2>
            <div className="w-10" />
          </div>

          {/* Center - Scanning Frame */}
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="relative w-64 h-64 border-2 border-white rounded-lg">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg" />
              
              {/* Scanning animation */}
              <div className="absolute inset-0 overflow-hidden rounded-lg">
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-white animate-pulse" 
                     style={{ 
                       animation: 'scan 2s linear infinite',
                       background: 'linear-gradient(90deg, transparent, white, transparent)'
                     }} />
              </div>
            </div>
          </div>

          {/* Bottom Instructions */}
          <div className="p-8 bg-gradient-to-t from-black/50 to-transparent">
            <p className="text-white text-center">
              Position the QR code within the frame to scan
            </p>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes scan {
          0% { transform: translateY(0); }
          100% { transform: translateY(256px); }
        }
      `}</style>
    </div>
  )
}