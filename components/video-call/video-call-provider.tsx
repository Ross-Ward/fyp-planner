'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useVideoCall } from '@/hooks/use-video-call';
import { VideoCallInterface } from './video-call-interface';
import { IncomingCallNotification } from './incoming-call-notification';
import { CallParticipant } from '@/lib/webrtc';

interface VideoCallContextType {
  startCall: (participantId: string, participantName: string, options?: { video?: boolean; audio?: boolean }) => Promise<void>;
  isInCall: boolean;
  currentCall: any;
}

const VideoCallContext = createContext<VideoCallContextType | null>(null);

export function useVideoCallContext() {
  const context = useContext(VideoCallContext);
  if (!context) {
    throw new Error('useVideoCallContext must be used within VideoCallProvider');
  }
  return context;
}

interface VideoCallProviderProps {
  children: React.ReactNode;
}

export function VideoCallProvider({ children }: VideoCallProviderProps) {
  const {
    callState,
    currentCall,
    incomingCall,
    isInCall,
    startCall: startVideoCall,
    answerCall,
    rejectCall,
    endCall
  } = useVideoCall({
    onIncomingCall: (callerId, callerName) => {
      // Show incoming call notification
      console.log('Incoming call from:', callerName);
    },
    onCallEnd: () => {
      setIsCallInterfaceOpen(false);
    },
    onError: (error) => {
      console.error('Video call error:', error);
      // You could show a toast notification here
    }
  });

  const [isCallInterfaceOpen, setIsCallInterfaceOpen] = useState(false);

  // Open call interface when call starts
  useEffect(() => {
    if (isInCall && !isCallInterfaceOpen) {
      setIsCallInterfaceOpen(true);
    }
  }, [isInCall, isCallInterfaceOpen]);

  // Handle starting a call
  const handleStartCall = async (
    participantId: string, 
    participantName: string,
    options: { video?: boolean; audio?: boolean } = {}
  ) => {
    try {
      await startVideoCall(participantId, participantName, options);
      setIsCallInterfaceOpen(true);
    } catch (error) {
      console.error('Failed to start call:', error);
      throw error;
    }
  };

  // Handle answering incoming call
  const handleAnswerCall = async () => {
    try {
      await answerCall();
      setIsCallInterfaceOpen(true);
    } catch (error) {
      console.error('Failed to answer call:', error);
    }
  };

  // Handle rejecting incoming call
  const handleRejectCall = () => {
    rejectCall();
  };

  // Handle closing call interface
  const handleCloseCallInterface = () => {
    if (isInCall) {
      endCall();
    }
    setIsCallInterfaceOpen(false);
  };

  const contextValue: VideoCallContextType = {
    startCall: handleStartCall,
    isInCall,
    currentCall
  };

  return (
    <VideoCallContext.Provider value={contextValue}>
      {children}
      
      {/* Incoming Call Notification */}
      {incomingCall && (
        <IncomingCallNotification
          isVisible={!!incomingCall}
          callerName={incomingCall.callerName}
          callerAvatar={undefined} // You'd get this from user data
          onAnswer={handleAnswerCall}
          onReject={handleRejectCall}
        />
      )}

      {/* Video Call Interface */}
      <VideoCallInterface
        isOpen={isCallInterfaceOpen}
        onClose={handleCloseCallInterface}
        participant={currentCall ? {
          id: currentCall.participant.id,
          name: currentCall.participant.name,
          avatar: currentCall.participant.avatar
        } : undefined}
      />
    </VideoCallContext.Provider>
  );
}

// Hook to easily start calls from anywhere in the app
export function useStartCall() {
  const { startCall } = useVideoCallContext();
  return startCall;
}