"use client"

import * as React from "react"
import { Mic, MicOff, Play, Pause, Square, Trash2, Download, Send } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"

interface VoiceRecordingProps {
  onRecordingComplete?: (audioBlob: Blob, duration: number) => void
  onSend?: (audioBlob: Blob, duration: number) => void
  maxDuration?: number // in seconds
  className?: string
}

export function VoiceRecording({ 
  onRecordingComplete, 
  onSend,
  maxDuration = 300, // 5 minutes default
  className 
}: VoiceRecordingProps) {
  const [isRecording, setIsRecording] = React.useState(false)
  const [isPaused, setIsPaused] = React.useState(false)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [duration, setDuration] = React.useState(0)
  const [audioBlob, setAudioBlob] = React.useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [volume, setVolume] = React.useState(0)

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const chunksRef = React.useRef<Blob[]>([])
  const timerRef = React.useRef<NodeJS.Timeout | null>(null)
  const animationRef = React.useRef<number | null>(null)
  const analyserRef = React.useRef<AnalyserNode | null>(null)
  const dataArrayRef = React.useRef<Uint8Array | null>(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  const startRecording = async () => {
    try {
      setError(null)
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      })

      // Set up audio analysis for volume visualization
      const audioContext = new AudioContext()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      
      analyserRef.current = analyser
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount)

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      })
      
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setAudioBlob(blob)
        
        const url = URL.createObjectURL(blob)
        setAudioUrl(url)
        
        onRecordingComplete?.(blob, duration)
        
        // Clean up
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start(100) // Collect data every 100ms
      setIsRecording(true)
      setDuration(0)

      // Start timer
      timerRef.current = setInterval(() => {
        setDuration(prev => {
          const newDuration = prev + 1
          if (newDuration >= maxDuration) {
            stopRecording()
          }
          return newDuration
        })
      }, 1000)

      // Start volume visualization
      updateVolume()
      
    } catch (err: any) {
      console.error('Recording error:', err)
      setError(err.message || 'Failed to start recording')
    }
  }

  const updateVolume = () => {
    if (!analyserRef.current || !dataArrayRef.current) return

    analyserRef.current.getByteFrequencyData(dataArrayRef.current)
    
    // Calculate average volume
    const average = dataArrayRef.current.reduce((sum, value) => sum + value, 0) / dataArrayRef.current.length
    setVolume(average)

    if (isRecording && !isPaused) {
      animationRef.current = requestAnimationFrame(updateVolume)
    }
  }

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.pause()
      setIsPaused(true)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isPaused) {
      mediaRecorderRef.current.resume()
      setIsPaused(false)
      
      // Resume timer
      timerRef.current = setInterval(() => {
        setDuration(prev => {
          const newDuration = prev + 1
          if (newDuration >= maxDuration) {
            stopRecording()
          }
          return newDuration
        })
      }, 1000)

      updateVolume()
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setIsPaused(false)
      
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
        animationRef.current = null
      }
    }
  }

  const playRecording = () => {
    if (audioUrl && audioRef.current) {
      audioRef.current.play()
      setIsPlaying(true)
    }
  }

  const pausePlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      setIsPlaying(false)
    }
  }

  const deleteRecording = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl)
    }
    setAudioBlob(null)
    setAudioUrl(null)
    setDuration(0)
    setIsPlaying(false)
  }

  const downloadRecording = () => {
    if (audioBlob && audioUrl) {
      const a = document.createElement('a')
      a.href = audioUrl
      a.download = `voice-recording-${new Date().toISOString().slice(0, 19)}.webm`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }

  const sendRecording = () => {
    if (audioBlob && onSend) {
      onSend(audioBlob, duration)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const progressPercentage = (duration / maxDuration) * 100

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center justify-between">
          <span>Voice Recording</span>
          {isRecording && (
            <Badge variant="destructive" className="animate-pulse">
              <div className="w-2 h-2 bg-white rounded-full mr-1" />
              REC
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {error && (
          <div className="text-sm text-red-500 bg-red-50 p-2 rounded">
            {error}
          </div>
        )}

        {/* Recording Controls */}
        {!audioBlob && (
          <div className="space-y-4">
            {/* Volume Visualization */}
            {isRecording && (
              <div className="flex items-center justify-center space-x-2">
                <div className="flex items-end space-x-1 h-8">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "w-1 bg-primary rounded-full transition-all duration-100",
                        volume > (i * 25) ? 'opacity-100' : 'opacity-30'
                      )}
                      style={{
                        height: `${Math.max(4, (volume / 255) * 32)}px`
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Timer and Progress */}
            <div className="text-center space-y-2">
              <div className="text-2xl font-mono">
                {formatTime(duration)}
              </div>
              {isRecording && (
                <Progress value={progressPercentage} className="h-1" />
              )}
            </div>

            {/* Recording Buttons */}
            <div className="flex items-center justify-center space-x-4">
              {!isRecording ? (
                <Button
                  onClick={startRecording}
                  size="lg"
                  className="rounded-full h-16 w-16"
                >
                  <Mic className="h-6 w-6" />
                </Button>
              ) : (
                <>
                  {!isPaused ? (
                    <Button
                      onClick={pauseRecording}
                      variant="outline"
                      size="icon"
                      className="rounded-full"
                    >
                      <Pause className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      onClick={resumeRecording}
                      variant="outline"
                      size="icon"
                      className="rounded-full"
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                  )}
                  
                  <Button
                    onClick={stopRecording}
                    variant="destructive"
                    size="lg"
                    className="rounded-full h-16 w-16"
                  >
                    <Square className="h-6 w-6" />
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Playback Controls */}
        {audioBlob && audioUrl && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-lg font-mono mb-2">
                {formatTime(duration)}
              </div>
              <div className="text-sm text-muted-foreground">
                Recording complete
              </div>
            </div>

            {/* Audio Element */}
            <audio
              ref={audioRef}
              src={audioUrl}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />

            {/* Playback Buttons */}
            <div className="flex items-center justify-center space-x-2">
              <Button
                onClick={isPlaying ? pausePlayback : playRecording}
                variant="outline"
                size="icon"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </Button>
              
              <Button
                onClick={deleteRecording}
                variant="outline"
                size="icon"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              
              <Button
                onClick={downloadRecording}
                variant="outline"
                size="icon"
              >
                <Download className="h-4 w-4" />
              </Button>
              
              {onSend && (
                <Button
                  onClick={sendRecording}
                  size="icon"
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Hook for voice recording functionality
export function useVoiceRecording() {
  const [recordings, setRecordings] = React.useState<Array<{
    id: string
    blob: Blob
    duration: number
    timestamp: Date
  }>>([])

  const addRecording = (blob: Blob, duration: number) => {
    const recording = {
      id: Date.now().toString(),
      blob,
      duration,
      timestamp: new Date()
    }
    setRecordings(prev => [...prev, recording])
    return recording
  }

  const removeRecording = (id: string) => {
    setRecordings(prev => prev.filter(r => r.id !== id))
  }

  const clearRecordings = () => {
    setRecordings([])
  }

  return {
    recordings,
    addRecording,
    removeRecording,
    clearRecordings
  }
}