import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { 
  Brain, 
  TrendingUp, 
  MessageSquare, 
  Star, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Activity,
  ArrowRight,
  Home
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AiSkill {
  id: number;
  skillName: string;
  skillNameFa: string;
  description: string;
  currentScore: number;
  successCount: number;
  failureCount: number;
  totalCalls: number;
  lastUpdated: string;
}

interface CallEvaluation {
  id: number;
  callLogId: number;
  customerId: number;
  calmingScore: number;
  commitmentScore: number;
  summarizingScore: number;
  excuseHandlingScore: number;
  empathyScore: number;
  forbiddenPhraseUsed: boolean;
  emotionImproved: boolean;
  callOutcome: string;
  evaluationNotes: string;
  createdAt: string;
}

interface LearningLog {
  id: number;
  learningType: string;
  skillAffected: string;
  previousValue: string;
  newValue: string;
  changeReason: string;
  sourceType: string;
  expectedImprovement: string;
  createdAt: string;
}

interface PendingCall {
  id: number;
  customerId: number;
  transcript: string;
  sentiment: string;
  summary: string;
  createdAt: string;
  customerName?: string;
}

interface LearningStats {
  weeklyLearnings: number;
  skillImprovements: { skill: string; change: number }[];
  weakestSkill: string;
  strongestSkill: string;
}

export default function LearningDashboard() {
  const { toast } = useToast();
  const [selectedCall, setSelectedCall] = useState<PendingCall | null>(null);
  const [reviewScore, setReviewScore] = useState(3);
  const [empathyScore, setEmpathyScore] = useState(3);
  const [effectivenessScore, setEffectivenessScore] = useState(3);
  const [positiveNotes, setPositiveNotes] = useState("");
  const [improvementNotes, setImprovementNotes] = useState("");

  const { data: skills, isLoading: skillsLoading } = useQuery<AiSkill[]>({
    queryKey: ["/api/learning/skills"],
  });

  const { data: stats } = useQuery<LearningStats>({
    queryKey: ["/api/learning/stats"],
  });

  const { data: logs } = useQuery<LearningLog[]>({
    queryKey: ["/api/learning/logs"],
  });

  const { data: pendingCalls } = useQuery<PendingCall[]>({
    queryKey: ["/api/learning/pending-reviews"],
  });

  const { data: evaluations } = useQuery<CallEvaluation[]>({
    queryKey: ["/api/learning/evaluations"],
  });

  const submitReviewMutation = useMutation({
    mutationFn: async (data: {
      callLogId: number;
      overallScore: number;
      empathyScore: number;
      effectivenessScore: number;
      positiveNotes: string;
      improvementNotes: string;
    }) => {
      return apiRequest("POST", "/api/learning/human-review", data);
    },
    onSuccess: () => {
      toast({
        title: "نظر ثبت شد",
        description: "نظر شما برای بهبود سیستم هوش مصنوعی ثبت شد",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/skills"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/pending-reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/evaluations"] });
      setSelectedCall(null);
      resetReviewForm();
    },
    onError: () => {
      toast({
        title: "خطا",
        description: "مشکلی در ثبت نظر پیش آمد",
        variant: "destructive",
      });
    },
  });

  const evaluateCallMutation = useMutation({
    mutationFn: async (callLogId: number) => {
      return apiRequest("POST", `/api/learning/evaluate/${callLogId}`);
    },
    onSuccess: () => {
      toast({
        title: "ارزیابی انجام شد",
        description: "تماس با موفقیت ارزیابی شد",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/skills"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/pending-reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning/evaluations"] });
    },
    onError: () => {
      toast({
        title: "خطا",
        description: "مشکلی در ارزیابی تماس پیش آمد",
        variant: "destructive",
      });
    },
  });

  const resetReviewForm = () => {
    setReviewScore(3);
    setEmpathyScore(3);
    setEffectivenessScore(3);
    setPositiveNotes("");
    setImprovementNotes("");
  };

  const handleSubmitReview = () => {
    if (!selectedCall) return;
    submitReviewMutation.mutate({
      callLogId: selectedCall.id,
      overallScore: reviewScore,
      empathyScore,
      effectivenessScore,
      positiveNotes,
      improvementNotes,
    });
  };

  const getSkillColor = (score: number) => {
    if (score >= 70) return "text-green-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getSkillBgColor = (score: number) => {
    if (score >= 70) return "bg-green-500";
    if (score >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="container mx-auto p-6 space-y-6" dir="rtl">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button 
              variant="ghost" 
              size="icon"
              className="ml-2"
              data-testid="button-back-to-dashboard"
            >
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
          <Brain className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">داشبورد یادگیری هوش مصنوعی</h1>
            <p className="text-muted-foreground">پایش و بهبود عملکرد سیستم</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button
              variant="outline"
              data-testid="button-home"
            >
              <Home className="w-4 h-4 ml-2" />
              بازگشت به منوی اصلی
            </Button>
          </Link>
          <Button
            variant="outline"
            onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/learning"] })}
            data-testid="button-refresh-learning"
          >
            <RefreshCw className="w-4 h-4 ml-2" />
            بروزرسانی
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Activity className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">یادگیری این هفته</p>
                <p className="text-2xl font-bold" data-testid="text-weekly-learnings">
                  {stats?.weeklyLearnings ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">قوی‌ترین مهارت</p>
                <p className="text-lg font-bold" data-testid="text-strongest-skill">
                  {stats?.strongestSkill ?? "نامشخص"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-100 dark:bg-red-900 rounded-lg">
                <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">ضعیف‌ترین مهارت</p>
                <p className="text-lg font-bold" data-testid="text-weakest-skill">
                  {stats?.weakestSkill ?? "نامشخص"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <Brain className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">تعداد ارزیابی‌ها</p>
                <p className="text-2xl font-bold" data-testid="text-evaluations-count">
                  {evaluations?.length ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="skills" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 gap-1">
          <TabsTrigger value="skills" data-testid="tab-skills">مهارت‌های AI</TabsTrigger>
          <TabsTrigger value="review" data-testid="tab-review">نظردهی انسانی</TabsTrigger>
          <TabsTrigger value="evaluations" data-testid="tab-evaluations">ارزیابی‌ها</TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">تاریخچه یادگیری</TabsTrigger>
        </TabsList>

        <TabsContent value="skills" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>مهارت‌های سیستم هوش مصنوعی</CardTitle>
              <CardDescription>
                امتیاز هر مهارت بر اساس عملکرد در تماس‌های واقعی محاسبه می‌شود
              </CardDescription>
            </CardHeader>
            <CardContent>
              {skillsLoading ? (
                <div className="text-center py-8">در حال بارگذاری...</div>
              ) : (
                <div className="space-y-6">
                  {skills?.map((skill) => (
                    <div key={skill.id} className="space-y-2" data-testid={`skill-${skill.skillName}`}>
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{skill.skillNameFa}</span>
                          <Badge variant="outline" className="text-xs">
                            {skill.totalCalls} تماس
                          </Badge>
                        </div>
                        <span className={`font-bold ${getSkillColor(skill.currentScore)}`}>
                          {skill.currentScore}%
                        </span>
                      </div>
                      <Progress 
                        value={skill.currentScore} 
                        className={`h-3 ${getSkillBgColor(skill.currentScore)}`}
                      />
                      <div className="flex items-center justify-between gap-4 flex-wrap text-sm text-muted-foreground">
                        <span>{skill.description}</span>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <CheckCircle className="w-4 h-4 text-green-500" />
                            {skill.successCount}
                          </span>
                          <span className="flex items-center gap-1">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            {skill.failureCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="review" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>تماس‌های منتظر بررسی</CardTitle>
              <CardDescription>
                تماس‌هایی که نیاز به نظر انسانی دارند برای بهبود دقت AI
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!pendingCalls || pendingCalls.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  هیچ تماسی منتظر بررسی نیست
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-4">
                    {pendingCalls.map((call) => (
                      <Card key={call.id} className="p-4" data-testid={`pending-call-${call.id}`}>
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <MessageSquare className="w-4 h-4" />
                              <span className="font-medium">تماس #{call.id}</span>
                              <Badge variant={
                                call.sentiment === "positive" ? "default" :
                                call.sentiment === "negative" ? "destructive" : "secondary"
                              }>
                                {call.sentiment === "positive" ? "مثبت" :
                                 call.sentiment === "negative" ? "منفی" : "خنثی"}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {call.summary || call.transcript?.slice(0, 100)}...
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {new Date(call.createdAt).toLocaleDateString("fa-IR")}
                            </div>
                          </div>
                          <div className="flex gap-2 flex-wrap">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => evaluateCallMutation.mutate(call.id)}
                              disabled={evaluateCallMutation.isPending}
                              data-testid={`button-evaluate-${call.id}`}
                            >
                              <Brain className="w-4 h-4 ml-1" />
                              ارزیابی AI
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  size="sm"
                                  onClick={() => setSelectedCall(call)}
                                  data-testid={`button-review-${call.id}`}
                                >
                                  <Star className="w-4 h-4 ml-1" />
                                  نظر دهید
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-lg" dir="rtl">
                                <DialogHeader>
                                  <DialogTitle>نظردهی به تماس #{call.id}</DialogTitle>
                                  <DialogDescription>
                                    نظر شما به بهبود عملکرد هوش مصنوعی کمک می‌کند
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <ScrollArea className="h-32 border rounded-md p-3">
                                    <p className="text-sm whitespace-pre-wrap">{call.transcript}</p>
                                  </ScrollArea>

                                  <div className="space-y-3">
                                    <div>
                                      <label className="text-sm font-medium block mb-2">
                                        امتیاز کلی (۱-۵)
                                      </label>
                                      <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map((score) => (
                                          <Button
                                            key={score}
                                            variant={reviewScore === score ? "default" : "outline"}
                                            size="icon"
                                            onClick={() => setReviewScore(score)}
                                            data-testid={`score-overall-${score}`}
                                          >
                                            {score}
                                          </Button>
                                        ))}
                                      </div>
                                    </div>

                                    <div>
                                      <label className="text-sm font-medium block mb-2">
                                        همدلی (۱-۵)
                                      </label>
                                      <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map((score) => (
                                          <Button
                                            key={score}
                                            variant={empathyScore === score ? "default" : "outline"}
                                            size="icon"
                                            onClick={() => setEmpathyScore(score)}
                                            data-testid={`score-empathy-${score}`}
                                          >
                                            {score}
                                          </Button>
                                        ))}
                                      </div>
                                    </div>

                                    <div>
                                      <label className="text-sm font-medium block mb-2">
                                        اثربخشی (۱-۵)
                                      </label>
                                      <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map((score) => (
                                          <Button
                                            key={score}
                                            variant={effectivenessScore === score ? "default" : "outline"}
                                            size="icon"
                                            onClick={() => setEffectivenessScore(score)}
                                            data-testid={`score-effectiveness-${score}`}
                                          >
                                            {score}
                                          </Button>
                                        ))}
                                      </div>
                                    </div>

                                    <div>
                                      <label className="text-sm font-medium block mb-2">
                                        نکات مثبت
                                      </label>
                                      <Textarea
                                        value={positiveNotes}
                                        onChange={(e) => setPositiveNotes(e.target.value)}
                                        placeholder="چه چیزی خوب بود؟"
                                        data-testid="input-positive-notes"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-sm font-medium block mb-2">
                                        نکات قابل بهبود
                                      </label>
                                      <Textarea
                                        value={improvementNotes}
                                        onChange={(e) => setImprovementNotes(e.target.value)}
                                        placeholder="چه چیزی می‌توانست بهتر باشد؟"
                                        data-testid="input-improvement-notes"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex gap-2 justify-end">
                                    <Button
                                      variant="outline"
                                      onClick={resetReviewForm}
                                    >
                                      پاک کردن
                                    </Button>
                                    <Button
                                      onClick={handleSubmitReview}
                                      disabled={submitReviewMutation.isPending}
                                      data-testid="button-submit-review"
                                    >
                                      {submitReviewMutation.isPending ? "در حال ثبت..." : "ثبت نظر"}
                                    </Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evaluations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>ارزیابی‌های انجام‌شده</CardTitle>
              <CardDescription>
                نتایج ارزیابی Coach AI برای هر تماس
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!evaluations || evaluations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  هنوز ارزیابی‌ای ثبت نشده
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-4">
                    {evaluations.map((evaluation) => (
                      <Card key={evaluation.id} className="p-4" data-testid={`evaluation-${evaluation.id}`}>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-4 flex-wrap">
                            <span className="font-medium">تماس #{evaluation.callLogId}</span>
                            <div className="flex items-center gap-2">
                              {evaluation.emotionImproved ? (
                                <Badge variant="default" className="flex items-center gap-1">
                                  <ThumbsUp className="w-3 h-3" />
                                  احساس بهبود یافت
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="flex items-center gap-1">
                                  <ThumbsDown className="w-3 h-3" />
                                  بدون بهبود
                                </Badge>
                              )}
                              {evaluation.forbiddenPhraseUsed && (
                                <Badge variant="destructive">عبارت ممنوع!</Badge>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-5 gap-2 text-center">
                            <div>
                              <p className="text-xs text-muted-foreground">آرام‌سازی</p>
                              <p className={`font-bold ${getSkillColor(evaluation.calmingScore)}`}>
                                {evaluation.calmingScore}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">تعهدگیری</p>
                              <p className={`font-bold ${getSkillColor(evaluation.commitmentScore)}`}>
                                {evaluation.commitmentScore}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">جمع‌بندی</p>
                              <p className={`font-bold ${getSkillColor(evaluation.summarizingScore)}`}>
                                {evaluation.summarizingScore}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">عبور از بهانه</p>
                              <p className={`font-bold ${getSkillColor(evaluation.excuseHandlingScore)}`}>
                                {evaluation.excuseHandlingScore}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">همدلی</p>
                              <p className={`font-bold ${getSkillColor(evaluation.empathyScore)}`}>
                                {evaluation.empathyScore}
                              </p>
                            </div>
                          </div>

                          {evaluation.evaluationNotes && (
                            <p className="text-sm text-muted-foreground border-t pt-2">
                              {evaluation.evaluationNotes}
                            </p>
                          )}

                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(evaluation.createdAt).toLocaleDateString("fa-IR")}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>تاریخچه یادگیری</CardTitle>
              <CardDescription>
                تغییرات و بهبودهای سیستم هوش مصنوعی
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!logs || logs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  هنوز یادگیری ثبت نشده
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-3">
                    {logs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-start gap-3 p-3 border rounded-lg"
                        data-testid={`log-${log.id}`}
                      >
                        <div className={`p-2 rounded-full ${
                          log.learningType === "human_review" 
                            ? "bg-purple-100 dark:bg-purple-900" 
                            : "bg-blue-100 dark:bg-blue-900"
                        }`}>
                          {log.learningType === "human_review" ? (
                            <Star className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                          ) : (
                            <Brain className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          )}
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-4 flex-wrap">
                            <span className="font-medium text-sm">{log.changeReason}</span>
                            <Badge variant="outline" className="text-xs">
                              {log.skillAffected}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {log.previousValue} → {log.newValue}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {log.expectedImprovement}
                          </p>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(log.createdAt).toLocaleDateString("fa-IR")}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
