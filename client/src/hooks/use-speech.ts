import { useState, useEffect, useRef, useCallback } from 'react';

// Type definitions for Web Speech API
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
  length: number;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: Event) => any) | null;
  onspeechend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onnomatch: ((this: SpeechRecognition, ev: Event) => any) | null;
  onaudiostart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onaudioend: ((this: SpeechRecognition, ev: Event) => any) | null;
}

// Declare global types
declare global {
  interface Window {
    SpeechRecognition: { new(): SpeechRecognition };
    webkitSpeechRecognition: { new(): SpeechRecognition };
  }
}

export function useSpeech() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldRestartRef = useRef(false);
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsSupported(false);
      return;
    }
    
    // Initialize Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true; // Keep listening continuously
      recognition.interimResults = true; // Get interim results for better UX
      recognition.lang = 'fa-IR'; // Persian/Farsi
      recognition.maxAlternatives = 1;
      
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interim = '';
        let final = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            final += result[0].transcript;
          } else {
            interim += result[0].transcript;
          }
        }
        
        if (final) {
          setFinalTranscript(prev => prev + final);
          setTranscript(prev => prev + final);
        }
        setInterimTranscript(interim);
      };

      recognition.onend = () => {
        console.log('Speech recognition ended');
        if (shouldRestartRef.current) {
          restartTimeoutRef.current = setTimeout(() => {
            if (shouldRestartRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
                console.log('Speech recognition auto-restarted');
              } catch (e) {
                setIsListening(false);
              }
            } else {
              setIsListening(false);
            }
          }, 300);
        } else {
          setIsListening(false);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        
        // Handle different error types
        switch (event.error) {
          case 'no-speech':
            // No speech detected - this is normal, just restart
            if (shouldRestartRef.current) {
              console.log('No speech detected, will restart...');
            }
            break;
          case 'audio-capture':
            setError('میکروفون در دسترس نیست. لطفاً دسترسی میکروفون را بررسی کنید.');
            shouldRestartRef.current = false;
            setIsListening(false);
            break;
          case 'not-allowed':
            setError('دسترسی میکروفون رد شد. لطفاً در تنظیمات مرورگر اجازه دهید.');
            shouldRestartRef.current = false;
            setIsListening(false);
            break;
          case 'network':
            setError('خطای شبکه. لطفاً اتصال اینترنت را بررسی کنید.');
            break;
          case 'aborted':
            // User aborted - normal behavior
            break;
          default:
            console.warn('Unknown speech error:', event.error);
        }
      };

      recognition.onspeechend = () => {
        console.log('Speech ended');
      };

      recognition.onaudiostart = () => {
        console.log('Audio capture started');
      };

      recognitionRef.current = recognition;
    } else {
      setIsSupported(false);
      setError('مرورگر شما از تشخیص گفتار پشتیبانی نمی‌کند. لطفاً از Chrome یا Edge استفاده کنید.');
    }

    return () => {
      shouldRestartRef.current = false;
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError('تشخیص گفتار در دسترس نیست');
      return;
    }

    setError(null);
    shouldRestartRef.current = true;
    
    // Clear transcripts before starting
    setTranscript('');
    setInterimTranscript('');
    setFinalTranscript('');
    
    // Always try to start fresh - abort any existing session first
    try {
      recognitionRef.current.abort();
    } catch (e) {
      // Ignore abort errors
    }
    
    // Start after a small delay to ensure clean state
    setTimeout(() => {
      if (!shouldRestartRef.current || !recognitionRef.current) return;
      
      try {
        recognitionRef.current.start();
        setIsListening(true);
        console.log('Speech recognition started');
      } catch (err: any) {
        if (err.name === 'InvalidStateError') {
          console.log('Recognition already running');
          setIsListening(true);
        } else {
          console.error('Failed to start recognition:', err);
          setError('خطا در شروع تشخیص گفتار');
          shouldRestartRef.current = false;
        }
      }
    }, 50);
  }, []);

  const stopListening = useCallback(() => {
    shouldRestartRef.current = false;
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
    }
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.error('Error stopping recognition:', err);
      }
    }
    setIsListening(false);
    console.log('Speech recognition stopped');
  }, []);

  // Speaker emotions for more expressive TTS
  type SpeakerEmotion = 'friendly' | 'formal' | 'firm' | 'warning' | 'empathetic' | 'angry' | 'serious';
  
  const speak = useCallback(async (
    text: string, 
    onEnd?: () => void,
    emotion?: SpeakerEmotion,
    voiceId?: string,
    customerMessage?: string,
    conversationContext?: Array<{role: string; content: string}>,
    conversationStage?: string
  ) => {
    if (!text) {
      console.log('Speak called with empty text');
      if (onEnd) onEnd();
      return;
    }
    
    console.log('Speaking:', text.substring(0, 50) + '...', emotion ? `(${emotion})` : '', voiceId ? `voice:${voiceId}` : '');
    setIsSpeaking(true);
    
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    try {
      const body: Record<string, any> = { 
        text,
        emotion: emotion || 'formal',
      };
      if (voiceId) {
        body.voiceId = voiceId;
      }
      if (customerMessage) {
        body.customerMessage = customerMessage;
      }
      if (conversationContext && conversationContext.length > 0) {
        body.conversationContext = conversationContext.slice(-6);
      }
      if (conversationStage) {
        body.conversationStage = conversationStage;
      }
      
      console.log('[TTS] Requesting ElevenLabs audio...');
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        if (errData.needsApiKey) {
          console.error('[TTS] ElevenLabs API key not configured');
          setError('کلید API ایلون‌لبز تنظیم نشده. لطفاً از تنظیمات برنامه کلید ELEVENLABS_API_KEY را وارد کنید.');
        }
        throw new Error(`ElevenLabs TTS failed (${response.status}): ${errData.message || 'Unknown error'}`);
      }
      
      const data = await response.json();
      
      if (!data.audio) {
        throw new Error('No audio data received from ElevenLabs');
      }
      
      console.log(`[TTS] Received audio from ${data.engine || 'elevenlabs'}, ${data.audio.length} bytes base64`);
      
      const binaryString = atob(data.audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      
      const audio = new Audio(url);
      audioRef.current = audio;
      
      audio.onended = () => {
        console.log('[TTS] ElevenLabs audio playback finished');
        setIsSpeaking(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
        if (onEnd) onEnd();
      };
      
      audio.onerror = (e) => {
        console.error('[TTS] Audio playback error:', e);
        setIsSpeaking(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
        if (onEnd) onEnd();
      };
      
      console.log('[TTS] Playing ElevenLabs audio, emotion:', data.emotion || 'formal');
      await audio.play();
      
    } catch (error) {
      console.error('[TTS] ElevenLabs error:', error);
      console.log('[TTS] Falling back to browser speech synthesis...');
      
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          
          const availableVoices = window.speechSynthesis.getVoices();
          if (availableVoices.length === 0) {
            await new Promise<void>((resolve) => {
              const onVoicesChanged = () => {
                window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
                resolve();
              };
              window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
              setTimeout(resolve, 2000);
            });
          }
          
          const voices = window.speechSynthesis.getVoices();
          const persianVoice = voices.find(v => v.lang.startsWith('fa')) 
            || voices.find(v => v.lang.startsWith('ar'))
            || voices.find(v => v.lang === 'en-US' && v.localService)
            || voices.find(v => v.default)
            || voices[0];
          
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = persianVoice?.lang?.startsWith('fa') ? 'fa-IR' : (persianVoice?.lang || 'fa-IR');
          utterance.rate = 0.85;
          utterance.pitch = 1.0;
          utterance.volume = 1.0;
          
          if (persianVoice) {
            utterance.voice = persianVoice;
            console.log(`[TTS] Using voice: ${persianVoice.name} (${persianVoice.lang})`);
          }
          
          let speechFinished = false;
          const finishSpeech = () => {
            if (speechFinished) return;
            speechFinished = true;
            console.log('[TTS] Browser speech finished');
            setIsSpeaking(false);
            if (onEnd) onEnd();
          };
          
          utterance.onend = finishSpeech;
          
          utterance.onerror = (e: any) => {
            console.error('[TTS] Browser speech error:', e.error || e);
            finishSpeech();
          };
          
          const maxWait = Math.max(text.length * 150, 5000);
          const safetyTimeout = setTimeout(() => {
            if (!speechFinished) {
              console.log('[TTS] Browser speech safety timeout reached');
              window.speechSynthesis.cancel();
              finishSpeech();
            }
          }, maxWait);
          
          utterance.onend = () => {
            clearTimeout(safetyTimeout);
            finishSpeech();
          };
          
          console.log('[TTS] Playing with browser speech synthesis (fallback)');
          window.speechSynthesis.speak(utterance);
          
          setTimeout(() => {
            if (!window.speechSynthesis.speaking && !speechFinished) {
              console.log('[TTS] Browser speech did not start, finishing');
              clearTimeout(safetyTimeout);
              finishSpeech();
            }
          }, 500);
        } else {
          console.error('[TTS] No speech synthesis available');
          setIsSpeaking(false);
          if (onEnd) onEnd();
        }
      } catch (fallbackError) {
        console.error('[TTS] Fallback also failed:', fallbackError);
        setIsSpeaking(false);
        if (onEnd) onEnd();
      }
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setFinalTranscript('');
  }, []);

  const displayTranscript = finalTranscript + (interimTranscript ? ` ${interimTranscript}` : '');

  return {
    isListening,
    isSpeaking,
    transcript: finalTranscript || transcript,
    interimTranscript,
    displayTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    stopSpeaking,
    speak,
    clearTranscript
  };
}
