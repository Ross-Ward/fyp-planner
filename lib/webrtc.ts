import logger from './logger';

export interface WebRTCConfig {
  iceServers: RTCIceServer[];
}

export interface CallParticipant {
  id: string;
  name: string;
  avatar?: string;
}

export interface CallState {
  isConnected: boolean;
  isConnecting: boolean;
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  error: string | null;
}

export class WebRTCService {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private dataChannel: RTCDataChannel | null = null;
  private socket: any = null;
  private callId: string | null = null;
  private isInitiator = false;

  private config: WebRTCConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      // Add TURN servers for production
      // {
      //   urls: 'turn:your-turn-server.com:3478',
      //   username: 'username',
      //   credential: 'password'
      // }
    ]
  };

  private callbacks: {
    onLocalStream?: (stream: MediaStream) => void;
    onRemoteStream?: (stream: MediaStream) => void;
    onCallStateChange?: (state: CallState) => void;
    onDataChannelMessage?: (message: any) => void;
    onCallEnd?: () => void;
    onError?: (error: string) => void;
  } = {};

  constructor(socket: any) {
    this.socket = socket;
    this.setupSocketListeners();
  }

  // Set callbacks
  setCallbacks(callbacks: typeof this.callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  // Initialize peer connection
  private initializePeerConnection() {
    try {
      this.peerConnection = new RTCPeerConnection(this.config);

      // Handle ICE candidates
      this.peerConnection.onicecandidate = (event) => {
        if (event.candidate && this.socket && this.callId) {
          this.socket.emit('ice_candidate', {
            callId: this.callId,
            candidate: event.candidate
          });
        }
      };

      // Handle remote stream
      this.peerConnection.ontrack = (event) => {
        logger.info('Received remote stream');
        this.remoteStream = event.streams[0];
        this.callbacks.onRemoteStream?.(this.remoteStream);
      };

      // Handle connection state changes
      this.peerConnection.onconnectionstatechange = () => {
        const state = this.peerConnection?.connectionState;
        logger.info('Connection state changed:', state);
        
        this.callbacks.onCallStateChange?.({
          isConnected: state === 'connected',
          isConnecting: state === 'connecting',
          isMuted: false,
          isVideoEnabled: true,
          isScreenSharing: false,
          error: state === 'failed' ? 'Connection failed' : null
        });

        if (state === 'disconnected' || state === 'failed' || state === 'closed') {
          this.endCall();
        }
      };

      // Handle data channel
      this.peerConnection.ondatachannel = (event) => {
        const channel = event.channel;
        channel.onmessage = (event) => {
          this.callbacks.onDataChannelMessage?.(JSON.parse(event.data));
        };
      };

      logger.info('Peer connection initialized');
    } catch (error) {
      logger.error('Error initializing peer connection:', error);
      this.callbacks.onError?.('Failed to initialize connection');
    }
  }

  // Setup socket listeners
  private setupSocketListeners() {
    if (!this.socket) return;

    this.socket.on('call_offer', async (data: { callId: string; offer: RTCSessionDescriptionInit; callerId: string }) => {
      try {
        logger.info('Received call offer');
        this.callId = data.callId;
        this.isInitiator = false;
        
        this.initializePeerConnection();
        await this.peerConnection?.setRemoteDescription(data.offer);
        
        // Get user media
        await this.getUserMedia();
        
        // Create answer
        const answer = await this.peerConnection?.createAnswer();
        await this.peerConnection?.setLocalDescription(answer);
        
        this.socket.emit('call_answer', {
          callId: this.callId,
          answer: answer
        });
        
      } catch (error) {
        logger.error('Error handling call offer:', error);
        this.callbacks.onError?.('Failed to handle incoming call');
      }
    });

    this.socket.on('call_answer', async (data: { answer: RTCSessionDescriptionInit }) => {
      try {
        logger.info('Received call answer');
        await this.peerConnection?.setRemoteDescription(data.answer);
      } catch (error) {
        logger.error('Error handling call answer:', error);
        this.callbacks.onError?.('Failed to establish connection');
      }
    });

    this.socket.on('ice_candidate', async (data: { candidate: RTCIceCandidateInit }) => {
      try {
        if (this.peerConnection) {
          await this.peerConnection.addIceCandidate(data.candidate);
        }
      } catch (error) {
        logger.error('Error adding ICE candidate:', error);
      }
    });

    this.socket.on('call_ended', () => {
      logger.info('Call ended by remote peer');
      this.endCall();
    });
  }

  // Get user media
  private async getUserMedia(constraints: MediaStreamConstraints = { video: true, audio: true }) {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      this.callbacks.onLocalStream?.(this.localStream);
      
      // Add tracks to peer connection
      if (this.peerConnection && this.localStream) {
        this.localStream.getTracks().forEach(track => {
          this.peerConnection?.addTrack(track, this.localStream!);
        });
      }
      
      logger.info('Got user media');
      return this.localStream;
    } catch (error) {
      logger.error('Error getting user media:', error);
      this.callbacks.onError?.('Failed to access camera/microphone');
      throw error;
    }
  }

  // Start a call
  async startCall(recipientId: string, options: { video?: boolean; audio?: boolean } = {}) {
    try {
      this.callId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      this.isInitiator = true;
      
      this.initializePeerConnection();
      
      // Get user media
      await this.getUserMedia({
        video: options.video !== false,
        audio: options.audio !== false
      });
      
      // Create data channel
      this.dataChannel = this.peerConnection?.createDataChannel('messages') || null;
      
      // Create offer
      const offer = await this.peerConnection?.createOffer();
      await this.peerConnection?.setLocalDescription(offer);
      
      // Send offer through socket
      this.socket.emit('call_offer', {
        callId: this.callId,
        recipientId,
        offer: offer
      });
      
      logger.info('Call initiated');
      return this.callId;
    } catch (error) {
      logger.error('Error starting call:', error);
      this.callbacks.onError?.('Failed to start call');
      throw error;
    }
  }

  // Answer a call
  async answerCall() {
    try {
      if (!this.peerConnection || !this.callId) {
        throw new Error('No incoming call to answer');
      }
      
      logger.info('Answering call');
      // The answer is already sent in the call_offer handler
      return this.callId;
    } catch (error) {
      logger.error('Error answering call:', error);
      this.callbacks.onError?.('Failed to answer call');
      throw error;
    }
  }

  // End call
  endCall() {
    try {
      logger.info('Ending call');
      
      // Close peer connection
      if (this.peerConnection) {
        this.peerConnection.close();
        this.peerConnection = null;
      }
      
      // Stop local stream
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => track.stop());
        this.localStream = null;
      }
      
      // Clear remote stream
      this.remoteStream = null;
      
      // Close data channel
      if (this.dataChannel) {
        this.dataChannel.close();
        this.dataChannel = null;
      }
      
      // Notify remote peer
      if (this.socket && this.callId) {
        this.socket.emit('call_end', { callId: this.callId });
      }
      
      this.callId = null;
      this.isInitiator = false;
      
      this.callbacks.onCallEnd?.();
    } catch (error) {
      logger.error('Error ending call:', error);
    }
  }

  // Toggle mute
  toggleMute() {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return !audioTrack.enabled;
      }
    }
    return false;
  }

  // Toggle video
  toggleVideo() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        return !videoTrack.enabled;
      }
    }
    return false;
  }

  // Start screen sharing
  async startScreenShare() {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
      
      // Replace video track
      if (this.peerConnection && this.localStream) {
        const videoTrack = screenStream.getVideoTracks()[0];
        const sender = this.peerConnection.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        );
        
        if (sender) {
          await sender.replaceTrack(videoTrack);
        }
        
        // Update local stream
        const oldVideoTrack = this.localStream.getVideoTracks()[0];
        if (oldVideoTrack) {
          this.localStream.removeTrack(oldVideoTrack);
          oldVideoTrack.stop();
        }
        this.localStream.addTrack(videoTrack);
        
        // Handle screen share end
        videoTrack.onended = () => {
          this.stopScreenShare();
        };
        
        this.callbacks.onLocalStream?.(this.localStream);
        return true;
      }
    } catch (error) {
      logger.error('Error starting screen share:', error);
      this.callbacks.onError?.('Failed to start screen sharing');
      return false;
    }
  }

  // Stop screen sharing
  async stopScreenShare() {
    try {
      // Get camera stream again
      const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
      const videoTrack = cameraStream.getVideoTracks()[0];
      
      // Replace screen share track with camera
      if (this.peerConnection && this.localStream) {
        const sender = this.peerConnection.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        );
        
        if (sender) {
          await sender.replaceTrack(videoTrack);
        }
        
        // Update local stream
        const oldVideoTrack = this.localStream.getVideoTracks()[0];
        if (oldVideoTrack) {
          this.localStream.removeTrack(oldVideoTrack);
          oldVideoTrack.stop();
        }
        this.localStream.addTrack(videoTrack);
        
        this.callbacks.onLocalStream?.(this.localStream);
      }
    } catch (error) {
      logger.error('Error stopping screen share:', error);
      this.callbacks.onError?.('Failed to stop screen sharing');
    }
  }

  // Send data channel message
  sendDataChannelMessage(message: any) {
    if (this.dataChannel && this.dataChannel.readyState === 'open') {
      this.dataChannel.send(JSON.stringify(message));
    }
  }

  // Get current call state
  getCallState(): CallState {
    const connectionState = this.peerConnection?.connectionState;
    return {
      isConnected: connectionState === 'connected',
      isConnecting: connectionState === 'connecting',
      isMuted: this.localStream?.getAudioTracks()[0]?.enabled === false,
      isVideoEnabled: this.localStream?.getVideoTracks()[0]?.enabled !== false,
      isScreenSharing: false, // Would need to track this separately
      error: connectionState === 'failed' ? 'Connection failed' : null
    };
  }

  // Cleanup
  destroy() {
    this.endCall();
    
    // Remove socket listeners
    if (this.socket) {
      this.socket.off('call_offer');
      this.socket.off('call_answer');
      this.socket.off('ice_candidate');
      this.socket.off('call_ended');
    }
  }
}