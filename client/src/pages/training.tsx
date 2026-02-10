import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Mic, MicOff, Send, Save, Trash2, GraduationCap, MessageSquare, Settings, Volume2, VolumeX, Play, Square, RefreshCw, CheckCircle, XCircle, Headphones, Sparkles, Brain, ArrowLeft, ArrowRight } from "lucide-react";
import type { TrainingPreset } from "@shared/schema";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  audioUrl?: string;
}

interface PronunciationCorrection {
  wrong: string;
  correct: string;
  example: string;
}

interface TrainingTurn {
  id: number;
  sessionId: number;
  turnIndex: number;
  stage: string;
  aiSentence: string;
  aiSentenceOriginal?: string;
  operatorFeedback?: string;
  correctedSentence?: string;
  isApproved: boolean;
  needsRetry: boolean;
  retryCount: number;
}

interface TrainingSession {
  id: number;
  status: string;
  currentStage: number;
  totalSentences: number;
  completedSentences: number;
  pronunciationCorrections: number;
  structureCorrections: number;
  learningProgress: number;
  customerName: string;
  debtAmount: string;
  dialect: string;
}

interface StageInfo {
  stage: string;
  name: string;
  prompt: string;
}

function StepByStepTraining({ speakText }: { speakText: (text: string) => Promise<void> }) {
  const { toast } = useToast();
  const [session, setSession] = useState<TrainingSession | null>(null);
  const [currentTurn, setCurrentTurn] = useState<TrainingTurn | null>(null);
  const [stageInfo, setStageInfo] = useState<StageInfo | null>(null);
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  
  // Correction inputs
  const [pronunciationInput, setPronunciationInput] = useState({ original: "", corrected: "", hint: "" });
  const [structureInput, setStructureInput] = useState({ original: "", corrected: "", reason: "" });
  const [feedback, setFeedback] = useState("");
  const [correctedSentence, setCorrectedSentence] = useState("");
  
  // Pending corrections for current turn
  const [pendingPronunciations, setPendingPronunciations] = useState<Array<{ original: string; corrected: string; hint: string }>>([]);
  const [pendingStructures, setPendingStructures] = useState<Array<{ original: string; corrected: string; reason: string }>>([]);
  
  // Start new session
  const startSession = async () => {
    setIsLoading(true);
    try {
      const response = await apiRequest('POST', '/api/training-sessions', {
        customerName: "آقای احمدی",
        debtAmount: "۵ میلیون تومان",
        dialect: "tehrani",
      });
      const newSession = await response.json();
      setSession(newSession);
      setIsCompleted(false);
      await getNextSentence(newSession.id);
    } catch (error) {
      toast({ title: "خطا", description: "شروع جلسه ممکن نشد", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Get next sentence
  const getNextSentence = async (sessionId: number) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/training-sessions/${sessionId}/next`);
      const data = await response.json();
      
      if (data.completed) {
        setIsCompleted(true);
        setCurrentTurn(null);
        toast({ title: "تبریک!", description: "آموزش کامل شد" });
      } else {
        setCurrentTurn(data.turn);
        setStageInfo(data.stageInfo);
        setProgress(data.progress);
        setCorrectedSentence(data.turn.aiSentence);
        setPendingPronunciations([]);
        setPendingStructures([]);
        setFeedback("");
      }
    } catch (error) {
      toast({ title: "خطا", description: "دریافت جمله ممکن نشد", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Add pronunciation correction
  const addPronunciationCorrection = () => {
    if (!pronunciationInput.original || !pronunciationInput.corrected) return;
    setPendingPronunciations(prev => [...prev, { ...pronunciationInput }]);
    setPronunciationInput({ original: "", corrected: "", hint: "" });
  };
  
  // Add structure correction
  const addStructureCorrection = () => {
    if (!structureInput.original || !structureInput.corrected) return;
    setPendingStructures(prev => [...prev, { ...structureInput }]);
    setStructureInput({ original: "", corrected: "", reason: "" });
  };
  
  // Submit feedback and approve
  const submitFeedback = async (approved: boolean, retry: boolean = false) => {
    if (!session || !currentTurn) return;
    setIsLoading(true);
    
    try {
      const response = await apiRequest('POST', `/api/training-sessions/${session.id}/feedback`, {
        turnId: currentTurn.id,
        feedback,
        correctedSentence: correctedSentence !== currentTurn.aiSentence ? correctedSentence : undefined,
        pronunciationCorrections: pendingPronunciations,
        structureCorrections: pendingStructures,
        approved,
        retry,
      });
      const result = await response.json();
      
      if (retry) {
        await regenerateSentence();
      } else if (approved) {
        await getNextSentence(session.id);
        toast({ title: "ذخیره شد", description: result.message });
      } else {
        toast({ title: "ذخیره شد", description: "اصلاحات ثبت شد" });
      }
    } catch (error) {
      toast({ title: "خطا", description: "ارسال بازخورد ممکن نشد", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Regenerate sentence with corrections
  const regenerateSentence = async () => {
    if (!session || !currentTurn) return;
    setIsLoading(true);
    
    try {
      const response = await apiRequest('POST', `/api/training-sessions/${session.id}/regenerate`, {
        turnId: currentTurn.id,
      });
      const data = await response.json();
      setCurrentTurn(data.turn);
      setCorrectedSentence(data.turn.aiSentence);
      toast({ title: "تولید مجدد", description: "جمله با اعمال اصلاحات تولید شد" });
    } catch (error) {
      toast({ title: "خطا", description: "تولید مجدد ممکن نشد", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="space-y-6">
      {!session ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap size={20} />
              شروع آموزش گام‌به‌گام
            </CardTitle>
            <CardDescription>
              هوش مصنوعی جملات را یکی یکی می‌گوید و شما تلفظ و ساختار را اصلاح می‌کنید
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={startSession} disabled={isLoading} data-testid="button-start-session">
              {isLoading ? "در حال شروع..." : "شروع آموزش جدید"}
            </Button>
          </CardContent>
        </Card>
      ) : isCompleted ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle size={20} />
              آموزش کامل شد!
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>تعداد اصلاحات تلفظ: {session.pronunciationCorrections}</p>
            <p>تعداد اصلاحات ساختار: {session.structureCorrections}</p>
            <Button onClick={startSession} data-testid="button-restart-session">
              شروع آموزش جدید
            </Button>
          </CardContent>
        </Card>
      ) : currentTurn && stageInfo ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    مرحله {(session.currentStage || 0) + 1} از {session.totalSentences}: {stageInfo.name}
                  </CardTitle>
                  <Badge variant="outline">{progress}%</Badge>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mt-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all" 
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm text-muted-foreground">جمله هوش مصنوعی:</Label>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => speakText(currentTurn.aiSentence)}
                      data-testid="button-speak-ai-sentence"
                    >
                      <Volume2 size={16} className="ml-1" />
                      بشنو
                    </Button>
                  </div>
                  <p className="text-lg font-medium" dir="rtl" data-testid="text-ai-sentence">
                    {currentTurn.aiSentence}
                  </p>
                </div>
                
                <div className="space-y-2">
                  <Label>جمله اصلاح شده (اختیاری):</Label>
                  <Textarea
                    value={correctedSentence}
                    onChange={(e) => setCorrectedSentence(e.target.value)}
                    placeholder="اگه جمله نیاز به اصلاح داره، اینجا بنویس..."
                    className="resize-none"
                    dir="rtl"
                    data-testid="input-corrected-sentence"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>بازخورد کلی (اختیاری):</Label>
                  <Textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="توضیحات اضافه..."
                    className="resize-none"
                    dir="rtl"
                    data-testid="input-feedback"
                  />
                </div>
                
                <div className="flex gap-2 flex-wrap">
                  <Button 
                    onClick={() => submitFeedback(true)} 
                    disabled={isLoading}
                    data-testid="button-approve"
                  >
                    <CheckCircle size={16} className="ml-1" />
                    تایید و بعدی
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => submitFeedback(false, true)} 
                    disabled={isLoading}
                    data-testid="button-retry"
                  >
                    <RefreshCw size={16} className="ml-1" />
                    تولید مجدد
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">اصلاح تلفظ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Input
                    placeholder="کلمه غلط"
                    value={pronunciationInput.original}
                    onChange={(e) => setPronunciationInput(prev => ({ ...prev, original: e.target.value }))}
                    dir="rtl"
                    data-testid="input-pronunciation-original"
                  />
                  <Input
                    placeholder="تلفظ صحیح"
                    value={pronunciationInput.corrected}
                    onChange={(e) => setPronunciationInput(prev => ({ ...prev, corrected: e.target.value }))}
                    dir="rtl"
                    data-testid="input-pronunciation-corrected"
                  />
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-full"
                    onClick={addPronunciationCorrection}
                    data-testid="button-add-pronunciation"
                  >
                    افزودن اصلاح تلفظ
                  </Button>
                </div>
                {pendingPronunciations.length > 0 && (
                  <div className="space-y-1">
                    {pendingPronunciations.map((p, i) => (
                      <div key={i} className="text-xs p-2 bg-muted rounded flex items-center gap-2">
                        <span className="line-through text-destructive">{p.original}</span>
                        <ArrowRight size={12} />
                        <span className="text-green-600">{p.corrected}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">اصلاح ساختار</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Input
                    placeholder="عبارت اشتباه"
                    value={structureInput.original}
                    onChange={(e) => setStructureInput(prev => ({ ...prev, original: e.target.value }))}
                    dir="rtl"
                    data-testid="input-structure-original"
                  />
                  <Input
                    placeholder="عبارت صحیح"
                    value={structureInput.corrected}
                    onChange={(e) => setStructureInput(prev => ({ ...prev, corrected: e.target.value }))}
                    dir="rtl"
                    data-testid="input-structure-corrected"
                  />
                  <Input
                    placeholder="دلیل اصلاح (اختیاری)"
                    value={structureInput.reason}
                    onChange={(e) => setStructureInput(prev => ({ ...prev, reason: e.target.value }))}
                    dir="rtl"
                    data-testid="input-structure-reason"
                  />
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-full"
                    onClick={addStructureCorrection}
                    data-testid="button-add-structure"
                  >
                    افزودن اصلاح ساختار
                  </Button>
                </div>
                {pendingStructures.length > 0 && (
                  <div className="space-y-1">
                    {pendingStructures.map((s, i) => (
                      <div key={i} className="text-xs p-2 bg-muted rounded">
                        <div className="flex items-center gap-2">
                          <span className="line-through text-destructive">{s.original}</span>
                          <ArrowRight size={12} />
                          <span className="text-green-600">{s.corrected}</span>
                        </div>
                        {s.reason && <p className="text-muted-foreground mt-1">{s.reason}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-muted-foreground">در حال بارگذاری...</p>
        </div>
      )}
    </div>
  );
}

export default function Training() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const [dialectNotes, setDialectNotes] = useState("");
  const [styleNotes, setStyleNotes] = useState("");
  const [sampleName, setSampleName] = useState("آقای تست");
  const [sampleDebt, setSampleDebt] = useState("۵ میلیون تومان");
  const [presetTitle, setPresetTitle] = useState("");
  const [selectedDialect, setSelectedDialect] = useState("tehran");
  const [selectedStyle, setSelectedStyle] = useState("standard");
  
  const [pronunciationMode, setPronunciationMode] = useState(false);
  const [currentCorrection, setCurrentCorrection] = useState<PronunciationCorrection | null>(null);
  const [customCorrections, setCustomCorrections] = useState<PronunciationCorrection[]>([]);
  const [wrongWord, setWrongWord] = useState("");
  const [correctWord, setCorrectWord] = useState("");
  const [exampleSentence, setExampleSentence] = useState("");
  
  // Operator teaching mode states
  const [teachingMode, setTeachingMode] = useState<"listen" | "speak" | "done">("listen");
  const [currentTeachingSentence, setCurrentTeachingSentence] = useState("");
  const [operatorCorrection, setOperatorCorrection] = useState("");
  const [teachingSentenceIndex, setTeachingSentenceIndex] = useState(0);
  const [conversationStarters, setConversationStarters] = useState<string[]>([
    "سلام آقای {name}، وقتتون بخیر. بنده {operator} هستم از بانک شهر تماس می‌گیرم.",
    "سلام آقای {name}، وقتتون بخیر. {operator} هستم از بانک شهر. در مورد اقساط عقب‌افتاده‌تون تماس گرفتم.",
    "سلام، می‌تونم با آقای {name} صحبت کنم؟ {operator} هستم از بانک شهر.",
  ]);
  const [newStarter, setNewStarter] = useState("");
  const [voiceSettings, setVoiceSettings] = useState({
    speechRate: 1.0,
    pitch: 1.0,
    volume: 1.0,
  });
  const [savedTeachings, setSavedTeachings] = useState<{aiVersion: string; operatorVersion: string; saved: boolean}[]>([]);
  const [teachingStarterIndex, setTeachingStarterIndex] = useState<number | null>(null);
  const [starterCorrection, setStarterCorrection] = useState("");
  const [isRecordingTeaching, setIsRecordingTeaching] = useState(false);
  const recordingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Tehrani pronunciation conversions based on research
  const TEHRANI_CONVERSIONS: Record<string, string> = {
    "می‌خواهم": "می‌خوام",
    "می‌خواستم": "می‌خواستم",
    "می‌توانم": "می‌تونم",
    "می‌دانم": "می‌دونم",
    "نمی‌دانم": "نمی‌دونم",
    "نمی‌توانم": "نمی‌تونم",
    "می‌شود": "می‌شه",
    "نمی‌شود": "نمی‌شه",
    "می‌گویم": "می‌گم",
    "می‌گوید": "می‌گه",
    "می‌کنید": "می‌کنین",
    "می‌دهید": "می‌دین",
    "می‌آید": "میاد",
    "می‌روم": "می‌رم",
    "آنها": "اونا",
    "اینها": "اینا",
    "برای": "واسه",
    "چگونه": "چجوری",
    "دیگر": "دیگه",
    "اگر": "اگه",
    "مگر": "مگه",
    "همان": "همون",
    "کدام": "کدوم",
    "تمام": "تموم",
    "متشکرم": "ممنون",
    "عذر می‌خواهم": "ببخشید",
  };

  // Apply Tehrani conversion to text
  const applyTehraniConversion = useCallback((text: string): string => {
    let result = text;
    for (const [formal, colloquial] of Object.entries(TEHRANI_CONVERSIONS)) {
      result = result.replace(new RegExp(formal, 'g'), colloquial);
    }
    return result;
  }, []);

  // Research-based teaching sentences in natural Tehrani Persian
  const teachingSentences = [
    "سلام، وقتتون بخیر. بنده دنو هستم از بانک شهر. می‌خوام درباره بدهیتون صحبت کنم.",
    "ببین، می‌فهمم که شرایطت سخته. می‌خوام کمکت کنم.",
    "می‌تونی قسطی بدی. مثلا ماهی یه مبلغی. اینجوری راحت‌تره.",
    "نگران نباش، راه‌حل داریم. با هم یه برنامه می‌ذاریم.",
    "خب، کی می‌تونی پرداخت کنی؟ بگو دقیق که یادداشت کنم.",
    "درکت می‌کنم. همه یه زمانی تو این وضعیت بودن.",
    "یه چیزی هست به اسم امهال. می‌تونی درخواست بدی و اقساطت سبک‌تر بشه.",
    "اگه بتونی یکجا تسویه کنی، تخفیف می‌گیری. ارزشش رو داره.",
    "ممنون از وقتت. منتظر واریزت هستم. مراقب خودت باش.",
    "حق داری که ناراحت باشی. بذار ببینم چیکار می‌تونم بکنم.",
  ];
  
  const { data: presets, isLoading: presetsLoading } = useQuery<TrainingPreset[]>({
    queryKey: ['/api/training-presets'],
  });
  
  const createPreset = useMutation({
    mutationFn: async (data: { title: string; dialect: string; dialectNotes: string; conversationStyle: string; styleNotes: string; sampleCustomerName: string; sampleDebtAmount: string }) => {
      const response = await apiRequest('POST', '/api/training-presets', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/training-presets'] });
      toast({ title: "ذخیره شد", description: "تنظیمات آموزشی ذخیره شد" });
      setPresetTitle("");
    },
    onError: () => {
      toast({ title: "خطا", description: "ذخیره نشد", variant: "destructive" });
    }
  });
  
  const deletePreset = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest('DELETE', `/api/training-presets/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/training-presets'] });
      toast({ title: "حذف شد" });
    }
  });
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'fa-IR';
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        setInputText(transcript);
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          toast({ title: "خطا", description: "دسترسی به میکروفون داده نشده", variant: "destructive" });
        }
      };
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [toast]);
  
  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      toast({ title: "خطا", description: "مرورگر شما از تشخیص گفتار پشتیبانی نمی‌کند", variant: "destructive" });
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setInputText("");
      recognitionRef.current.start();
      setIsListening(true);
    }
  }, [isListening, toast]);
  
  // Apply learned corrections to text before speaking
  const applyLearnedCorrections = useCallback((text: string): string => {
    let correctedText = text;
    customCorrections.forEach(correction => {
      const regex = new RegExp(correction.wrong, 'g');
      correctedText = correctedText.replace(regex, correction.correct);
    });
    return correctedText;
  }, [customCorrections]);
  
  const speakText = useCallback(async (text: string, applyCorrections: boolean = true) => {
    if (isSpeaking) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsSpeaking(false);
      return;
    }
    
    // Apply Tehrani conversion first, then learned corrections if enabled
    let textToSpeak = applyTehraniConversion(text);
    if (applyCorrections) {
      textToSpeak = applyLearnedCorrections(textToSpeak);
    }
    
    try {
      setIsSpeaking(true);
      const response = await apiRequest('POST', '/api/tts', { text: textToSpeak });
      const data = await response.json();
      
      if (!data.audio) {
        throw new Error('No audio data received');
      }
      
      const binaryString = atob(data.audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/mp3' });
      const url = URL.createObjectURL(blob);
      
      const audio = new Audio(url);
      audioRef.current = audio;
      
      audio.onended = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
      };
      
      audio.onerror = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
        toast({ title: "خطا", description: "پخش صدا ممکن نشد", variant: "destructive" });
      };
      
      await audio.play();
    } catch (error) {
      console.error('TTS error:', error);
      setIsSpeaking(false);
      toast({ title: "خطا", description: "تبدیل متن به گفتار ممکن نشد", variant: "destructive" });
    }
  }, [isSpeaking, toast, applyTehraniConversion, applyLearnedCorrections]);
  
  const loadPreset = (preset: TrainingPreset) => {
    setSelectedDialect(preset.dialect || "tehran");
    setDialectNotes(preset.dialectNotes || "");
    setSelectedStyle(preset.conversationStyle || "standard");
    setStyleNotes(preset.styleNotes || "");
    setSampleName(preset.sampleCustomerName || "آقای تست");
    setSampleDebt(preset.sampleDebtAmount || "۵,۰۰۰,۰۰۰");
    toast({ title: "بارگذاری شد", description: preset.title });
  };
  
  const handleSavePreset = () => {
    if (!presetTitle.trim()) {
      toast({ title: "خطا", description: "عنوان را وارد کنید", variant: "destructive" });
      return;
    }
    createPreset.mutate({
      title: presetTitle,
      dialect: selectedDialect,
      dialectNotes: buildDialectNotes(),
      conversationStyle: selectedStyle,
      styleNotes,
      sampleCustomerName: sampleName,
      sampleDebtAmount: sampleDebt,
    });
  };
  
  const buildDialectNotes = (): string => {
    let notes = getDialectNotesFromType(selectedDialect);
    if (customCorrections.length > 0) {
      notes += "\n\nتصحیحات تلفظ آموزش داده شده:\n";
      customCorrections.forEach(c => {
        notes += `- "${c.wrong}" غلطه، باید بگی "${c.correct}". مثال: "${c.example}"\n`;
      });
    }
    return notes;
  };
  
  const sendMessage = async (text: string) => {
    if (!text.trim() || isSending) return;
    
    const userMessage: ChatMessage = { role: "user", content: text };
    setMessages(prev => [...prev, userMessage]);
    setInputText("");
    setIsSending(true);
    
    try {
      const context = messages.map(m => ({ role: m.role, content: m.content }));
      const response = await apiRequest('POST', '/api/training/chat', {
        message: text,
        context,
        dialectNotes: buildDialectNotes(),
        styleNotes: styleNotes || getStyleNotesFromType(selectedStyle),
        sampleCustomerName: sampleName,
        sampleDebtAmount: sampleDebt,
        pronunciationMode,
        corrections: customCorrections,
      });
      
      const data = await response.json();
      const assistantMessage: ChatMessage = { role: "assistant", content: data.response };
      setMessages(prev => [...prev, assistantMessage]);
      
      if (autoSpeak && data.response) {
        setTimeout(() => speakText(data.response), 300);
      }
      
      if (data.callEndType) {
        toast({ 
          title: data.callEndType === "goodbye" ? "خداحافظی" : "قطع تماس",
          description: data.callEndType === "goodbye" ? "مکالمه با خداحافظی تمام شد" : "مشتری قطع کرد"
        });
      }
    } catch (error) {
      toast({ title: "خطا", description: "پاسخ دریافت نشد", variant: "destructive" });
    } finally {
      setIsSending(false);
    }
  };
  
  const addPronunciationCorrection = async () => {
    if (!wrongWord.trim() || !correctWord.trim()) {
      toast({ title: "خطا", description: "کلمه غلط و درست را وارد کنید", variant: "destructive" });
      return;
    }
    
    const correction: PronunciationCorrection = {
      wrong: wrongWord.trim(),
      correct: correctWord.trim(),
      example: exampleSentence.trim() || `${correctWord} درسته، نه ${wrongWord}`,
    };
    
    setCustomCorrections(prev => [...prev, correction]);
    
    // Save to database permanently
    try {
      await apiRequest('POST', '/api/training-corrections/teach', {
        corrections: [{
          original: wrongWord.trim(),
          corrected: correctWord.trim(),
          type: "pronunciation",
          hint: exampleSentence.trim() || `${correctWord} درسته، نه ${wrongWord}`,
        }],
      });
    } catch (error) {
      console.error("Error saving pronunciation correction:", error);
    }
    
    setWrongWord("");
    setCorrectWord("");
    setExampleSentence("");
    
    toast({ title: "اضافه شد", description: `"${wrongWord}" → "${correctWord}" - در مکالمات آینده اعمال می‌شه` });
  };
  
  const removeCorrection = (index: number) => {
    setCustomCorrections(prev => prev.filter((_, i) => i !== index));
  };
  
  // Teaching mode functions
  const startTeaching = () => {
    const sentence = teachingSentences[teachingSentenceIndex];
    setCurrentTeachingSentence(sentence);
    setTeachingMode("listen");
    setOperatorCorrection("");
    speakText(sentence);
  };
  
  const nextTeachingSentence = () => {
    const nextIndex = (teachingSentenceIndex + 1) % teachingSentences.length;
    setTeachingSentenceIndex(nextIndex);
    const sentence = teachingSentences[nextIndex];
    setCurrentTeachingSentence(sentence);
    setTeachingMode("listen");
    setOperatorCorrection("");
    speakText(sentence);
  };
  
  const previousTeachingSentence = () => {
    const prevIndex = teachingSentenceIndex === 0 ? teachingSentences.length - 1 : teachingSentenceIndex - 1;
    setTeachingSentenceIndex(prevIndex);
    const sentence = teachingSentences[prevIndex];
    setCurrentTeachingSentence(sentence);
    setTeachingMode("listen");
    setOperatorCorrection("");
    speakText(sentence);
  };
  
  const startOperatorRecording = () => {
    setTeachingMode("speak");
    setOperatorCorrection("");
    setIsRecordingTeaching(true);
    
    if (recognitionRef.current) {
      // Configure for longer, continuous recording
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      let finalTranscript = "";
      
      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + " ";
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setOperatorCorrection((finalTranscript + interimTranscript).trim());
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
        setIsRecordingTeaching(false);
        // Reset to non-continuous for other uses
        if (recognitionRef.current) {
          recognitionRef.current.continuous = false;
        }
      };
      
      recognitionRef.current.start();
      setIsListening(true);
      
      // Auto-stop after 10 seconds
      if (recordingTimeoutRef.current) {
        clearTimeout(recordingTimeoutRef.current);
      }
      recordingTimeoutRef.current = setTimeout(() => {
        if (recognitionRef.current && isListening) {
          recognitionRef.current.stop();
        }
      }, 10000);
    }
  };
  
  const stopOperatorRecording = () => {
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    setIsRecordingTeaching(false);
  };
  
  const saveTeaching = async () => {
    if (!currentTeachingSentence || !operatorCorrection) return;
    
    const newTeaching = {
      aiVersion: currentTeachingSentence,
      operatorVersion: operatorCorrection,
      saved: true,
    };
    
    setSavedTeachings(prev => [...prev, newTeaching]);
    setTeachingMode("done");
    
    // Compare and extract corrections
    const aiWords = currentTeachingSentence.split(' ');
    const operatorWords = operatorCorrection.split(' ');
    
    const extractedCorrections: Array<{ original: string; corrected: string; type: string; hint: string }> = [];
    
    aiWords.forEach((aiWord, i) => {
      if (operatorWords[i] && aiWord !== operatorWords[i]) {
        const existsAlready = customCorrections.some(c => c.wrong === aiWord);
        if (!existsAlready && aiWord.length > 2) {
          extractedCorrections.push({
            original: aiWord,
            corrected: operatorWords[i],
            type: "pronunciation",
            hint: `اپراتور گفت: ${operatorWords[i]}`,
          });
          setCustomCorrections(prev => [...prev, {
            wrong: aiWord,
            correct: operatorWords[i],
            example: operatorCorrection,
          }]);
        }
      }
    });
    
    // Save to database permanently - always send, even if no word-level corrections found
    try {
      const response = await apiRequest('POST', '/api/training-corrections/teach', {
        aiVersion: currentTeachingSentence,
        operatorVersion: operatorCorrection,
        corrections: extractedCorrections.length > 0 ? extractedCorrections : [],
      });
      const result = await response.json();
      toast({ 
        title: "آموزش ذخیره شد", 
        description: result.savedCount > 0 
          ? `${result.savedCount} اصلاح ذخیره شد و در مکالمات آینده اعمال می‌شه`
          : "آموزش ثبت شد" 
      });
    } catch (error) {
      console.error("Error saving teaching:", error);
      toast({ 
        title: "خطا در ذخیره", 
        description: "آموزش ذخیره نشد، دوباره تلاش کنید",
        variant: "destructive"
      });
    }
  };
  
  const addConversationStarter = () => {
    if (!newStarter.trim()) return;
    setConversationStarters(prev => [...prev, newStarter.trim()]);
    setNewStarter("");
    toast({ title: "اضافه شد", description: "جمله شروع مکالمه ذخیره شد" });
  };
  
  const removeConversationStarter = (index: number) => {
    setConversationStarters(prev => prev.filter((_, i) => i !== index));
  };
  
  const startTeachingStarter = (index: number) => {
    const sentence = conversationStarters[index].replace("{name}", "آقای رضایی").replace("{operator}", "دنو");
    speakText(sentence);
    setTeachingStarterIndex(index);
    setStarterCorrection("");
  };
  
  const recordStarterCorrection = () => {
    setStarterCorrection("");
    setIsRecordingTeaching(true);
    
    if (recognitionRef.current) {
      // Configure for longer, continuous recording
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      let finalTranscript = "";
      
      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + " ";
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setStarterCorrection((finalTranscript + interimTranscript).trim());
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
        setIsRecordingTeaching(false);
        if (recognitionRef.current) {
          recognitionRef.current.continuous = false;
        }
      };
      
      recognitionRef.current.start();
      setIsListening(true);
      
      // Auto-stop after 10 seconds
      if (recordingTimeoutRef.current) {
        clearTimeout(recordingTimeoutRef.current);
      }
      recordingTimeoutRef.current = setTimeout(() => {
        if (recognitionRef.current && isListening) {
          recognitionRef.current.stop();
        }
      }, 10000);
    }
  };
  
  const stopStarterRecording = () => {
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    setIsRecordingTeaching(false);
  };
  
  const saveStarterTeaching = async () => {
    if (teachingStarterIndex === null || !starterCorrection) return;
    
    const originalSentence = conversationStarters[teachingStarterIndex].replace("{name}", "آقای رضایی").replace("{operator}", "دنو");
    
    const newTeaching = {
      aiVersion: originalSentence,
      operatorVersion: starterCorrection,
      saved: true,
    };
    
    setSavedTeachings(prev => [...prev, newTeaching]);
    
    // Extract word corrections
    const aiWords = originalSentence.split(' ');
    const operatorWords = starterCorrection.split(' ');
    
    const extractedCorrections: Array<{ original: string; corrected: string; type: string; hint: string }> = [];
    
    aiWords.forEach((aiWord, i) => {
      if (operatorWords[i] && aiWord !== operatorWords[i]) {
        const existsAlready = customCorrections.some(c => c.wrong === aiWord);
        if (!existsAlready && aiWord.length > 2) {
          extractedCorrections.push({
            original: aiWord,
            corrected: operatorWords[i],
            type: "pronunciation",
            hint: `اپراتور گفت: ${operatorWords[i]}`,
          });
          setCustomCorrections(prev => [...prev, {
            wrong: aiWord,
            correct: operatorWords[i],
            example: starterCorrection,
          }]);
        }
      }
    });
    
    // Save to database permanently - always send, even with empty word corrections
    try {
      const response = await apiRequest('POST', '/api/training-corrections/teach', {
        aiVersion: originalSentence,
        operatorVersion: starterCorrection,
        corrections: extractedCorrections.length > 0 ? extractedCorrections : [],
      });
      const result = await response.json();
      toast({ 
        title: "آموزش ذخیره شد", 
        description: result.savedCount > 0 
          ? `${result.savedCount} اصلاح ذخیره شد و در مکالمات آینده اعمال می‌شه`
          : "آموزش ثبت شد"
      });
    } catch (error) {
      console.error("Error saving starter teaching:", error);
      toast({ 
        title: "خطا در ذخیره", 
        description: "آموزش ذخیره نشد، دوباره تلاش کنید",
        variant: "destructive"
      });
    }
    
    setTeachingStarterIndex(null);
    setStarterCorrection("");
  };
  
  const cancelStarterTeaching = () => {
    setTeachingStarterIndex(null);
    setStarterCorrection("");
  };
  
  const getDialectNotesFromType = (type: string): string => {
    switch (type) {
      case "tehran": return "تهرانی طبیعی و محاوره‌ای، استفاده از می‌خوام، می‌تونی، ببین. هیچوقت از می‌خواهم، می‌توانم، می‌باشد استفاده نکن.";
      case "formal": return "رسمی و محترمانه، استفاده از می‌توانید، خواهشاً";
      case "custom": return dialectNotes;
      default: return "";
    }
  };
  
  const getStyleNotesFromType = (type: string): string => {
    switch (type) {
      case "standard": return "متعادل و حرفه‌ای";
      case "aggressive": return "قاطع و مستقیم، فشار برای پرداخت";
      case "empathetic": return "همدردانه و صبور، درک شرایط مشتری";
      default: return "";
    }
  };
  
  const clearChat = () => {
    setMessages([]);
  };

  const defaultCorrections: PronunciationCorrection[] = [
    { wrong: "می‌خواهم", correct: "می‌خوام", example: "می‌خوام کمکت کنم" },
    { wrong: "می‌توانم", correct: "می‌تونم", example: "می‌تونم برات پیگیری کنم" },
    { wrong: "نمی‌شود", correct: "نمی‌شه", example: "اینجوری نمی‌شه" },
    { wrong: "می‌باشد", correct: "هست", example: "مبلغ بدهی‌تون پنج میلیون تومان هست" },
    { wrong: "اکنون", correct: "الان", example: "الان می‌تونی پرداخت کنی" },
    { wrong: "چگونه", correct: "چطور / چجوری", example: "چطور می‌خوای پرداخت کنی؟" },
    { wrong: "بسیار", correct: "خیلی", example: "خیلی ممنون" },
    { wrong: "متشکرم", correct: "مرسی / ممنون", example: "ممنون که همکاری کردی" },
  ];

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-primary/10 rounded-xl">
            <Headphones className="text-primary" size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">آموزش شفاهی اپراتور</h1>
            <p className="text-muted-foreground">تمرین صوتی و آموزش تلفظ صحیح تهرانی به هوش مصنوعی</p>
          </div>
        </div>

        <Tabs defaultValue="step-by-step" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 max-w-3xl">
            <TabsTrigger value="step-by-step" data-testid="tab-step-by-step">
              <ArrowRight className="ml-2" size={16} />
              آموزش گام‌به‌گام
            </TabsTrigger>
            <TabsTrigger value="voice-practice" data-testid="tab-voice-practice">
              <Mic className="ml-2" size={16} />
              تمرین صوتی
            </TabsTrigger>
            <TabsTrigger value="operator-teaching" data-testid="tab-operator-teaching">
              <Brain className="ml-2" size={16} />
              یادگیری از اپراتور
            </TabsTrigger>
            <TabsTrigger value="teach-pronunciation" data-testid="tab-teach-pronunciation">
              <GraduationCap className="ml-2" size={16} />
              آموزش تلفظ
            </TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">
              <Settings className="ml-2" size={16} />
              تنظیمات
            </TabsTrigger>
          </TabsList>

          <TabsContent value="step-by-step" className="space-y-6">
            <StepByStepTraining speakText={speakText} />
          </TabsContent>

          <TabsContent value="voice-practice" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-1 space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Volume2 size={18} />
                      کنترل صدا
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>پخش خودکار صدا</Label>
                      <Button
                        size="sm"
                        variant={autoSpeak ? "default" : "outline"}
                        onClick={() => setAutoSpeak(!autoSpeak)}
                        data-testid="button-toggle-auto-speak"
                      >
                        {autoSpeak ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      </Button>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>نام مشتری نمونه</Label>
                      <Input
                        value={sampleName}
                        onChange={(e) => setSampleName(e.target.value)}
                        data-testid="input-sample-name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>مبلغ بدهی</Label>
                      <Input
                        value={sampleDebt}
                        onChange={(e) => setSampleDebt(e.target.value)}
                        data-testid="input-sample-debt"
                      />
                    </div>

                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={clearChat}
                      data-testid="button-clear-chat"
                    >
                      <RefreshCw size={16} className="ml-2" />
                      شروع مجدد
                    </Button>
                  </CardContent>
                </Card>

                {customCorrections.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">تصحیحات آموزش داده شده</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {customCorrections.map((c, i) => (
                          <div key={i} className="flex items-center justify-between text-xs p-2 bg-muted/50 rounded">
                            <span>
                              <span className="line-through text-muted-foreground">{c.wrong}</span>
                              {" → "}
                              <span className="font-medium">{c.correct}</span>
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              onClick={() => removeCorrection(i)}
                            >
                              <Trash2 size={12} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
              
              <div className="lg:col-span-3">
                <Card className="h-[600px] flex flex-col">
                  <CardHeader className="pb-3 border-b">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <CardTitle className="flex items-center gap-2">
                        <Headphones size={18} />
                        تمرین مکالمه شفاهی
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={isListening ? "default" : "outline"}>
                          {isListening ? "در حال گوش دادن..." : "آماده"}
                        </Badge>
                        {isSpeaking && (
                          <Badge variant="secondary">در حال صحبت...</Badge>
                        )}
                      </div>
                    </div>
                    <CardDescription>
                      با میکروفون صحبت کن و پاسخ هوش مصنوعی رو بشنو. اگه تلفظش غلط بود، از تب "آموزش تلفظ" تصحیحش کن
                    </CardDescription>
                  </CardHeader>
                  
                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                      {messages.length === 0 && (
                        <div className="text-center py-12 text-muted-foreground">
                          <Mic size={48} className="mx-auto mb-4 opacity-50" />
                          <p className="font-medium">برای شروع، دکمه میکروفون رو بزن و صحبت کن</p>
                          <p className="text-sm mt-2">مثلاً بگو: "سلام، آقای احمدی هستید؟"</p>
                          <p className="text-xs mt-4 text-muted-foreground/70">
                            هوش مصنوعی با صدا جواب می‌ده - اگه تلفظش غلط بود، تصحیحش کن
                          </p>
                        </div>
                      )}
                      {messages.map((msg, i) => (
                        <div
                          key={i}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[80%] p-3 rounded-2xl ${
                              msg.role === "user"
                                ? "bg-primary text-primary-foreground rounded-br-md"
                                : "bg-muted rounded-bl-md"
                            }`}
                            data-testid={`message-${msg.role}-${i}`}
                          >
                            <p className="text-sm" dir="rtl">{msg.content}</p>
                            {msg.role === "assistant" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="mt-2 h-7 text-xs"
                                onClick={() => speakText(msg.content)}
                                data-testid={`button-speak-${i}`}
                              >
                                {isSpeaking ? <Square size={12} /> : <Play size={12} />}
                                <span className="mr-1">{isSpeaking ? "توقف" : "پخش صدا"}</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>
                  
                  <div className="p-4 border-t">
                    <div className="flex gap-2">
                      <Button
                        size="icon"
                        variant={isListening ? "destructive" : "outline"}
                        onClick={toggleListening}
                        disabled={isSending}
                        className="shrink-0"
                        data-testid="button-mic"
                      >
                        {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                      </Button>
                      <Input
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder={isListening ? "در حال گوش دادن..." : "یا اینجا تایپ کن..."}
                        onKeyDown={(e) => e.key === "Enter" && sendMessage(inputText)}
                        dir="rtl"
                        disabled={isSending}
                        data-testid="input-message"
                      />
                      <Button
                        onClick={() => sendMessage(inputText)}
                        disabled={isSending || !inputText.trim()}
                        data-testid="button-send"
                      >
                        {isSending ? <RefreshCw size={18} className="animate-spin" /> : <Send size={18} />}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      دکمه میکروفون رو بزن، صحبت کن، بعد ارسال کن
                    </p>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="operator-teaching" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Teaching Mode - AI Reads, Operator Corrects */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain size={20} className="text-primary" />
                    آموزش تلفظ توسط اپراتور
                  </CardTitle>
                  <CardDescription>
                    هوش مصنوعی یک جمله می‌خونه، شما تلفظ درستش رو بگید تا یاد بگیره
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-xl border">
                    {!currentTeachingSentence ? (
                      <div className="text-center space-y-4">
                        <Brain size={64} className="mx-auto text-muted-foreground/50" />
                        <p className="text-muted-foreground">برای شروع آموزش، دکمه زیر رو بزن</p>
                        <Button onClick={startTeaching} size="lg" data-testid="button-start-teaching">
                          <Play size={18} className="ml-2" />
                          شروع آموزش
                        </Button>
                      </div>
                    ) : (
                      <div className="w-full space-y-6">
                        <div className="flex items-center justify-between gap-2">
                          <Button variant="outline" size="icon" onClick={previousTeachingSentence} data-testid="button-prev-sentence">
                            <ArrowRight size={18} />
                          </Button>
                          <Badge variant="secondary">
                            جمله {teachingSentenceIndex + 1} از {teachingSentences.length}
                          </Badge>
                          <Button variant="outline" size="icon" onClick={nextTeachingSentence} data-testid="button-next-sentence">
                            <ArrowLeft size={18} />
                          </Button>
                        </div>
                        
                        <div className="space-y-4">
                          <div className="p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                            <div className="flex items-center gap-2 mb-2">
                              <Volume2 size={16} className="text-amber-600" />
                              <span className="text-sm font-medium text-amber-700 dark:text-amber-400">صدای هوش مصنوعی:</span>
                            </div>
                            <p className="text-lg" dir="rtl">{currentTeachingSentence}</p>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="mt-2"
                              onClick={() => speakText(currentTeachingSentence)}
                              data-testid="button-replay-ai"
                            >
                              <Play size={14} className="ml-1" />
                              پخش مجدد
                            </Button>
                          </div>
                          
                          {teachingMode === "listen" && (
                            <div className="text-center space-y-3">
                              <p className="text-muted-foreground">حالا تلفظ درست رو با صدای خودت بگو:</p>
                              <Button onClick={startOperatorRecording} size="lg" variant="default" data-testid="button-record-correction">
                                <Mic size={18} className="ml-2" />
                                ضبط صدای من
                              </Button>
                            </div>
                          )}
                          
                          {teachingMode === "speak" && (
                            <div className="p-4 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
                              <div className="flex items-center gap-2 mb-2">
                                {isRecordingTeaching ? (
                                  <Mic size={16} className="text-red-600 animate-pulse" />
                                ) : (
                                  <Mic size={16} className="text-green-600" />
                                )}
                                <span className="text-sm font-medium text-green-700 dark:text-green-400">
                                  {isRecordingTeaching ? "در حال ضبط... (تا ۱۰ ثانیه)" : "تلفظ شما:"}
                                </span>
                                {isRecordingTeaching && (
                                  <Badge variant="destructive" className="animate-pulse">REC</Badge>
                                )}
                              </div>
                              {operatorCorrection ? (
                                <p className="text-lg" dir="rtl">{operatorCorrection}</p>
                              ) : (
                                <p className="text-muted-foreground">صحبت کنید...</p>
                              )}
                              <div className="flex gap-2 mt-3 flex-wrap">
                                {isRecordingTeaching ? (
                                  <Button 
                                    variant="destructive" 
                                    size="sm"
                                    onClick={stopOperatorRecording}
                                    data-testid="button-stop-record"
                                  >
                                    <MicOff size={14} className="ml-1" />
                                    توقف ضبط
                                  </Button>
                                ) : (
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={startOperatorRecording}
                                    data-testid="button-re-record"
                                  >
                                    <RefreshCw size={14} className="ml-1" />
                                    ضبط مجدد
                                  </Button>
                                )}
                                {operatorCorrection && !isRecordingTeaching && (
                                  <>
                                    <Button 
                                      variant="outline"
                                      size="sm"
                                      onClick={() => speakText(operatorCorrection, false)}
                                      data-testid="button-play-my-recording"
                                    >
                                      <Volume2 size={14} className="ml-1" />
                                      پخش آموزش من
                                    </Button>
                                    <Button 
                                      size="sm"
                                      onClick={saveTeaching}
                                      data-testid="button-save-teaching"
                                    >
                                      <Save size={14} className="ml-1" />
                                      ذخیره آموزش
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {teachingMode === "done" && (
                            <div className="p-4 bg-green-100 dark:bg-green-900/30 rounded-lg border border-green-300 dark:border-green-700 text-center">
                              <CheckCircle size={32} className="mx-auto text-green-600 mb-2" />
                              <p className="font-medium text-green-700 dark:text-green-400">آموزش ذخیره شد!</p>
                              <Button variant="outline" className="mt-3" onClick={nextTeachingSentence} data-testid="button-next-after-save">
                                جمله بعدی
                                <ArrowLeft size={16} className="mr-2" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {savedTeachings.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <Sparkles size={16} className="text-primary" />
                        آموزش‌های ذخیره شده ({savedTeachings.length})
                      </h4>
                      <div className="grid gap-2 max-h-48 overflow-y-auto">
                        {savedTeachings.map((t, i) => (
                          <div key={i} className="p-3 bg-muted/50 rounded-lg text-sm">
                            <div className="flex items-start gap-2">
                              <XCircle size={14} className="text-destructive mt-0.5 shrink-0" />
                              <span className="line-through text-muted-foreground">{t.aiVersion}</span>
                            </div>
                            <div className="flex items-start gap-2 mt-1">
                              <CheckCircle size={14} className="text-green-600 mt-0.5 shrink-0" />
                              <span className="font-medium">{t.operatorVersion}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Conversation Starters */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare size={20} />
                    جملات شروع مکالمه
                  </CardTitle>
                  <CardDescription>
                    به هوش مصنوعی یاد بده چطور مکالمه رو شروع کنه
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      value={newStarter}
                      onChange={(e) => setNewStarter(e.target.value)}
                      placeholder="مثلاً: سلام آقای {name}، وقتتون بخیر. بنده {operator} هستم از بانک شهر."
                      dir="rtl"
                      onKeyDown={(e) => e.key === "Enter" && addConversationStarter()}
                      data-testid="input-new-starter"
                    />
                    <Button onClick={addConversationStarter} data-testid="button-add-starter">
                      <Send size={16} />
                    </Button>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">
                    از {"{name}"} برای نام مشتری و {"{operator}"} برای نام اپراتور استفاده کن
                  </p>
                  
                  <ScrollArea className="h-64">
                    <div className="space-y-2">
                      {conversationStarters.map((starter, i) => (
                        <div key={i} className="rounded-lg bg-muted/50 overflow-hidden">
                          <div className="flex items-center justify-between p-3">
                            <p className="text-sm flex-1" dir="rtl">{starter}</p>
                            <div className="flex gap-1 items-center">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => speakText(starter.replace("{name}", "آقای رضایی").replace("{operator}", "دنو"))}
                                data-testid={`button-speak-starter-${i}`}
                              >
                                <Volume2 size={14} />
                              </Button>
                              <Button
                                size="icon"
                                variant={teachingStarterIndex === i ? "default" : "ghost"}
                                className="h-7 w-7"
                                onClick={() => startTeachingStarter(i)}
                                data-testid={`button-teach-starter-${i}`}
                              >
                                <GraduationCap size={14} />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => removeConversationStarter(i)}
                                data-testid={`button-remove-starter-${i}`}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </div>
                          
                          {teachingStarterIndex === i && (
                            <div className="p-3 bg-green-50 dark:bg-green-950/30 border-t border-green-200 dark:border-green-800">
                              <div className="flex items-center gap-2 mb-2">
                                {isRecordingTeaching ? (
                                  <Mic size={14} className="text-red-600 animate-pulse" />
                                ) : (
                                  <Brain size={14} className="text-green-600" />
                                )}
                                <span className="text-xs font-medium text-green-700 dark:text-green-400">
                                  {isRecordingTeaching ? "در حال ضبط... (تا ۱۰ ثانیه)" : "آموزش تلفظ صحیح"}
                                </span>
                                {isRecordingTeaching && (
                                  <Badge variant="destructive" className="animate-pulse text-xs">REC</Badge>
                                )}
                              </div>
                              
                              {isRecordingTeaching ? (
                                <div className="space-y-2">
                                  <p className="text-sm text-muted-foreground" dir="rtl">
                                    {starterCorrection || "صحبت کنید..."}
                                  </p>
                                  <Button size="sm" variant="destructive" onClick={stopStarterRecording}>
                                    <MicOff size={14} className="ml-1" />
                                    توقف ضبط
                                  </Button>
                                </div>
                              ) : !starterCorrection ? (
                                <div className="flex items-center gap-2">
                                  <Button size="sm" onClick={recordStarterCorrection} data-testid={`button-record-starter-${i}`}>
                                    <Mic size={14} className="ml-1" />
                                    ضبط تلفظ من
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={cancelStarterTeaching}>
                                    انصراف
                                  </Button>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  <p className="text-sm" dir="rtl">{starterCorrection}</p>
                                  <div className="flex gap-2 flex-wrap">
                                    <Button size="sm" variant="outline" onClick={() => speakText(starterCorrection, false)}>
                                      <Volume2 size={14} className="ml-1" />
                                      پخش آموزش من
                                    </Button>
                                    <Button size="sm" onClick={saveStarterTeaching} data-testid={`button-save-starter-${i}`}>
                                      <Save size={14} className="ml-1" />
                                      ذخیره
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={recordStarterCorrection}>
                                      <RefreshCw size={14} className="ml-1" />
                                      مجدد
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={cancelStarterTeaching}>
                                      انصراف
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Voice Tone Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Volume2 size={20} />
                    تنظیمات تن صدا
                  </CardTitle>
                  <CardDescription>
                    سرعت، زیر و بم، و بلندی صدای هوش مصنوعی رو تنظیم کن
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>سرعت صحبت</Label>
                      <span className="text-sm text-muted-foreground">{voiceSettings.speechRate.toFixed(1)}x</span>
                    </div>
                    <Slider
                      value={[voiceSettings.speechRate]}
                      onValueChange={([v]) => setVoiceSettings(prev => ({...prev, speechRate: v}))}
                      min={0.5}
                      max={1.5}
                      step={0.1}
                      data-testid="slider-speech-rate"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>آهسته</span>
                      <span>عادی</span>
                      <span>سریع</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>زیر و بم صدا</Label>
                      <span className="text-sm text-muted-foreground">{voiceSettings.pitch.toFixed(1)}</span>
                    </div>
                    <Slider
                      value={[voiceSettings.pitch]}
                      onValueChange={([v]) => setVoiceSettings(prev => ({...prev, pitch: v}))}
                      min={0.5}
                      max={1.5}
                      step={0.1}
                      data-testid="slider-pitch"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>بم</span>
                      <span>عادی</span>
                      <span>زیر</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>بلندی صدا</Label>
                      <span className="text-sm text-muted-foreground">{Math.round(voiceSettings.volume * 100)}%</span>
                    </div>
                    <Slider
                      value={[voiceSettings.volume]}
                      onValueChange={([v]) => setVoiceSettings(prev => ({...prev, volume: v}))}
                      min={0.3}
                      max={1}
                      step={0.1}
                      data-testid="slider-volume"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>کم</span>
                      <span>متوسط</span>
                      <span>زیاد</span>
                    </div>
                  </div>
                  
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      این تنظیمات روی نحوه صحبت کردن هوش مصنوعی در تماس‌ها تاثیر می‌ذاره.
                      برای مشتری‌های عصبانی، صدا آهسته‌تر و آرام‌تر می‌شه.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="teach-pronunciation" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap size={20} />
                  آموزش تلفظ به هوش مصنوعی
                </CardTitle>
                <CardDescription>
                  اینجا می‌تونی به هوش مصنوعی یاد بدی که چطور درست صحبت کنه. مثلاً بگو "می‌خواهم" غلطه، باید بگه "می‌خوام"
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>کلمه غلط</Label>
                    <Input
                      value={wrongWord}
                      onChange={(e) => setWrongWord(e.target.value)}
                      placeholder="مثلاً: می‌خواهم"
                      dir="rtl"
                      data-testid="input-wrong-word"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>تلفظ درست</Label>
                    <Input
                      value={correctWord}
                      onChange={(e) => setCorrectWord(e.target.value)}
                      placeholder="مثلاً: می‌خوام"
                      dir="rtl"
                      data-testid="input-correct-word"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>مثال (اختیاری)</Label>
                    <Input
                      value={exampleSentence}
                      onChange={(e) => setExampleSentence(e.target.value)}
                      placeholder="مثلاً: می‌خوام کمکت کنم"
                      dir="rtl"
                      data-testid="input-example"
                    />
                  </div>
                </div>
                
                <Button onClick={addPronunciationCorrection} data-testid="button-add-correction">
                  <CheckCircle size={16} className="ml-2" />
                  اضافه کردن تصحیح
                </Button>

                {customCorrections.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium">تصحیحات شما:</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {customCorrections.map((c, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                          <div>
                            <div className="flex items-center gap-2">
                              <XCircle className="text-destructive" size={14} />
                              <span className="line-through text-muted-foreground">{c.wrong}</span>
                              <span className="mx-1">→</span>
                              <CheckCircle className="text-green-600" size={14} />
                              <span className="font-medium">{c.correct}</span>
                            </div>
                            {c.example && (
                              <p className="text-xs text-muted-foreground mt-1">مثال: {c.example}</p>
                            )}
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeCorrection(i)}
                            data-testid={`button-remove-correction-${i}`}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <XCircle className="text-destructive" size={18} />
                  <span className="text-destructive">غلط</span>
                  <span className="mx-2">/</span>
                  <CheckCircle className="text-green-600" size={18} />
                  <span className="text-green-600">درست</span>
                </CardTitle>
                <CardDescription>تلفظ‌های پیش‌فرض تهرانی - این‌ها رو هوش مصنوعی از قبل می‌دونه</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {defaultCorrections.map((item, i) => (
                    <div key={i} className="p-3 rounded-lg bg-muted/50 space-y-1">
                      <div className="flex items-center gap-2">
                        <XCircle className="text-destructive shrink-0" size={14} />
                        <span className="line-through text-muted-foreground text-sm">{item.wrong}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="text-green-600 shrink-0" size={14} />
                        <span className="font-medium text-sm">{item.correct}</span>
                      </div>
                      <p className="text-xs text-muted-foreground pt-1">{item.example}</p>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="w-full mt-2 h-7 text-xs"
                        onClick={() => speakText(item.example)}
                        data-testid={`button-speak-example-${i}`}
                      >
                        <Volume2 size={12} className="ml-1" />
                        بشنو
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Settings size={18} />
                    تنظیمات آموزش
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>لهجه مکالمه</Label>
                    <Select value={selectedDialect} onValueChange={setSelectedDialect}>
                      <SelectTrigger data-testid="select-dialect">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tehran">تهرانی محاوره‌ای</SelectItem>
                        <SelectItem value="formal">رسمی</SelectItem>
                        <SelectItem value="custom">سفارشی</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {selectedDialect === "custom" && (
                    <div className="space-y-2">
                      <Label>توضیحات لهجه</Label>
                      <Textarea
                        value={dialectNotes}
                        onChange={(e) => setDialectNotes(e.target.value)}
                        placeholder="توضیحات لهجه مورد نظر..."
                        className="resize-none"
                        data-testid="input-dialect-notes"
                      />
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label>سبک مکالمه</Label>
                    <Select value={selectedStyle} onValueChange={setSelectedStyle}>
                      <SelectTrigger data-testid="select-style">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standard">استاندارد</SelectItem>
                        <SelectItem value="aggressive">قاطع</SelectItem>
                        <SelectItem value="empathetic">همدردانه</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                    <Input
                      placeholder="عنوان تنظیمات..."
                      value={presetTitle}
                      onChange={(e) => setPresetTitle(e.target.value)}
                      data-testid="input-preset-title"
                    />
                    <Button 
                      onClick={handleSavePreset} 
                      disabled={createPreset.isPending}
                      data-testid="button-save-preset"
                    >
                      <Save size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">تنظیمات ذخیره شده</CardTitle>
                </CardHeader>
                <CardContent>
                  {presetsLoading ? (
                    <p className="text-muted-foreground text-sm">در حال بارگذاری...</p>
                  ) : presets && presets.length > 0 ? (
                    <div className="space-y-2">
                      {presets.map((preset) => (
                        <div key={preset.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                          <button
                            onClick={() => loadPreset(preset)}
                            className="text-sm font-medium text-left flex-1 hover:text-primary transition-colors"
                            data-testid={`button-load-preset-${preset.id}`}
                          >
                            {preset.title}
                          </button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deletePreset.mutate(preset.id)}
                            data-testid={`button-delete-preset-${preset.id}`}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">هنوز تنظیماتی ذخیره نشده</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
