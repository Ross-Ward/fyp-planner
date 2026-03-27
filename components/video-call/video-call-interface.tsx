'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Phone, 
  PhoneOff, 
  Mic, 
  MicOff, 
  Video, 
  VideoOff,
  Monitor,
  MonitorOff,
  MessageCircle,
  Settings,
  Maximize,
  Minimize,
  Volume2,
  VolumeX
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useVideoCall } from '@/hooks/use-video-call';
import { CallParticipant } from '@/lib/webrtc';

interface VideoCallInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
  participant?: CallParticipant;
  className?: string;
}

export function VideoCallInterface({ 
  isOpen, 
  onClose, 
  participant,
  className 
}: VideoCallInterfaceProps) {
  const {
    callState,
    localStream,
    remoteStream,
    currentCall,
    endCall,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare
  } = useVideoCall();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [isRemoteAudioMuted, setIsRemoteAudioMuted] = useState(false);

  const controlsTimeoutRef = useRef<NodeJS.Timeout>();

  // Set up video streams
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Call duration timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (callState.isConnected) {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callState.isConnected]);

  // Auto-hide controls
  useEffect(() => {
    const resetTimeout = () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      
      setShowControls(true);
      
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    };

    if (isOpen && callState.isConnected) {
      resetTimeout();
      
      const handleMouseMove = () => resetTimeout();
      document.addEventListener('mousemove', handleMouseMove);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        if (controlsTimeoutRef.current) {
          clearTimeout(controlsTimeoutRef.current);
        }
      };
    }
  }, [isOpen, callState.isConnected]);

  // Format call duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle end call
  const handleEndCall = () => {
    endCall();
    onClose();
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // Get user initials
  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase();
  };

  if (!isOpen) return null;

  return (
    <div className={cn(
      "fixed inset-0 z-50 bg-black flex flex-col",
      isFullscreen ? "z-[100]" : "",
      className
    )}>
      {/* Header */}
      <div className={cn(
        "flex items-center justify-between p-4 bg-black/50 text-white transition-opacity",
        showControls ? "opacity-100" : "opacity-0"
      )}>
        <div className="flex items-center gap-3">
          {participant && (
            <>
              <Avatar className="h-8 w-8">
                <AvatarImage src={participant.avatar} />
                <AvatarFallback>
                  {getUserInitials(participant.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-medium">{participant.name}</h3>
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    callState.isConnected ? "bg-green-500" : 
                    callState.isConnecting ? "bg-yellow-500 animate-pulse" : "bg-red-500"
                  )} />
                  <span>
                    {callState.isConnected ? formatDuration(callDuration) :
                     callState.isConnecting ? 'Connecting...' : 'Disconnected'}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={toggleFullscreen}
            className="text-white hover:bg-white/20"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onClose}
            className="text-white hover:bg-white/20"
          >
            ×
          </Button>
        </div>
      </div>

      {/* Video Area */}
      <div className="flex-1 relative">
        {/* Remote Video */}
        <div className="absolute inset-0">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-900 flex items-center justify-center">
              {participant && (
                <div className="text-center text-white">
                  <Avatar className="h-24 w-24 mx-auto mb-4">
                    <AvatarImage src={participant.avatar} />
                    <AvatarFallback className="text-2xl">
                      {getUserInitials(participant.name)}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-lg font-medium">{participant.name}</p>
                  <p className="text-sm text-white/70">
                    {callState.isConnecting ? 'Connecting...' : 'No video'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Local Video (Picture-in-Picture) */}
        <div className="absolute top-4 right-4 w-48 h-36 bg-black rounded-lg overflow-hidden border-2 border-white/20">
          {localStream ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-800 flex items-center justify-center">
              <Video className="h-8 w-8 text-white/50" />
            </div>
          )}
          
          {/* Local video controls overlay */}
          <div className="absolute bottom-2 left-2 flex gap-1">
            {callState.isMuted && (
              <Badge variant="destructive" className="text-xs">
                <MicOff className="h-3 w-3" />
              </Badge>
            )}
            {!callState.isVideoEnabled && (
              <Badge variant="destructive" className="text-xs">
                <VideoOff className="h-3 w-3" />
              </Badge>
            )}
            {callState.isScreenSharing && (
              <Badge variant="secondary" className="text-xs">
                <Monitor className="h-3 w-3" />
              </Badge>
            )}
          </div>
        </div>

        {/* Connection Status */}
        {callState.error && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Card className="p-4 bg-red-500/90 text-white text-center">
              <p className="font-medium">Connection Error</p>
              <p className="text-sm">{callState.error}</p>
            </Card>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className={cn(
        "flex items-center justify-center gap-4 p-6 bg-black/50 transition-opacity",
        showControls ? "opacity-100" : "opacity-0"
      )}>
        {/* Mute Button */}
        <Button
          size="lg"
          variant={callState.isMuted ? "destructive" : "secondary"}
          onClick={toggleMute}
          className="rounded-full h-12 w-12"
        >
          {callState.isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </Button>

        {/* Video Button */}
        <Button
          size="lg"
          variant={!callState.isVideoEnabled ? "destructive" : "secondary"}
          onClick={toggleVideo}
          className="rounded-full h-12 w-12"
        >
          {callState.isVideoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
        </Button>

        {/* Screen Share Button */}
        <Button
          size="lg"
          variant={callState.isScreenSharing ? "default" : "secondary"}
          onClick={callState.isScreenSharing ? stopScreenShare : startScreenShare}
          className="rounded-full h-12 w-12"
        >
          {callState.isScreenSharing ? <MonitorOff className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
        </Button>

        {/* Chat Button */}
        <Button
          size="lg"
          variant="secondary"
          className="rounded-full h-12 w-12"
        >
          <MessageCircle className="h-5 w-5" />
        </Button>

        {/* Settings Button */}
        <Button
          size="lg"
          variant="secondary"
          className="rounded-full h-12 w-12"
        >
          <Settings className="h-5 w-5" />
        </Button>

        {/* End Call Button */}
        <Button
          size="lg"
          variant="destructive"
          onClick={handleEndCall}
          className="rounded-full h-12 w-12 ml-4"
        >
          <PhoneOff className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}