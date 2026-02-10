import { useState, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Podcast, 
  Upload, 
  Link as LinkIcon, 
  Brain, 
  Mic, 
  Volume2, 
  Trash2, 
  Play,
  Loader2,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Radio,
  Square,
  Headphones,
  ArrowRight
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PodcastLearning } from "@shared/schema";

export default function PodcastLearningPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("live");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Live listening state
  const [isListening, setIsListening] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [liveTitle, setLiveTitle] = useState("");
  const [liveDescription, setLiveDescription] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isListeningRef = useRef(false); // Ref to track listening state for callbacks
  const liveTitleRef = useRef(""); // Ref to access current title in callbacks
  const liveDescriptionRef = useRef(""); // Ref to access current description in callbacks
  const recordingDurationRef = useRef(0); // Ref to access current duration in callbacks
  
  const { data: learnings = [], isLoading } = useQuery<PodcastLearning[]>({
    queryKey: ["/api/podcast-learnings"],
  });
  
  // Keep refs in sync with state for use in callbacks
  useEffect(() => {
    liveTitleRef.current = liveTitle;
  }, [liveTitle]);
  
  useEffect(() => {
    liveDescriptionRef.current = liveDescription;
  }, [liveDescription]);
  
  useEffect(() => {
    recordingDurationRef.current = recordingDuration;
  }, [recordingDuration]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);
  
  // Start live listening - captures audio from browser tab
  const startListening = useCallback(async () => {
    try {
      // Request screen/tab sharing with audio
      const stream = await navigator.mediaDevices.getDisplayMedia({
        audio: true,
        video: true // Required by browsers to capture tab audio
      });
      
      // Check if we got audio
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        toast({ 
          title: "خطا", 
          description: "لطفاً یک تب با صدا انتخاب کنید و گزینه 'Share audio' را فعال کنید", 
          variant: "destructive" 
        });
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      
      // Keep the full stream (including video track) to maintain the capture session
      // Note: We don't stop the video track as it would terminate audio capture in some browsers
      streamRef.current = stream;
      audioChunksRef.current = [];
      
      // Create MediaRecorder with audio-only stream for efficient recording
      const audioStream = new MediaStream(audioTracks);
      const mediaRecorder = new MediaRecorder(audioStream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        // Audio captured - ready for analysis
        console.log("Recording stopped, chunks:", audioChunksRef.current.length);
      };
      
      // Handle stream ending (user stops sharing via browser UI)
      // Use ref to avoid stale closure
      stream.getTracks().forEach(track => {
        track.onended = () => {
          if (isListeningRef.current) {
            stopListeningInternal();
          }
        };
      });
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(1000); // Collect data every second
      
      setIsListening(true);
      isListeningRef.current = true;
      setRecordingDuration(0);
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
      
      toast({ 
        title: "شروع گوش دادن", 
        description: "در حال ضبط صدای تب... پادکست را پخش کنید" 
      });
      
    } catch (error) {
      console.error("Error starting screen capture:", error);
      toast({ 
        title: "خطا", 
        description: "دسترسی به صدای مرورگر امکان‌پذیر نیست. لطفاً اجازه دهید.", 
        variant: "destructive" 
      });
    }
  }, [toast]);
  
  // Process and upload the recorded audio
  const processAndUploadAudio = useCallback((chunks: Blob[], currentTitle: string, currentDescription: string, currentDuration: number) => {
    if (chunks.length === 0) {
      toast({ 
        title: "هشدار", 
        description: "صدایی ضبط نشد", 
        variant: "destructive" 
      });
      return;
    }
    
    const audioBlob = new Blob(chunks, { type: 'audio/webm' });
    
    if (audioBlob.size < 1000) {
      toast({ 
        title: "هشدار", 
        description: "صدای ضبط شده خیلی کوتاه است. لطفاً بیشتر گوش دهید.", 
        variant: "destructive" 
      });
      return;
    }
    
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      
      const finalTitle = currentTitle || `ضبط زنده - ${new Date().toLocaleDateString('fa-IR')}`;
      
      uploadMutation.mutate({
        audioBase64: base64,
        mimeType: 'audio/webm',
        title: finalTitle,
        description: currentDescription || `ضبط ${Math.floor(currentDuration / 60)}:${(currentDuration % 60).toString().padStart(2, '0')} دقیقه از پادکست`,
      });
    };
    reader.readAsDataURL(audioBlob);
  }, [toast]);
  
  // Internal stop function to handle stream ending (avoids stale closure)
  // This is called from onended handler when user stops via browser UI
  const stopListeningInternal = useCallback(() => {
    if (!isListeningRef.current) return;
    
    // Capture values from refs before cleanup
    const currentTitle = liveTitleRef.current;
    const currentDescription = liveDescriptionRef.current;
    const currentDuration = recordingDurationRef.current;
    
    // Clean up timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Update state immediately
    setIsListening(false);
    isListeningRef.current = false;
    
    // Stop media recorder - wait for final chunk via onstop event
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      // Set up onstop handler to process audio after final chunk is collected
      mediaRecorderRef.current.onstop = () => {
        // Now all chunks including the final one are in the array
        const chunks = [...audioChunksRef.current];
        audioChunksRef.current = [];
        
        // Process and upload the audio
        processAndUploadAudio(chunks, currentTitle, currentDescription, currentDuration);
      };
      
      // Request any pending data before stopping
      if (mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.requestData();
      }
      mediaRecorderRef.current.stop();
    } else {
      // MediaRecorder already stopped, process whatever chunks we have
      const chunks = [...audioChunksRef.current];
      audioChunksRef.current = [];
      processAndUploadAudio(chunks, currentTitle, currentDescription, currentDuration);
    }
    
    // Stop stream tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  }, [processAndUploadAudio]);
  
  // Stop listening - called from the UI button
  const stopListening = useCallback(async () => {
    stopListeningInternal();
  }, [stopListeningInternal]);
  
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const analyzeMutation = useMutation({
    mutationFn: async (data: { url: string; title: string; description?: string }): Promise<PodcastLearning> => {
      const response = await apiRequest("POST", "/api/podcast-learnings/analyze", data);
      return response.json();
    },
    onSuccess: (data: PodcastLearning) => {
      const techniquesCount = Array.isArray(data.conversationTechniques) ? data.conversationTechniques.length : 0;
      const phrasesCount = Array.isArray(data.effectivePhrases) ? data.effectivePhrases.length : 0;
      toast({ 
        title: "لحن هوش مصنوعی به‌روزرسانی شد", 
        description: `${techniquesCount} تکنیک مکالمه و ${phrasesCount} عبارت موثر یاد گرفته شد. لحن جدید بلافاصله در مکالمات اعمال می‌شود.`,
        duration: 6000
      });
      queryClient.invalidateQueries({ queryKey: ["/api/podcast-learnings"] });
      setUrl("");
      setTitle("");
      setDescription("");
    },
    onError: (error: Error) => {
      toast({ title: "خطا", description: error.message, variant: "destructive" });
    },
  });
  
  const uploadMutation = useMutation({
    mutationFn: async (data: { audioBase64: string; mimeType: string; title: string; description?: string }): Promise<PodcastLearning> => {
      const response = await apiRequest("POST", "/api/podcast-learnings/analyze-upload", data);
      return response.json();
    },
    onSuccess: (data: PodcastLearning) => {
      const techniquesCount = Array.isArray(data.conversationTechniques) ? data.conversationTechniques.length : 0;
      const phrasesCount = Array.isArray(data.effectivePhrases) ? data.effectivePhrases.length : 0;
      toast({ 
        title: "لحن هوش مصنوعی به‌روزرسانی شد", 
        description: `${techniquesCount} تکنیک مکالمه و ${phrasesCount} عبارت موثر یاد گرفته شد. لحن جدید بلافاصله در مکالمات اعمال می‌شود.`,
        duration: 6000
      });
      queryClient.invalidateQueries({ queryKey: ["/api/podcast-learnings"] });
      setSelectedFile(null);
      setTitle("");
      setDescription("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setLiveTitle("");
      setLiveDescription("");
      setRecordingDuration(0);
    },
    onError: (error: Error) => {
      toast({ title: "خطا", description: error.message, variant: "destructive" });
    },
  });
  
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/podcast-learnings/${id}`);
    },
    onSuccess: () => {
      toast({ title: "موفق", description: "یادگیری با موفقیت حذف شد" });
      queryClient.invalidateQueries({ queryKey: ["/api/podcast-learnings"] });
    },
    onError: (error: Error) => {
      toast({ title: "خطا", description: error.message, variant: "destructive" });
    },
  });
  
  const handleAnalyzeUrl = () => {
    if (!url || !title) {
      toast({ title: "خطا", description: "لطفاً آدرس و عنوان را وارد کنید", variant: "destructive" });
      return;
    }
    analyzeMutation.mutate({ url, title, description });
  };
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("audio/")) {
        toast({ title: "خطا", description: "لطفاً فایل صوتی انتخاب کنید", variant: "destructive" });
        return;
      }
      setSelectedFile(file);
    }
  };
  
  const handleUpload = async () => {
    if (!selectedFile || !title) {
      toast({ title: "خطا", description: "لطفاً فایل و عنوان را وارد کنید", variant: "destructive" });
      return;
    }
    
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      uploadMutation.mutate({
        audioBase64: base64,
        mimeType: selectedFile.type,
        title,
        description,
      });
    };
    reader.readAsDataURL(selectedFile);
  };
  
  const isAnalyzing = analyzeMutation.isPending || uploadMutation.isPending;
  
  return (
    <div className="container mx-auto p-6 space-y-6" dir="rtl">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setLocation("/")}
            data-testid="button-back-to-dashboard"
          >
            <ArrowRight className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Brain className="h-6 w-6" />
              یادگیری از پادکست
            </h1>
            <p className="text-muted-foreground mt-1">
              هوش مصنوعی را با گوش دادن به پادکست‌ها آموزش دهید
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="text-sm">
          {learnings.length} پادکست یادگیری‌شده
        </Badge>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Podcast className="h-5 w-5" />
              افزودن پادکست جدید
            </CardTitle>
            <CardDescription>
              آدرس اینترنتی یا فایل صوتی پادکست را وارد کنید
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full">
                <TabsTrigger value="live" className="flex-1" data-testid="tab-live">
                  <Radio className="h-4 w-4 ml-2" />
                  گوش دادن زنده
                </TabsTrigger>
                <TabsTrigger value="url" className="flex-1" data-testid="tab-url">
                  <LinkIcon className="h-4 w-4 ml-2" />
                  آدرس اینترنتی
                </TabsTrigger>
                <TabsTrigger value="upload" className="flex-1" data-testid="tab-upload">
                  <Upload className="h-4 w-4 ml-2" />
                  آپلود فایل
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="live" className="space-y-4 mt-4">
                <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30 rounded-lg p-6 text-center">
                  {isListening ? (
                    <div className="space-y-4">
                      <div className="relative mx-auto w-24 h-24">
                        <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping" />
                        <div className="relative flex items-center justify-center w-full h-full bg-red-500 rounded-full">
                          <Headphones className="h-10 w-10 text-white" />
                        </div>
                      </div>
                      <div>
                        <p className="text-2xl font-mono font-bold text-red-600 dark:text-red-400">
                          {formatDuration(recordingDuration)}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          در حال گوش دادن و ضبط صدا...
                        </p>
                      </div>
                      <Button 
                        onClick={stopListening} 
                        variant="destructive"
                        size="lg"
                        data-testid="button-stop-listening"
                      >
                        <Square className="h-4 w-4 ml-2" />
                        توقف و تحلیل
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="mx-auto w-20 h-20 bg-purple-100 dark:bg-purple-900/50 rounded-full flex items-center justify-center">
                        <Radio className="h-10 w-10 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">گوش دادن به پادکست زنده</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          پادکست را در تب دیگر پخش کنید، سپس روی دکمه زیر کلیک کنید
                        </p>
                      </div>
                      <Button 
                        onClick={startListening}
                        size="lg"
                        className="bg-purple-600 hover:bg-purple-700"
                        disabled={uploadMutation.isPending}
                        data-testid="button-start-listening"
                      >
                        <Headphones className="h-4 w-4 ml-2" />
                        شروع گوش دادن
                      </Button>
                    </div>
                  )}
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <Label htmlFor="live-title">عنوان (اختیاری)</Label>
                  <Input
                    id="live-title"
                    placeholder="عنوان پادکست"
                    value={liveTitle}
                    onChange={(e) => setLiveTitle(e.target.value)}
                    disabled={isListening}
                    data-testid="input-live-title"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="live-description">توضیحات (اختیاری)</Label>
                  <Textarea
                    id="live-description"
                    placeholder="توضیحات درباره این پادکست..."
                    value={liveDescription}
                    onChange={(e) => setLiveDescription(e.target.value)}
                    className="resize-none"
                    disabled={isListening}
                    data-testid="input-live-description"
                  />
                </div>
                
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md p-3 text-sm">
                  <p className="text-amber-800 dark:text-amber-200">
                    <strong>نکته:</strong> برای گوش دادن به پادکست، تب مورد نظر را انتخاب کنید و حتماً گزینه "Share audio" یا "اشتراک صدا" را فعال کنید.
                  </p>
                </div>
                
                {uploadMutation.isPending && (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    در حال تحلیل صدای ضبط شده...
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="url" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="url">آدرس پادکست</Label>
                  <Input
                    id="url"
                    type="url"
                    placeholder="https://example.com/podcast.mp3"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    dir="ltr"
                    data-testid="input-podcast-url"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="title-url">عنوان</Label>
                  <Input
                    id="title-url"
                    placeholder="عنوان پادکست"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    data-testid="input-podcast-title"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description-url">توضیحات (اختیاری)</Label>
                  <Textarea
                    id="description-url"
                    placeholder="توضیحات درباره این پادکست..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="resize-none"
                    data-testid="input-podcast-description"
                  />
                </div>
                
                <Button 
                  onClick={handleAnalyzeUrl} 
                  disabled={isAnalyzing || !url || !title}
                  className="w-full"
                  data-testid="button-analyze-url"
                >
                  {analyzeMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                      در حال تحلیل...
                    </>
                  ) : (
                    <>
                      <Brain className="h-4 w-4 ml-2" />
                      تحلیل و یادگیری
                    </>
                  )}
                </Button>
              </TabsContent>
              
              <TabsContent value="upload" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="file">فایل صوتی</Label>
                  <div className="border-2 border-dashed rounded-md p-6 text-center">
                    <input
                      ref={fileInputRef}
                      id="file"
                      type="file"
                      accept="audio/*"
                      onChange={handleFileSelect}
                      className="hidden"
                      data-testid="input-audio-file"
                    />
                    <Button 
                      variant="outline" 
                      onClick={() => fileInputRef.current?.click()}
                      data-testid="button-select-file"
                    >
                      <Mic className="h-4 w-4 ml-2" />
                      انتخاب فایل صوتی
                    </Button>
                    {selectedFile && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="title-upload">عنوان</Label>
                  <Input
                    id="title-upload"
                    placeholder="عنوان فایل صوتی"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    data-testid="input-upload-title"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description-upload">توضیحات (اختیاری)</Label>
                  <Textarea
                    id="description-upload"
                    placeholder="توضیحات درباره این فایل..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="resize-none"
                    data-testid="input-upload-description"
                  />
                </div>
                
                <Button 
                  onClick={handleUpload} 
                  disabled={isAnalyzing || !selectedFile || !title}
                  className="w-full"
                  data-testid="button-upload-analyze"
                >
                  {uploadMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                      در حال آپلود و تحلیل...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 ml-2" />
                      آپلود و تحلیل
                    </>
                  )}
                </Button>
              </TabsContent>
            </Tabs>
            
            {isAnalyzing && (
              <div className="mt-4 p-4 bg-muted rounded-md">
                <div className="flex items-center gap-2 mb-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm font-medium">در حال تحلیل صوت...</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  هوش مصنوعی در حال گوش دادن و یادگیری از احساسات، لحن و تکنیک‌های مکالمه است
                </p>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="h-5 w-5" />
              آموخته‌ها
            </CardTitle>
            <CardDescription>
              الگوهای یادگیری‌شده از پادکست‌ها
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : learnings.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Podcast className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>هنوز پادکستی برای یادگیری اضافه نشده است</p>
                <p className="text-sm mt-1">اولین پادکست خود را اضافه کنید</p>
              </div>
            ) : (
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {learnings.map((learning) => (
                    <LearningCard 
                      key={learning.id} 
                      learning={learning}
                      onDelete={() => deleteMutation.mutate(learning.id)}
                      isDeleting={deleteMutation.isPending}
                    />
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
      
      {learnings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              خلاصه یادگیری‌ها
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LearningsSummary learnings={learnings} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function LearningCard({ 
  learning, 
  onDelete, 
  isDeleting 
}: { 
  learning: PodcastLearning; 
  onDelete: () => void;
  isDeleting: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <div className="border rounded-md p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-medium truncate">{learning.title}</h4>
          {learning.description && (
            <p className="text-sm text-muted-foreground line-clamp-1">{learning.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge variant={learning.qualityScore && learning.qualityScore >= 70 ? "default" : "secondary"}>
            {learning.qualityScore || 50}%
          </Badge>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onDelete}
            disabled={isDeleting}
            data-testid={`button-delete-learning-${learning.id}`}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{learning.dialectStyle || 'تهرانی'}</Badge>
        <Badge variant="outline">{learning.dominantEmotion || 'خنثی'}</Badge>
        <Badge variant="outline">{learning.formalityLevel || 'رسمی'}</Badge>
      </div>
      
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => setExpanded(!expanded)}
        className="w-full"
        data-testid={`button-expand-learning-${learning.id}`}
      >
        {expanded ? "کمتر" : "جزئیات بیشتر"}
      </Button>
      
      {expanded && (
        <div className="space-y-4 pt-2">
          <Separator />
          
          {learning.emotionBreakdown && Array.isArray(learning.emotionBreakdown) && learning.emotionBreakdown.length > 0 && (
            <div>
              <h5 className="text-sm font-medium mb-2">تفکیک احساسات</h5>
              <div className="space-y-2">
                {(learning.emotionBreakdown as any[]).map((emotion, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-sm w-20">{emotion.persianLabel}</span>
                    <Progress value={emotion.percentage} className="flex-1" />
                    <span className="text-sm text-muted-foreground w-10">{emotion.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {learning.effectivePhrases && Array.isArray(learning.effectivePhrases) && learning.effectivePhrases.length > 0 && (
            <div>
              <h5 className="text-sm font-medium mb-2">عبارات موثر</h5>
              <div className="space-y-1">
                {(learning.effectivePhrases as any[]).slice(0, 5).map((phrase, idx) => (
                  <div key={idx} className="text-sm p-2 bg-muted rounded flex items-center gap-2">
                    <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />
                    <span>"{phrase.phrase}"</span>
                    <Badge variant="secondary" className="mr-auto text-xs">{phrase.useCase}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {learning.conversationTechniques && Array.isArray(learning.conversationTechniques) && learning.conversationTechniques.length > 0 && (
            <div>
              <h5 className="text-sm font-medium mb-2">تکنیک‌های مکالمه</h5>
              <div className="grid grid-cols-2 gap-2">
                {(learning.conversationTechniques as any[]).slice(0, 4).map((tech, idx) => (
                  <div key={idx} className="text-sm p-2 bg-muted rounded">
                    <div className="font-medium">{tech.persianName}</div>
                    <div className="text-xs text-muted-foreground">{tech.description}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {learning.tags && Array.isArray(learning.tags) && learning.tags.length > 0 && (
            <div>
              <h5 className="text-sm font-medium mb-2">تگ‌ها</h5>
              <div className="flex flex-wrap gap-1">
                {learning.tags.map((tag, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs">{tag}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LearningsSummary({ learnings }: { learnings: PodcastLearning[] }) {
  const totalPhrases = learnings.reduce((sum, l) => {
    const phrases = l.effectivePhrases as any[] | null;
    return sum + (phrases?.length || 0);
  }, 0);
  
  const totalTechniques = learnings.reduce((sum, l) => {
    const techniques = l.conversationTechniques as any[] | null;
    return sum + (techniques?.length || 0);
  }, 0);
  
  const avgQuality = learnings.reduce((sum, l) => sum + (l.qualityScore || 50), 0) / learnings.length;
  
  const emotionCounts: Record<string, number> = {};
  learnings.forEach((l) => {
    if (l.dominantEmotion) {
      emotionCounts[l.dominantEmotion] = (emotionCounts[l.dominantEmotion] || 0) + 1;
    }
  });
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="text-center p-4 bg-muted rounded-md">
        <div className="text-2xl font-bold">{learnings.length}</div>
        <div className="text-sm text-muted-foreground">پادکست</div>
      </div>
      <div className="text-center p-4 bg-muted rounded-md">
        <div className="text-2xl font-bold">{totalPhrases}</div>
        <div className="text-sm text-muted-foreground">عبارت موثر</div>
      </div>
      <div className="text-center p-4 bg-muted rounded-md">
        <div className="text-2xl font-bold">{totalTechniques}</div>
        <div className="text-sm text-muted-foreground">تکنیک مکالمه</div>
      </div>
      <div className="text-center p-4 bg-muted rounded-md">
        <div className="text-2xl font-bold">{Math.round(avgQuality)}%</div>
        <div className="text-sm text-muted-foreground">میانگین کیفیت</div>
      </div>
    </div>
  );
}
