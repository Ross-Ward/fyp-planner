import { useEffect, useRef, useState, useCallback } from 'react';
import { useSocket } from './use-socket';
import { WebRTCService, CallState, CallParticipant } from '@/lib/webrtc';
import logger from '@/lib/logger';

interface UseVideoCallOptions {
  onIncomingCall?: (callerId: string, callerName: string) => void;
  onCallEnd?: () => void;
  onError?: (error: string) => void;
}

export function useVideoCall(options: UseVideoCallOptions = {}) {
  const { socket, connected } = useSocket();
  const webrtcRef = useRef<WebRTCService | null>(null);
  
  const [callState, setCallState] = useState<CallState>({
    isConnected: false,
    isConnecting: false,
    isMuted: false,
    isVideoEnabled: true,
    isScreenSharing: false,
    error: null
  });
  
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [currentCall, setCurrentCall] = useState<{
    id: string;
    participant: CallParticipant;
    isIncoming: boolean;
  } | null>(null);
  
  const [incomingCall, setIncomingCall] = useState<{
    callerId: string;
    callerName: string;
    callId: string;
  } | null>(null);

  // Initialize WebRTC service
  useEffect(() => {
    if (socket && connected && !webrtcRef.current) {
      webrtcRef.current = new WebRTCService(socket);
      
      webrtcRef.current.setCallbacks({
        onLocalStream: (stream) => {
          logger.info('Local stream received');
          setLocalStream(stream);
        },
        onRemoteStream: (stream) => {
          logger.info('Remote stream received');
          setRemoteStream(stream);
        },
        onCallStateChange: (state) => {
          logger.info('Call state changed:', state);
          setCallState(state);
        },
        onCallEnd: () => {
          logger.info('Call ended');
          setCurrentCall(null);
          setLocalStream(null);
          setRemoteStream(null);
          setIncomingCall(null);
          setCallState({
            isConnected: false,
            isConnecting: false,
            isMuted: false,
            isVideoEnabled: true,
            isScreenSharing: false,
            error: null
          });
          options.onCallEnd?.();
        },
        onError: (error) => {
          logger.error('WebRTC error:', error);
          setCallState(prev => ({ ...prev, error }));
          options.onError?.(error);
        }
      });
    }

    return () => {
      if (webrtcRef.current) {
        webrtcRef.current.destroy();
        webrtcRef.current = null;
      }
    };
  }, [socket, connected]);

  // Listen for incoming calls
  useEffect(() => {
    if (!socket) return;

    const handleIncomingCall = (data: { 
      callId: string; 
      callerId: string; 
      callerName: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      logger.info('Incoming call from:', data.callerName);
      setIncomingCall({
        callerId: data.callerId,
        callerName: data.callerName,
        callId: data.callId
      });
      options.onIncomingCall?.(data.callerId, data.callerName);
    };

    socket.on('incoming_call', handleIncomingCall);

    return () => {
      socket.off('incoming_call', handleIncomingCall);
    };
  }, [socket, options.onIncomingCall]);

  // Start a call
  const startCall = useCallback(async (
    recipientId: string, 
    recipientName: string,
    callOptions: { video?: boolean; audio?: boolean } = {}
  ) => {
    if (!webrtcRef.current) {
      throw new Error('WebRTC service not initialized');
    }

    try {
      setCallState(prev => ({ ...prev, isConnecting: true, error: null }));
      
      const callId = await webrtcRef.current.startCall(recipientId, callOptions);
      
      setCurrentCall({
        id: callId,
        participant: {
          id: recipientId,
          name: recipientName
        },
        isIncoming: false
      });

      logger.info('Call started:', callId);
      return callId;
    } catch (error) {
      logger.error('Error starting call:', error);
      setCallState(prev => ({ 
        ...prev, 
        isConnecting: false, 
        error: 'Failed to start call' 
      }));
      throw error;
    }
  }, []);

  // Answer incoming call
  const answerCall = useCallback(async () => {
    if (!webrtcRef.current || !incomingCall) {
      throw new Error('No incoming call to answer');
    }

    try {
      setCallState(prev => ({ ...prev, isConnecting: true, error: null }));
      
      const callId = await webrtcRef.current.answerCall();
      
      setCurrentCall({
        id: callId,
        participant: {
          id: incomingCall.callerId,
          name: incomingCall.callerName
        },
        isIncoming: true
      });
      
      setIncomingCall(null);
      logger.info('Call answered:', callId);
      return callId;
    } catch (error) {
      logger.error('Error answering call:', error);
      setCallState(prev => ({ 
        ...prev, 
        isConnecting: false, 
        error: 'Failed to answer call' 
      }));
      throw error;
    }
  }, [incomingCall]);

  // Reject incoming call
  const rejectCall = useCallback(() => {
    if (incomingCall && socket) {
      socket.emit('call_reject', { callId: incomingCall.callId });
      setIncomingCall(null);
      logger.info('Call rejected');
    }
  }, [incomingCall, socket]);

  // End current call
  const endCall = useCallback(() => {
    if (webrtcRef.current) {
      webrtcRef.current.endCall();
      logger.info('Call ended by user');
    }
  }, []);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (webrtcRef.current) {
      const isMuted = webrtcRef.current.toggleMute();
      setCallState(prev => ({ ...prev, isMuted }));
      return isMuted;
    }
    return false;
  }, []);

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (webrtcRef.current) {
      const isVideoDisabled = webrtcRef.current.toggleVideo();
      setCallState(prev => ({ ...prev, isVideoEnabled: !isVideoDisabled }));
      return !isVideoDisabled;
    }
    return true;
  }, []);

  // Start screen sharing
  const startScreenShare = useCallback(async () => {
    if (webrtcRef.current) {
      const success = await webrtcRef.current.startScreenShare();
      setCallState(prev => ({ ...prev, isScreenSharing: success }));
      return success;
    }
    return false;
  }, []);

  // Stop screen sharing
  const stopScreenShare = useCallback(async () => {
    if (webrtcRef.current) {
      await webrtcRef.current.stopScreenShare();
      setCallState(prev => ({ ...prev, isScreenSharing: false }));
    }
  }, []);

  // Send data channel message
  const sendMessage = useCallback((message: any) => {
    if (webrtcRef.current) {
      webrtcRef.current.sendDataChannelMessage(message);
    }
  }, []);

  return {
    // State
    callState,
    localStream,
    remoteStream,
    currentCall,
    incomingCall,
    isInCall: !!currentCall,
    
    // Actions
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    sendMessage
  };
}