import { useParams, Link } from "wouter";
import { useCustomer } from "@/hooks/use-customers";
import { useChatInteraction } from "@/hooks/use-chat";
import { useSpeech } from "@/hooks/use-speech";
import { useCallLogs, useCreateCallLog } from "@/hooks/use-call-logs";
import { Mic, MicOff, PhoneOff, ArrowLeft, Loader2, User, Activity, FileText, CheckCircle, AlertTriangle, Clock, Calendar, Banknote, Scale, Sparkles, Volume2, Play, Heart, Shield, Gavel, MessageCircle } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type CallLog } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface ElevenLabsVoice {
  id: string;
  name: string;
  category: string;
  gender: string;
  age: string;
  accent: string;
  description: string;
  previewUrl: string | null;
  useCase: string;
}

interface Message {
  role: "assistant" | "user" | "system";
  content: string;
  timestamp: Date;
}

interface CallResult {
  type: "payment_promise" | "legal_warning" | "no_agreement" | "callback";
  paymentAmount?: string;
  paymentDeadline?: Date;
  legalDeadline?: Date;
  callbackDate?: Date;
  summary: string;
}

export default function CallInterface() {
  const { id } = useParams();
  const customerId = Number(id);
  const { data: customer, isLoading: isLoadingCustomer } = useCustomer(customerId);
  const { data: logs } = useCallLogs(customerId);
  const createLog = useCreateCallLog();
  
  const chatMutation = useChatInteraction();
  const { 
    isListening, 
    isSpeaking, 
    transcript, 
    displayTranscript,
    interimTranscript,
    startListening, 
    stopListening, 
    stopSpeaking,
    speak, 
    clearTranscript,
    error: speechError,
    isSupported 
  } = useSpeech();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [callStatus, setCallStatus] = useState<"idle" | "active" | "ended">("idle");
  const [currentUtterance, setCurrentUtterance] = useState('');
  const [callResult, setCallResult] = useState<CallResult | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [persona, setPersona] = useState<"default" | "anne_shirley">("default");
  const [isLoadingPersona, setIsLoadingPersona] = useState(false);
  const { toast } = useToast();
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('Xb7hH8MSUJpSbSDYk0k2');
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('female');
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [conversationStyle, setConversationStyle] = useState<'friendly' | 'empathetic' | 'firm' | 'legal_warning'>('friendly');
  const [wasInterrupted, setWasInterrupted] = useState(false);
  const interruptionCountRef = useRef(0);
  const lastSpeakCallbackRef = useRef<(() => void) | null>(null);
  const pendingInterruptTextRef = useRef<string>('');
  const interruptedDuringSpeechRef = useRef(false);

  const CONVERSATION_STYLES = [
    { id: 'friendly' as const, label: 'دوستانه', icon: MessageCircle, description: 'لحن صمیمی و گرم، مناسب مشتریان همکار', color: 'text-green-400', bgActive: 'bg-green-600/20 border-green-500/50' },
    { id: 'empathetic' as const, label: 'همدلانه', icon: Heart, description: 'لحن مهربان و درک‌کننده، مناسب مشتریان با مشکلات مالی', color: 'text-blue-400', bgActive: 'bg-blue-600/20 border-blue-500/50' },
    { id: 'firm' as const, label: 'قاطع', icon: Shield, description: 'لحن جدی و محکم، مناسب مشتریان طفره‌رو', color: 'text-yellow-400', bgActive: 'bg-yellow-600/20 border-yellow-500/50' },
    { id: 'legal_warning' as const, label: 'هشدار قانونی', icon: Gavel, description: 'لحن رسمی و حقوقی، مناسب موارد اخطار نهایی', color: 'text-red-400', bgActive: 'bg-red-600/20 border-red-500/50' },
  ];

  const DEFAULT_VOICES = { female: 'Xb7hH8MSUJpSbSDYk0k2', male: 'pqHfZKP75CvOlQylNhV4' };

  const handleGenderFilter = (g: 'all' | 'male' | 'female') => {
    setGenderFilter(g);
    if (g === 'female') setSelectedVoiceId(DEFAULT_VOICES.female);
    else if (g === 'male') setSelectedVoiceId(DEFAULT_VOICES.male);
  };
  
  const { data: voicesData, isLoading: isLoadingVoices } = useQuery<{ voices: ElevenLabsVoice[]; total: number }>({
    queryKey: ['/api/tts/voices'],
  });
  
  const filteredVoices = (voicesData?.voices || []).filter(v => 
    genderFilter === 'all' || v.gender === genderFilter
  );
  
  const selectedVoice = voicesData?.voices?.find(v => v.id === selectedVoiceId);
  
  const playVoicePreview = async (voiceId: string) => {
    const voice = voicesData?.voices?.find(v => v.id === voiceId);
    if (!voice?.previewUrl) {
      try {
        setIsPreviewPlaying(true);
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            text: 'سلام، وقتتون بخیر. بنده دنو هستم از بانک شهر.',
            emotion: 'friendly',
            voiceId: voiceId
          })
        });
        if (!response.ok) throw new Error('Preview failed');
        const data = await response.json();
        if (data.audio) {
          const binaryString = atob(data.audio);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: 'audio/mpeg' });
          const url = URL.createObjectURL(blob);
          if (previewAudioRef.current) {
            previewAudioRef.current.pause();
          }
          const audio = new Audio(url);
          previewAudioRef.current = audio;
          audio.onended = () => {
            setIsPreviewPlaying(false);
            URL.revokeObjectURL(url);
          };
          audio.onerror = () => {
            setIsPreviewPlaying(false);
            URL.revokeObjectURL(url);
            toast({ title: 'خطا در پخش', description: 'پیش‌نمایش صدا ناموفق بود', variant: 'destructive' });
          };
          await audio.play();
        }
      } catch {
        setIsPreviewPlaying(false);
        toast({ title: 'خطا در پیش‌نمایش', description: 'امکان پخش نمونه صدا نیست. لطفاً دوباره تلاش کنید.', variant: 'destructive' });
      }
      return;
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    setIsPreviewPlaying(true);
    const audio = new Audio(voice.previewUrl);
    previewAudioRef.current = audio;
    audio.onended = () => setIsPreviewPlaying(false);
    audio.onerror = () => {
      setIsPreviewPlaying(false);
      toast({ title: 'خطا در پخش', description: 'پخش نمونه صدا ناموفق بود', variant: 'destructive' });
    };
    audio.play().catch(() => {
      setIsPreviewPlaying(false);
      toast({ title: 'خطا', description: 'امکان پخش صدا نیست', variant: 'destructive' });
    });
  };
  
  useEffect(() => {
    if (customer?.conversationTone) {
      const tone = customer.conversationTone as typeof conversationStyle;
      if (['friendly', 'empathetic', 'firm', 'legal_warning'].includes(tone)) {
        setConversationStyle(tone);
      }
    }
  }, [customer?.conversationTone]);

  // Load current persona on mount
  useEffect(() => {
    fetch('/api/persona')
      .then(res => res.json())
      .then(data => setPersona(data.active || 'default'))
      .catch(() => {});
  }, []);
  
  // Toggle persona
  const togglePersona = async () => {
    setIsLoadingPersona(true);
    const newPersona = persona === "default" ? "anne_shirley" : "default";
    try {
      const res = await fetch('/api/persona', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona: newPersona })
      });
      if (res.ok) {
        const data = await res.json();
        setPersona(data.active || newPersona);
        console.log("Persona switched to:", data.active, data.message);
      } else {
        console.error("Failed to switch persona");
      }
    } catch (err) {
      console.error("Error switching persona:", err);
    } finally {
      setIsLoadingPersona(false);
    }
  };
  const callStartTime = useRef<Date | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noResponseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noResponseCountRef = useRef(0);
  const isProcessingRef = useRef(false);
  const durationInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCall = async () => {
    setCallStatus("active");
    setCallResult(null);
    noResponseCountRef.current = 0;
    callStartTime.current = new Date();
    
    durationInterval.current = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    
    let initialGreeting: string;
    try {
      const res = await apiRequest('POST', '/api/chat', {
        customerId: customer?.id,
        message: 'سلام',
        context: [],
        mode: 'call',
        tone: conversationStyle
      });
      const data = await res.json();
      initialGreeting = data.response || `سلام آقای ${(customer?.name || 'مشتری').split(' ').pop()}، وقتتون بخیر. بنده دنو هستم از بانک شهر.`;
    } catch {
      const lastName = (customer?.name || 'مشتری').split(' ').pop();
      initialGreeting = `سلام آقای ${lastName}، وقتتون بخیر. بنده دنو هستم از بانک شهر تماس می‌گیرم.`;
    }
    
    setMessages([{ 
      role: "assistant", 
      content: initialGreeting, 
      timestamp: new Date() 
    }]);
    
    const toneToEmotion = conversationStyle || 'friendly';
    interruptedDuringSpeechRef.current = false;
    pendingInterruptTextRef.current = '';
    stopListening();
    clearTranscript();
    lastAiUtteranceRef.current = initialGreeting;
    
    speak(initialGreeting, () => {
      const hadInterruption = interruptedDuringSpeechRef.current;
      const interruptText = pendingInterruptTextRef.current;
      interruptedDuringSpeechRef.current = false;
      pendingInterruptTextRef.current = '';
      
      if (hadInterruption && interruptText) {
        console.log(`[INTERRUPTION] Customer interrupted greeting: "${interruptText}"`);
        stopListening();
        setCurrentUtterance('');
        setWasInterrupted(true);
        isProcessingRef.current = true;
        handleUserResponse(interruptText, true, interruptionCountRef.current);
      } else {
        startListening();
      }
    }, toneToEmotion as any, selectedVoiceId || undefined, undefined, [], 'opening');
  };
  
  // Convert Persian digits to Western digits
  const persianToWesternDigits = (str: string): string => {
    const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    let result = str;
    for (let i = 0; i < 10; i++) {
      result = result.replace(new RegExp(persianDigits[i], 'g'), i.toString());
    }
    return result;
  };
  
  // Convert Persian number words to digits
  const persianWordToNumber = (str: string): string => {
    const wordMap: Record<string, string> = {
      'یک': '1', 'یه': '1',
      'دو': '2',
      'سه': '3',
      'چهار': '4', 'چار': '4',
      'پنج': '5',
      'شش': '6',
      'هفت': '7',
      'هشت': '8',
      'نه': '9',
      'ده': '10',
      'یازده': '11',
      'دوازده': '12',
      'سیزده': '13',
      'چهارده': '14',
      'پانزده': '15',
      'بیست': '20',
      'سی': '30',
    };
    
    let result = str;
    for (const [word, num] of Object.entries(wordMap)) {
      result = result.replace(new RegExp(word, 'g'), num);
    }
    return result;
  };
  
  // Parse conversation for payment promises or legal warnings
  const parseCallResult = (transcript: string): CallResult => {
    // Normalize transcript: convert Persian digits and number words
    const normalizedTranscript = persianWordToNumber(persianToWesternDigits(transcript));
    
    const legalPatterns = [
      /اقدام\s*حقوقی/,
      /قانونی/,
      /دادگاه/,
      /وکیل/,
      /شکایت/,
    ];
    
    const promisePatterns = [
      /باشه/,
      /قبول/,
      /پرداخت.*می.*کنم/,
      /واریز.*می.*کنم/,
      /قسط/,
      /توافق/,
    ];
    
    // Check for legal warning
    const hasLegalWarning = legalPatterns.some(p => p.test(transcript));
    
    // Check for payment promise
    const hasPromise = promisePatterns.some(p => p.test(transcript));
    
    // Extract days mentioned (now works with Western digits after normalization)
    const daysMatch = normalizedTranscript.match(/(\d+)\s*روز/);
    const weeksMatch = normalizedTranscript.match(/(\d+)\s*هفته/);
    const monthsMatch = normalizedTranscript.match(/(\d+)\s*ماه/);
    
    let days = 7; // Default
    if (daysMatch) {
      days = parseInt(daysMatch[1]);
    } else if (weeksMatch) {
      days = parseInt(weeksMatch[1]) * 7;
    } else if (monthsMatch) {
      days = parseInt(monthsMatch[1]) * 30;
    }
    
    if (hasPromise && !hasLegalWarning) {
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + days);
      return {
        type: "payment_promise",
        paymentDeadline: deadline,
        paymentAmount: customer?.debtAmount || "0",
        summary: `مشتری تعهد پرداخت طی ${days} روز را داد`
      };
    }
    
    if (hasLegalWarning) {
      // Extract legal deadline from transcript, default to 3 days
      const legalDaysMatch = normalizedTranscript.match(/(\d+)\s*روز.*(?:حقوقی|قانونی)/);
      const legalDays = legalDaysMatch ? parseInt(legalDaysMatch[1]) : (days !== 7 ? days : 3);
      
      const legalDeadline = new Date();
      legalDeadline.setDate(legalDeadline.getDate() + legalDays);
      return {
        type: "legal_warning",
        legalDeadline,
        summary: `هشدار قانونی داده شد - مهلت ${legalDays} روز`
      };
    }
    
    return {
      type: "no_agreement",
      summary: "بدون توافق - نیاز به پیگیری"
    };
  };
  
  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const endCall = async () => {
    setCallStatus("ended");
    stopListening();
    
    if (noResponseTimerRef.current) {
      clearTimeout(noResponseTimerRef.current);
      noResponseTimerRef.current = null;
    }
    noResponseCountRef.current = 0;
    
    if (durationInterval.current) {
      clearInterval(durationInterval.current);
    }
    
    // Parse conversation for results
    const fullTranscript = messages.map(m => `${m.role}: ${m.content}`).join('\n');
    const result = parseCallResult(fullTranscript);
    setCallResult(result);
    
    // Announce result
    let announcement = "";
    if (result.type === "payment_promise" && result.paymentDeadline) {
      const daysUntil = Math.ceil((result.paymentDeadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      announcement = `تماس با موفقیت ثبت شد. مشتری ${daysUntil} روز برای پرداخت فرصت دارد.`;
    } else if (result.type === "legal_warning" && result.legalDeadline) {
      announcement = `هشدار قانونی ثبت شد. اقدام حقوقی طی ۳ روز آینده انجام خواهد شد.`;
    } else {
      announcement = `تماس ثبت شد. نیاز به پیگیری مجدد.`;
    }
    
    // Show announcement as system message (don't speak after call ends)
    setMessages(prev => [...prev, { role: "system", content: announcement, timestamp: new Date() }]);
    
    // Save call log with result and trigger auto-learning
    createLog.mutate({
      customerId,
      transcript: fullTranscript,
      summary: result.summary,
      sentiment: result.type === "payment_promise" ? "positive" : 
                 result.type === "legal_warning" ? "negative" : "neutral",
      agreedPaymentDate: result.paymentDeadline ?? null,
    }, {
      onSuccess: async (savedLog: any) => {
        // Trigger auto-learning cycle after call ends
        try {
          await apiRequest("POST", `/api/learning/auto-evaluate/${savedLog.id}`, {});
          console.log("Auto-learning cycle triggered for call", savedLog.id);
        } catch (err) {
          console.error("Auto-learning failed:", err);
        }
      }
    });
    
    // Create payment promise if applicable
    if (result.type === "payment_promise" && result.paymentDeadline) {
      try {
        await apiRequest("POST", "/api/payment-promises", {
          customerId,
          promisedAmount: customer?.debtAmount || "0",
          promisedDate: result.paymentDeadline.toISOString(),
          status: "pending",
          notes: `تعهد پرداخت در تماس تلفنی - مدت ${Math.ceil((result.paymentDeadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24))} روز`
        });
        
        // Update customer status
        await apiRequest("PATCH", `/api/customers/${customerId}`, {
          status: "promised_to_pay",
          suggestedNextCallDate: result.paymentDeadline.toISOString(),
          nextCallReasoning: "پیگیری وعده پرداخت"
        });
        
        queryClient.invalidateQueries({ queryKey: ['/api/customers', customerId] });
        queryClient.invalidateQueries({ queryKey: ['/api/payment-promises', customerId] });
      } catch (err) {
        console.error("Failed to save payment promise:", err);
      }
    }
    
    // Handle legal warning status update
    if (result.type === "legal_warning") {
      try {
        await apiRequest("PATCH", `/api/customers/${customerId}`, {
          status: "legal_action_pending",
          conversationTone: "legal_warning",
          suggestedNextCallDate: result.legalDeadline?.toISOString(),
          nextCallReasoning: "پیگیری اقدام قانونی"
        });
        queryClient.invalidateQueries({ queryKey: ['/api/customers', customerId] });
      } catch (err) {
        console.error("Failed to update customer status:", err);
      }
    }
  };

  const lastAiUtteranceRef = useRef<string>('');
  
  // Interruption detection: if customer speaks while AI is talking, DON'T stop - track it
  // transcript is cleared before AI starts speaking, so any new transcript = genuine interruption
  // Also filter out echo of AI's own speech to prevent false detection
  // Only trigger when isListening is true (recognition is active)
  useEffect(() => {
    if (isSpeaking && isListening && callStatus === "active") {
      const newText = (transcript || '').trim();
      if (newText && newText.length > 3 && newText !== pendingInterruptTextRef.current) {
        // Filter out echo: if the new text matches part of the AI's current utterance, ignore it
        const aiText = lastAiUtteranceRef.current;
        if (aiText && aiText.includes(newText)) {
          console.log('[INTERRUPTION] Ignoring echo of AI speech:', newText.substring(0, 30));
          return;
        }
        // Also check if AI text starts similarly (partial echo)
        const normalizedNew = newText.replace(/\s+/g, ' ');
        const normalizedAi = aiText.replace(/\s+/g, ' ');
        const newChars = normalizedNew.split('');
        const similarity = normalizedAi.length > 0 ? 
          newChars.filter((c: string, i: number) => normalizedAi[i] === c).length / Math.max(normalizedNew.length, 1) : 0;
        if (similarity > 0.5) {
          console.log('[INTERRUPTION] Ignoring likely echo (similarity:', (similarity * 100).toFixed(0), '%)');
          return;
        }
        
        console.log('[INTERRUPTION] Customer trying to interrupt, AI continues speaking:', newText);
        if (!interruptedDuringSpeechRef.current) {
          interruptionCountRef.current += 1;
        }
        interruptedDuringSpeechRef.current = true;
        pendingInterruptTextRef.current = newText;
      }
    }
  }, [transcript, isSpeaking, callStatus]);

  // Track transcript changes - store the current utterance
  useEffect(() => {
    if (transcript && !isProcessingRef.current && !isSpeaking && isListening) {
      if (transcript !== currentUtterance) {
        setCurrentUtterance(transcript);
        console.log('Utterance updated:', transcript);
      }
    }
  }, [transcript, isSpeaking, isListening, currentUtterance]);

  const NO_RESPONSE_PROMPTS = [
    'الو؟ صدای من رو می‌شنوید؟',
    'الو؟ هستید؟ صداتون قطع شد.',
    'ببخشید، صدای من رو دارید؟ می‌خواستم مطمئن بشم ارتباطمون برقراره.',
  ];

  useEffect(() => {
    if (noResponseTimerRef.current) {
      clearTimeout(noResponseTimerRef.current);
      noResponseTimerRef.current = null;
    }

    if (callStatus !== 'active' || isSpeaking || isProcessingRef.current || chatMutation.isPending) return;

    if (isListening && !currentUtterance && !interimTranscript) {
      noResponseTimerRef.current = setTimeout(() => {
        if (isProcessingRef.current || isSpeaking || currentUtterance) return;
        
        const count = noResponseCountRef.current;
        if (count >= 3) {
          const endMsg = 'متأسفانه صدایی از شما نمیاد. در صورت تمایل دوباره تماس بگیرید. خداحافظ.';
          setMessages(prev => [...prev, { role: 'assistant', content: endMsg, timestamp: new Date() }]);
          stopListening();
          clearTranscript();
          speak(endMsg, () => {
            endCall();
          }, 'sad' as any, selectedVoiceId || undefined);
          return;
        }

        noResponseCountRef.current = count + 1;
        const prompt = NO_RESPONSE_PROMPTS[count] || NO_RESPONSE_PROMPTS[0];
        console.log(`[NoResponse] No response for 10s, attempt ${count + 1}: "${prompt}"`);
        
        setMessages(prev => [...prev, { role: 'assistant', content: prompt, timestamp: new Date() }]);
        stopListening();
        clearTranscript();
        speak(prompt, () => {
          isProcessingRef.current = false;
          setCurrentUtterance('');
          setTimeout(() => startListening(), 100);
        }, 'calm' as any, selectedVoiceId || undefined);
      }, 10000);
    }

    return () => {
      if (noResponseTimerRef.current) {
        clearTimeout(noResponseTimerRef.current);
      }
    };
  }, [isListening, isSpeaking, currentUtterance, interimTranscript, callStatus, chatMutation.isPending]);

  useEffect(() => {
    if (currentUtterance || interimTranscript) {
      noResponseCountRef.current = 0;
    }
  }, [currentUtterance, interimTranscript]);

  // Send message when user stops speaking (silence detection via interimTranscript becoming empty)
  useEffect(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    if (isSpeaking || isProcessingRef.current || chatMutation.isPending) return;
    
    if (currentUtterance && !interimTranscript && isListening) {
      console.log('Silence detected, waiting before processing...');
      silenceTimerRef.current = setTimeout(() => {
        if (currentUtterance && !isProcessingRef.current && !isSpeaking) {
          const interrupted = wasInterrupted;
          const interruptCount = interruptionCountRef.current;
          console.log('Processing user response:', currentUtterance, interrupted ? '[INTERRUPTED]' : '');
          isProcessingRef.current = true;
          stopListening();
          const utteranceToSend = currentUtterance;
          setCurrentUtterance('');
          setWasInterrupted(false);
          handleUserResponse(utteranceToSend, interrupted, interruptCount);
        }
      }, 600);
    }

    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, [currentUtterance, interimTranscript, isSpeaking, isListening, chatMutation.isPending, stopListening, wasInterrupted]);

  const GOODBYE_PATTERNS = /خداحافظ|خدانگهدار|خدا نگهدار|بای|بای بای|به سلامت|خدا حافظ|روز خوش|شب بخیر|مراقب خودت باش|فعلا|فعلاً|می‌بینمت|خدافظ|bye|goodbye/i;

  const detectGoodbye = (text: string): boolean => {
    return GOODBYE_PATTERNS.test(text);
  };

  const handleUserResponse = async (userText: string, interrupted: boolean = false, interruptCount: number = 0) => {
    if (!userText.trim()) return;

    const newMessages = [...messages, { role: "user" as const, content: userText, timestamp: new Date() }];
    setMessages(newMessages);

    const customerSaidGoodbye = detectGoodbye(userText);

    try {
      const result = await chatMutation.mutateAsync({
        mode: "call",
        customerId,
        message: userText,
        context: newMessages.map(m => ({ role: m.role, content: m.content })),
        tone: conversationStyle,
        interrupted,
        interruptionCount: interruptCount
      });

      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: result.response, 
        timestamp: new Date() 
      }]);

      const aiSaidGoodbye = detectGoodbye(result.response);
      const shouldEndCall = customerSaidGoodbye || aiSaidGoodbye || result.action === "end_call";

      if (shouldEndCall) {
        console.log(`[GOODBYE] Detected farewell - customer: ${customerSaidGoodbye}, AI: ${aiSaidGoodbye}, action: ${result.action}`);
      }

      const recommendedTone = (result as any).recommendedTone || (result as any).humanEmotion?.policy?.agentTone;
      if (recommendedTone) {
        const toneMap: Record<string, typeof conversationStyle> = {
          'friendly': 'friendly',
          'empathetic': 'empathetic',
          'concerned': 'empathetic',
          'reassuring': 'empathetic',
          'disappointed': 'empathetic',
          'formal': 'firm',
          'firm': 'firm',
          'warning': 'legal_warning',
          'legal_warning': 'legal_warning',
          'urgent': 'legal_warning',
        };
        const mappedTone = toneMap[recommendedTone];
        if (mappedTone && mappedTone !== conversationStyle) {
          console.log(`[TONE SHIFT] Auto-adapting: ${conversationStyle} → ${mappedTone} (recommended: ${recommendedTone})`);
          setConversationStyle(mappedTone);
          toast({
            title: 'تغییر لحن خودکار',
            description: `لحن مکالمه به "${CONVERSATION_STYLES.find(s => s.id === mappedTone)?.label}" تغییر کرد`,
          });
        }
      }

      const speakerEmotion = (result as any).emotionTag || conversationStyle || 'friendly';
      const messageCount = newMessages.length;
      const stage = messageCount < 2 ? 'opening' : messageCount < 4 ? 'rapport' : 'negotiation';
      
      interruptedDuringSpeechRef.current = false;
      pendingInterruptTextRef.current = '';
      clearTranscript();
      lastAiUtteranceRef.current = result.response;
      
      speak(result.response, () => {
        const hadInterruption = interruptedDuringSpeechRef.current;
        const interruptText = pendingInterruptTextRef.current;
        interruptedDuringSpeechRef.current = false;
        pendingInterruptTextRef.current = '';
        
        if (shouldEndCall) {
          isProcessingRef.current = false;
          setTimeout(() => endCall(), 1000);
          return;
        }
        
        if (hadInterruption && interruptText) {
          const intCount = interruptionCountRef.current;
          console.log(`[INTERRUPTION] AI finished speaking, customer had interrupted: "${interruptText}"`);
          
          const INTERRUPT_RESPONSES = [
            'ببخشید، اجازه بدید صحبتم رو تموم کنم.',
            'یه لحظه اجازه بدید، الان جوابتون رو میدم.',
            'بله، الان بهتون میرسم.',
          ];
          const ackMsg = intCount <= 1 ? INTERRUPT_RESPONSES[2] : intCount <= 3 ? INTERRUPT_RESPONSES[0] : INTERRUPT_RESPONSES[1];
          
          setMessages(prev => [...prev, 
            { role: 'assistant', content: ackMsg, timestamp: new Date() }
          ]);
          
          stopListening();
          clearTranscript();
          speak(ackMsg, () => {
            isProcessingRef.current = false;
            setCurrentUtterance('');
            setWasInterrupted(true);
            handleUserResponse(interruptText, true, intCount);
          }, 'firm' as any, selectedVoiceId || undefined);
        } else {
          isProcessingRef.current = false;
          setCurrentUtterance('');
          setTimeout(() => startListening(), 100);
        }
      }, speakerEmotion as any, selectedVoiceId || undefined, userText, newMessages.map(m => ({ role: m.role, content: m.content })), stage);

    } catch (err) {
      console.error("Chat error", err);
      isProcessingRef.current = false;
      startListening();
    }
  };

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  
  // Cleanup duration interval on unmount
  useEffect(() => {
    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    };
  }, []);

  if (isLoadingCustomer) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  if (!customer) return <div className="p-8 text-center">Customer not found</div>;

  return (
    <div className="min-h-screen gradient-dark text-white flex flex-col md:flex-row overflow-hidden" dir="rtl">
      {/* Right Panel (RTL): Customer Info */}
      <div className="w-full md:w-80 lg:w-96 bg-[hsl(224_50%_10%)] border-l border-gray-800 p-6 flex flex-col">
        <Link href="/" className="inline-flex items-center text-gray-400 hover:text-white mb-6 transition-colors text-sm">
          <ArrowLeft size={14} className="ml-2 rotate-180" /> بازگشت به داشبورد
        </Link>
        
        {/* Customer Profile */}
        <div className="mb-6 text-center">
          <div className="w-20 h-20 rounded-full gradient-primary glow-primary flex items-center justify-center text-2xl font-bold mx-auto mb-3">
            {customer.name.charAt(0)}
          </div>
          <h1 className="text-xl font-bold">{customer.name}</h1>
          <p className="text-gray-400 text-sm mt-1 font-mono" dir="ltr">{customer.phoneNumber}</p>
        </div>

        {/* Call Timer */}
        {callStatus === "active" && (
          <div className="mb-6 text-center">
            <div className="inline-flex items-center gap-2 bg-red-500/20 border border-red-500/30 rounded-full px-4 py-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="font-mono text-lg">{formatDuration(callDuration)}</span>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="glass p-4 rounded-xl">
            <p className="text-xs text-gray-400 mb-1">مبلغ بدهی</p>
            <p className="text-lg font-bold text-white">
              {Number(customer.debtAmount).toLocaleString('fa-IR')}
            </p>
            <p className="text-xs text-gray-500">تومان</p>
          </div>
          <div className="glass p-4 rounded-xl">
            <p className="text-xs text-gray-400 mb-1">سطح ریسک</p>
            <div className="flex items-center gap-2">
              <Activity size={16} className={customer.riskScore! > 70 ? "text-red-400" : customer.riskScore! > 40 ? "text-yellow-400" : "text-green-400"} />
              <span className="text-lg font-bold">{customer.riskScore ?? 0}%</span>
            </div>
          </div>
        </div>

        {/* Call History */}
        <div className="flex-1 overflow-y-auto">
          <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center gap-2">
            <FileText size={14} /> تاریخچه تماس‌ها
          </h3>
          <div className="space-y-2">
            {logs?.length === 0 && <p className="text-sm text-gray-500">تماسی ثبت نشده</p>}
            {logs?.slice(0, 5).map((log) => (
              <div key={log.id} className="text-sm p-3 glass-dark rounded-lg">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{new Date(log.createdAt!).toLocaleDateString('fa-IR')}</span>
                  <Badge variant={log.sentiment === "positive" ? "default" : log.sentiment === "negative" ? "destructive" : "secondary"} className="text-xs">
                    {log.sentiment === "positive" ? "مثبت" : log.sentiment === "negative" ? "منفی" : "خنثی"}
                  </Badge>
                </div>
                <p className="text-gray-300 text-xs line-clamp-2">{log.summary || "بدون خلاصه"}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Left Panel (RTL): Active Call Interface */}
      <div className="flex-1 flex flex-col relative">
        
        {/* Visualizer Area */}
        <div className="flex-1 flex items-center justify-center relative">
          {callStatus === "idle" && (
            <div className="text-center">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-36 h-36 rounded-full glass border-2 border-gray-700 flex items-center justify-center mx-auto mb-8"
              >
                <User size={56} className="text-gray-500" />
              </motion.div>
              <h2 className="text-2xl font-bold mb-3">آماده شروع تماس</h2>
              <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">
                با کلیک روی دکمه، دنو (هوش مصنوعی) تماس را آغاز می‌کند
              </p>
              
              {/* Voice Selection */}
              <div className="mb-6 w-full max-w-md mx-auto">
                <div className="glass rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3 justify-center">
                    <Volume2 size={16} className="text-primary" />
                    <span className="text-sm font-medium text-gray-300">انتخاب صدا (ElevenLabs)</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-3 text-center">
                    تمام صداها با مدل چندزبانه V3 از فارسی پشتیبانی می‌کنند
                  </p>
                  
                  <div className="flex items-center justify-center gap-2 mb-3">
                    {(['all', 'female', 'male'] as const).map(g => (
                      <Button
                        key={g}
                        size="sm"
                        variant={genderFilter === g ? "default" : "outline"}
                        onClick={() => handleGenderFilter(g)}
                        data-testid={`button-gender-${g}`}
                      >
                        {g === 'all' ? 'همه' : g === 'female' ? 'زن' : 'مرد'}
                      </Button>
                    ))}
                  </div>
                  
                  {isLoadingVoices ? (
                    <div className="flex items-center justify-center py-2">
                      <Loader2 size={16} className="animate-spin text-gray-400" />
                      <span className="text-xs text-gray-400 mr-2">بارگذاری صداها...</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Select
                        value={selectedVoiceId}
                        onValueChange={setSelectedVoiceId}
                      >
                        <SelectTrigger className="bg-gray-800/60 border-gray-700 text-white" data-testid="select-voice">
                          <SelectValue placeholder="انتخاب صدا..." />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-700 max-h-60">
                          {filteredVoices.map(v => (
                            <SelectItem 
                              key={v.id} 
                              value={v.id}
                              className="text-white"
                              data-testid={`voice-option-${v.id}`}
                            >
                              <span>{v.name}</span>
                              <span className="text-xs text-gray-400 mr-2">
                                ({v.gender === 'female' ? 'زن' : v.gender === 'male' ? 'مرد' : v.gender})
                                {v.accent && v.accent !== 'unknown' ? ` - ${v.accent}` : ''}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      {selectedVoiceId && (
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => playVoicePreview(selectedVoiceId)}
                          disabled={isPreviewPlaying}
                          data-testid="button-preview-voice"
                        >
                          {isPreviewPlaying ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Play size={16} />
                          )}
                        </Button>
                      )}
                    </div>
                  )}
                  
                  {selectedVoice && (
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      {selectedVoice.name} - {selectedVoice.description || selectedVoice.category}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Conversation Style Selector */}
              <div className="mb-6 w-full max-w-md mx-auto">
                <div className="glass rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3 justify-center">
                    <Activity size={16} className="text-primary" />
                    <span className="text-sm font-medium text-gray-300">سبک مکالمه (تگ‌های احساسی)</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-3 text-center">
                    براساس شخصیت مشتری، نوع لحن و احساس صدا را انتخاب کنید
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {CONVERSATION_STYLES.map(style => {
                      const Icon = style.icon;
                      const isActive = conversationStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          onClick={() => setConversationStyle(style.id)}
                          className={clsx(
                            "flex items-center gap-2 p-3 rounded-lg border transition-all text-right",
                            isActive 
                              ? style.bgActive + " border-opacity-100"
                              : "border-gray-700/50 bg-gray-800/30 hover:bg-gray-800/60"
                          )}
                          data-testid={`button-style-${style.id}`}
                        >
                          <Icon size={18} className={clsx(isActive ? style.color : "text-gray-500")} />
                          <div className="flex-1 min-w-0">
                            <p className={clsx("text-sm font-medium", isActive ? "text-white" : "text-gray-400")}>
                              {style.label}
                            </p>
                            <p className="text-xs text-gray-500 truncate">{style.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Persona Toggle */}
              <div className="mb-6">
                <Button
                  onClick={togglePersona}
                  disabled={isLoadingPersona}
                  variant={persona === "anne_shirley" ? "default" : "outline"}
                  className={clsx(
                    "gap-2 transition-all",
                    persona === "anne_shirley" && "bg-pink-600"
                  )}
                  data-testid="button-toggle-persona"
                >
                  <Sparkles size={16} />
                  {isLoadingPersona ? "..." : persona === "anne_shirley" ? "پرسونای آنشرلی فعال" : "پرسونای پیش‌فرض"}
                </Button>
                <p className="text-xs text-gray-500 mt-2">
                  {persona === "anne_shirley" ? "سبک نرم، شاعرانه و مهربان" : "سبک کارشناس بانک"}
                </p>
              </div>
              
              <Button 
                onClick={startCall}
                className="px-8 py-6 text-lg rounded-full gradient-success glow-success text-white transition-all hover:scale-105"
                data-testid="button-start-call"
              >
                شروع تماس هوشمند
              </Button>
            </div>
          )}

          {callStatus === "active" && (
            <div className="text-center relative z-10">
              <motion.div 
                animate={{ 
                  scale: isSpeaking ? [1, 1.08, 1] : 1,
                }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className={clsx(
                  "w-44 h-44 rounded-full flex items-center justify-center mx-auto mb-8 border-4 transition-all duration-500",
                  isListening ? "listening-pulse border-red-500 bg-red-500/10" : 
                  isSpeaking ? "speaking-wave border-primary bg-primary/10" :
                  "border-gray-600 bg-gray-800/50"
                )}
              >
                {isListening ? (
                  <Mic size={56} className="text-red-500" />
                ) : isSpeaking ? (
                  <Activity size={56} className="text-primary" />
                ) : chatMutation.isPending ? (
                  <Loader2 size={56} className="text-gray-400 animate-spin" />
                ) : (
                  <User size={56} className="text-gray-400" />
                )}
              </motion.div>
              
              <h2 className="text-2xl font-bold mb-2">
                {isListening ? "در حال گوش دادن..." : 
                 isSpeaking ? "دنو صحبت می‌کند..." : 
                 chatMutation.isPending ? "در حال پردازش..." : "آماده"}
              </h2>
              {(selectedVoice || conversationStyle) && (
                <div className="flex items-center justify-center gap-3 mb-3">
                  {selectedVoice && (
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Volume2 size={12} />
                      صدا: {selectedVoice.name}
                    </span>
                  )}
                  {conversationStyle && (
                    <Badge variant="secondary" className="text-xs" data-testid="badge-active-style">
                      {CONVERSATION_STYLES.find(s => s.id === conversationStyle)?.label || conversationStyle}
                    </Badge>
                  )}
                </div>
              )}
              
              <div className="glass rounded-xl p-4 max-w-md mx-auto min-h-16">
                <p className="text-gray-300 text-sm">
                  {displayTranscript || interimTranscript || (isSpeaking ? "..." : "منتظر صحبت شما...")}
                </p>
              </div>
              
              {speechError && (
                <p className="text-red-400 text-sm mt-3">{speechError}</p>
              )}
            </div>
          )}

          {callStatus === "ended" && (
            <div className="text-center max-w-lg mx-auto px-4" dir="rtl">
              {/* Call Result Summary */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-6"
              >
                {callResult?.type === "payment_promise" ? (
                  <div className="w-24 h-24 rounded-full gradient-success glow-success flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={40} className="text-white" />
                  </div>
                ) : callResult?.type === "legal_warning" ? (
                  <div className="w-24 h-24 rounded-full gradient-warning glow-warning flex items-center justify-center mx-auto mb-4">
                    <Scale size={40} className="text-white" />
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-4">
                    <PhoneOff size={32} className="text-gray-400" />
                  </div>
                )}
                
                <h2 className="text-2xl font-bold mb-2">
                  {callResult?.type === "payment_promise" ? "تعهد پرداخت ثبت شد" :
                   callResult?.type === "legal_warning" ? "هشدار قانونی ثبت شد" :
                   "تماس پایان یافت"}
                </h2>
                
                <p className="text-gray-400 text-sm mb-6">{callResult?.summary}</p>
                
                {/* Result Details Cards */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <Card className="bg-gray-800/80 border-gray-700">
                    <CardContent className="p-4 text-center">
                      <Clock size={20} className="mx-auto mb-2 text-primary" />
                      <p className="text-xs text-gray-400 mb-1">مدت تماس</p>
                      <p className="text-lg font-bold">{formatDuration(callDuration)}</p>
                    </CardContent>
                  </Card>
                  
                  {callResult?.type === "payment_promise" && callResult.paymentDeadline && (
                    <Card className="bg-gray-800/80 border-gray-700">
                      <CardContent className="p-4 text-center">
                        <Calendar size={20} className="mx-auto mb-2 text-green-400" />
                        <p className="text-xs text-gray-400 mb-1">مهلت پرداخت</p>
                        <p className="text-lg font-bold">
                          {new Date(callResult.paymentDeadline).toLocaleDateString('fa-IR')}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                  
                  {callResult?.type === "legal_warning" && callResult.legalDeadline && (
                    <Card className="bg-gray-800/80 border-gray-700">
                      <CardContent className="p-4 text-center">
                        <AlertTriangle size={20} className="mx-auto mb-2 text-orange-400" />
                        <p className="text-xs text-gray-400 mb-1">اقدام قانونی</p>
                        <p className="text-lg font-bold">
                          {new Date(callResult.legalDeadline).toLocaleDateString('fa-IR')}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                  
                  {callResult?.type === "payment_promise" && (
                    <Card className="bg-gray-800/80 border-gray-700 col-span-2">
                      <CardContent className="p-4 text-center">
                        <Banknote size={20} className="mx-auto mb-2 text-green-400" />
                        <p className="text-xs text-gray-400 mb-1">مبلغ تعهد شده</p>
                        <p className="text-xl font-bold text-green-400">
                          {Number(customer?.debtAmount || 0).toLocaleString('fa-IR')} تومان
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
                
                {/* Status Badge */}
                <div className="mb-6">
                  <Badge 
                    variant={callResult?.type === "payment_promise" ? "default" : 
                             callResult?.type === "legal_warning" ? "destructive" : "secondary"}
                    className="text-sm px-4 py-1"
                  >
                    {callResult?.type === "payment_promise" ? "وضعیت: در انتظار پرداخت" :
                     callResult?.type === "legal_warning" ? "وضعیت: اقدام قانونی" :
                     "وضعیت: نیاز به پیگیری"}
                  </Badge>
                </div>
              </motion.div>
              
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={() => window.location.reload()}>
                  تماس جدید
                </Button>
                <Link href={`/customer/${customerId}`}>
                  <Button>مشاهده پروفایل</Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Live Transcript / Controls */}
        <div className="h-1/3 glass-dark border-t border-gray-700/50 p-4 flex flex-col">
          <h3 className="text-xs text-gray-400 mb-3 flex items-center gap-2">
            <FileText size={12} /> متن مکالمه
          </h3>
          <div className="flex-1 overflow-y-auto space-y-3 pl-2 mb-4">
             {messages.map((msg, idx) => (
               <motion.div 
                 key={idx}
                 initial={{ opacity: 0, y: 10 }}
                 animate={{ opacity: 1, y: 0 }}
                 className={clsx(
                   "p-3 rounded-xl max-w-[85%]",
                   msg.role === "assistant" 
                     ? "bg-primary/20 border border-primary/30 mr-auto" 
                     : "bg-gray-700/50 border border-gray-600 ml-auto"
                 )}
               >
                 <p className="text-xs text-gray-400 mb-1">
                   {msg.role === "assistant" ? "دنو (AI)" : "مشتری"}
                 </p>
                 <p className="text-sm">{msg.content}</p>
               </motion.div>
             ))}
             <div ref={messagesEndRef} />
          </div>

          <div className="flex items-center justify-between border-t border-gray-700/50 pt-3">
             <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className={clsx(
                  "w-2 h-2 rounded-full",
                  isListening ? "bg-red-500 animate-pulse" : 
                  isSpeaking ? "bg-primary animate-pulse" : "bg-gray-600"
                )} />
                {!isSupported ? "مرورگر پشتیبانی نمی‌کند" : 
                 isListening ? "میکروفون فعال" : 
                 isSpeaking ? "در حال صحبت" : "میکروفون غیرفعال"}
             </div>
             {callStatus === "active" && (
               <div className="flex gap-3">
                 <Button 
                   variant={isListening ? "destructive" : "secondary"}
                   size="icon"
                   className="rounded-full"
                   onClick={isListening ? stopListening : startListening}
                   data-testid="button-toggle-mic"
                 >
                   {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                 </Button>
                 <Button 
                   variant="destructive" 
                   className="rounded-full" 
                   onClick={endCall}
                   data-testid="button-end-call"
                 >
                   <PhoneOff size={16} className="ml-2" /> پایان تماس
                 </Button>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
