import { useState, useRef, useCallback, useEffect } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Alph4VoiceCallProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Alph4VoiceCall = ({ isOpen, onClose }: Alph4VoiceCallProps) => {
  const { language } = useLanguage();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  // Start call timer
  useEffect(() => {
    if (isConnected) {
      timerRef.current = window.setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setCallDuration(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isConnected]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startCall = useCallback(async () => {
    setIsConnecting(true);
    
    try {
      // Get ephemeral token from edge function
      const { data, error } = await supabase.functions.invoke('alph4-voice-token');
      
      if (error || !data?.client_secret?.value) {
        throw new Error('Failed to get voice token');
      }

      const EPHEMERAL_KEY = data.client_secret.value;

      // Create peer connection
      pcRef.current = new RTCPeerConnection();

      // Create audio element for playback
      audioRef.current = document.createElement('audio');
      audioRef.current.autoplay = true;

      // Set up remote audio
      pcRef.current.ontrack = (e) => {
        if (audioRef.current) {
          audioRef.current.srcObject = e.streams[0];
        }
      };

      // Get microphone access and add local audio track
      streamRef.current = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      pcRef.current.addTrack(streamRef.current.getTracks()[0]);

      // Set up data channel for events
      dcRef.current = pcRef.current.createDataChannel('oai-events');
      
      dcRef.current.addEventListener('open', () => {
        console.log('Data channel opened');
      });

      dcRef.current.addEventListener('message', (e) => {
        const event = JSON.parse(e.data);
        console.log('Received event:', event.type);
        
        if (event.type === 'response.audio.delta') {
          setIsSpeaking(true);
        } else if (event.type === 'response.audio.done') {
          setIsSpeaking(false);
        }
      });

      // Create and set local description
      const offer = await pcRef.current.createOffer();
      await pcRef.current.setLocalDescription(offer);

      // Connect to OpenAI's Realtime API
      const baseUrl = 'https://api.openai.com/v1/realtime';
      const model = 'gpt-4o-realtime-preview-2024-12-17';
      
      const sdpResponse = await fetch(`${baseUrl}?model=${model}`, {
        method: 'POST',
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${EPHEMERAL_KEY}`,
          'Content-Type': 'application/sdp',
        },
      });

      if (!sdpResponse.ok) {
        throw new Error('Failed to connect to voice service');
      }

      const answer = {
        type: 'answer' as RTCSdpType,
        sdp: await sdpResponse.text(),
      };

      await pcRef.current.setRemoteDescription(answer);
      
      setIsConnected(true);
      setIsConnecting(false);
      
      toast.success(language === 'sw' ? 'Umeunganishwa na Alph4' : 'Connected to Alph4');

    } catch (error) {
      console.error('Error starting call:', error);
      setIsConnecting(false);
      toast.error(language === 'sw' ? 'Imeshindwa kuunganisha' : 'Failed to connect');
      endCall();
    }
  }, [language]);

  const endCall = useCallback(() => {
    // Stop local stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Close data channel
    if (dcRef.current) {
      dcRef.current.close();
      dcRef.current = null;
    }

    // Close peer connection
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }

    // Clean up audio element
    if (audioRef.current) {
      audioRef.current.srcObject = null;
      audioRef.current = null;
    }

    setIsConnected(false);
    setIsSpeaking(false);
    setIsMuted(false);
    onClose();
  }, [onClose]);

  const toggleMute = useCallback(() => {
    if (streamRef.current) {
      const audioTrack = streamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  }, [isMuted]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isConnected) {
        endCall();
      }
    };
  }, [isConnected, endCall]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="relative w-[320px] bg-gradient-to-b from-slate-900 to-slate-950 rounded-3xl shadow-2xl border border-white/10 overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className={cn(
            "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full bg-primary/20 blur-3xl transition-all duration-500",
            isSpeaking && "scale-150 bg-primary/40"
          )} />
          <div className={cn(
            "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-marketplace-teal/20 blur-2xl transition-all duration-700",
            isSpeaking && "scale-125 bg-marketplace-teal/40"
          )} />
        </div>

        {/* Content */}
        <div className="relative z-10 p-8 flex flex-col items-center">
          {/* Avatar with voice indicator */}
          <div className="relative mb-6">
            <div className={cn(
              "w-28 h-28 rounded-full bg-gradient-to-br from-primary to-marketplace-teal flex items-center justify-center transition-all duration-300",
              isSpeaking && "ring-4 ring-primary/50 ring-offset-4 ring-offset-slate-900"
            )}>
              <span className="text-4xl font-mono font-bold text-white">α4</span>
            </div>
            
            {/* Voice wave animation */}
            {isSpeaking && (
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="w-1 bg-primary rounded-full animate-pulse"
                    style={{
                      height: `${Math.random() * 12 + 6}px`,
                      animationDelay: `${i * 0.1}s`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Name and status */}
          <h3 className="text-xl font-mono font-bold text-white mb-1">
            Alph4
          </h3>
          <p className="text-sm text-white/60 mb-2">
            {isConnecting 
              ? (language === 'sw' ? 'Inaunganisha...' : 'Connecting...')
              : isConnected 
                ? (isSpeaking 
                    ? (language === 'sw' ? 'Inaongea...' : 'Speaking...')
                    : (language === 'sw' ? 'Inasikiliza...' : 'Listening...'))
                : (language === 'sw' ? 'Bonyeza kupiga simu' : 'Tap to call')
            }
          </p>
          
          {/* Call duration */}
          {isConnected && (
            <p className="text-lg font-mono text-white/80 mb-6">
              {formatDuration(callDuration)}
            </p>
          )}

          {/* Controls */}
          <div className="flex items-center gap-4 mt-4">
            {isConnected && (
              <Button
                variant="outline"
                size="icon"
                className={cn(
                  "w-14 h-14 rounded-full border-white/20 bg-white/5 hover:bg-white/10",
                  isMuted && "bg-red-500/20 border-red-500/50"
                )}
                onClick={toggleMute}
              >
                {isMuted ? (
                  <MicOff className="w-6 h-6 text-red-400" />
                ) : (
                  <Mic className="w-6 h-6 text-white" />
                )}
              </Button>
            )}

            {/* Main call button */}
            <Button
              size="icon"
              className={cn(
                "w-16 h-16 rounded-full transition-all",
                isConnected 
                  ? "bg-red-500 hover:bg-red-600" 
                  : "bg-green-500 hover:bg-green-600",
                isConnecting && "animate-pulse"
              )}
              onClick={isConnected ? endCall : startCall}
              disabled={isConnecting}
            >
              {isConnected ? (
                <PhoneOff className="w-7 h-7 text-white" />
              ) : (
                <Phone className="w-7 h-7 text-white" />
              )}
            </Button>

            {isConnected && (
              <Button
                variant="outline"
                size="icon"
                className="w-14 h-14 rounded-full border-white/20 bg-white/5 hover:bg-white/10"
              >
                <Volume2 className="w-6 h-6 text-white" />
              </Button>
            )}
          </div>

          {/* Close button if not connected */}
          {!isConnected && !isConnecting && (
            <button
              onClick={onClose}
              className="mt-6 text-sm text-white/40 hover:text-white/60 transition-colors"
            >
              {language === 'sw' ? 'Funga' : 'Close'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Alph4VoiceCall;
