import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Layout } from "@/components/layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Customer, CallLog, PaymentPromise, ConversationAnalysis } from "@shared/schema";
import {
  BehavioralRadar,
  EmotionTimeline,
  PaymentIntentGauge,
  RiskEngine,
  AiSummaryCard,
  NextBestAction,
  HistoricalKPIs,
} from "@/components/analytics";
import { 
  User, 
  Phone, 
  CreditCard, 
  Calendar, 
  Brain, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  BarChart3,
  Target,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Activity,
  Shield
} from "lucide-react";

export default function CustomerProfile() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const customerId = Number(id);

  const { data: customer, isLoading: customerLoading } = useQuery<Customer>({
    queryKey: ['/api/customers', customerId],
  });

  const { data: callLogs = [], isLoading: logsLoading } = useQuery<CallLog[]>({
    queryKey: ['/api/customers', customerId, 'logs'],
  });

  const { data: promises = [] } = useQuery<PaymentPromise[]>({
    queryKey: ['/api/customers', customerId, 'promises'],
  });

  const { data: analyses = [] } = useQuery<ConversationAnalysis[]>({
    queryKey: ['/api/customers', customerId, 'analyses'],
  });

  const analyzeMutation = useMutation({
    mutationFn: async (callLogId: number) => {
      const res = await apiRequest('POST', `/api/customers/${customerId}/analyze`, { callLogId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/customers', customerId] });
      queryClient.invalidateQueries({ queryKey: ['/api/customers', customerId, 'analyses'] });
      toast({ title: "تحلیل انجام شد", description: "پروفایل مشتری بروزرسانی شد" });
    },
    onError: () => {
      toast({ title: "خطا", description: "تحلیل مکالمه با مشکل مواجه شد", variant: "destructive" });
    },
  });

  if (customerLoading) {
    return (
      <Layout>
        <div className="p-6 flex items-center justify-center">
          <RefreshCw className="animate-spin" size={24} />
        </div>
      </Layout>
    );
  }

  if (!customer) {
    return (
      <Layout>
        <div className="p-6 text-center">
          <p className="text-muted-foreground">مشتری یافت نشد</p>
          <Link href="/">
            <Button variant="ghost">بازگشت به داشبورد</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const formatCurrency = (amount: string | null | undefined) => {
    if (!amount) return "نامشخص";
    const num = parseFloat(amount);
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)} میلیون تومان`;
    if (num >= 1000) return `${(num / 1000).toFixed(0)} هزار تومان`;
    return `${num} تومان`;
  };

  const formatDate = (date: string | Date | null | undefined) => {
    if (!date) return "نامشخص";
    return new Date(date).toLocaleDateString('fa-IR');
  };

  const getStatusBadge = (status: string | null | undefined) => {
    const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      pending: { label: "در انتظار", variant: "secondary" },
      contacted: { label: "تماس گرفته شده", variant: "outline" },
      promised_to_pay: { label: "قول پرداخت", variant: "default" },
      paid: { label: "پرداخت شده", variant: "default" },
      unreachable: { label: "غیرقابل دسترس", variant: "destructive" },
    };
    const s = statusMap[status || "pending"];
    return <Badge variant={s.variant}>{s.label}</Badge>;
  };

  const getPersonalityLabel = (type: string | null | undefined) => {
    const labels: Record<string, string> = {
      avoider: "فراری",
      hardship: "مشکل مالی",
      forgetful: "فراموشکار",
      negotiator: "چانه‌زن",
      angry: "عصبانی",
      disputer: "منکر بدهی",
    };
    return labels[type || ""] || "نامشخص";
  };

  const getEmotionalStateLabel = (state: string | null | undefined) => {
    const labels: Record<string, string> = {
      calm: "آرام",
      stressed: "استرسی",
      angry: "عصبانی",
      defensive: "تدافعی",
      cooperative: "همکار",
    };
    return labels[state || ""] || "نامشخص";
  };

  const getPromiseStatusIcon = (status: string) => {
    switch (status) {
      case "fulfilled": return <CheckCircle className="text-green-600" size={16} />;
      case "broken": return <XCircle className="text-destructive" size={16} />;
      case "partial": return <AlertTriangle className="text-yellow-600" size={16} />;
      default: return <Clock className="text-muted-foreground" size={16} />;
    }
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto space-y-6" dir="rtl">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-primary/10 rounded-full">
              <User className="text-primary" size={32} />
            </div>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-customer-name">{customer.name}</h1>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone size={14} />
                <span data-testid="text-phone">{customer.phoneNumber}</span>
              </div>
              {customer.nationalId && (
                <div className="text-sm text-muted-foreground mt-1">
                  کد ملی: <span data-testid="text-national-id">{customer.nationalId}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(customer.status)}
            <Link href={`/call/${customer.id}`}>
              <Button data-testid="button-start-call">
                <Phone size={16} className="ml-2" />
                شروع تماس
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CreditCard size={16} />
                بدهی معوق
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-destructive" data-testid="text-debt-amount">
                {formatCurrency(customer.debtAmount)}
              </p>
              {customer.overdueInstallments && (
                <p className="text-sm text-muted-foreground">
                  {customer.overdueInstallments} قسط معوق
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp size={16} />
                مبلغ کل تسهیلات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold" data-testid="text-total-loan">
                {formatCurrency(customer.totalLoanAmount)}
              </p>
              {customer.totalInstallments && (
                <p className="text-sm text-muted-foreground">
                  {customer.paidInstallments || 0} از {customer.totalInstallments} قسط
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Target size={16} />
                قصد پرداخت
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold" data-testid="text-intent-score">
                  {customer.paymentIntentScore ?? "—"}%
                </p>
              </div>
              <Progress 
                value={customer.paymentIntentScore || 0} 
                className="h-2 mt-2"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle size={16} />
                سطح ریسک
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold" data-testid="text-risk-score">
                {customer.riskScore ?? 0}%
              </p>
              <Progress 
                value={customer.riskScore || 0} 
                className="h-2 mt-2"
              />
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="analysis" className="space-y-4">
          <TabsList>
            <TabsTrigger value="analysis" data-testid="tab-analysis">
              <Brain className="ml-2" size={16} />
              تحلیل روانشناختی
            </TabsTrigger>
            <TabsTrigger value="promises" data-testid="tab-promises">
              <Calendar className="ml-2" size={16} />
              وعده‌های پرداخت
            </TabsTrigger>
            <TabsTrigger value="calls" data-testid="tab-calls">
              <MessageSquare className="ml-2" size={16} />
              تاریخچه تماس
            </TabsTrigger>
            <TabsTrigger value="loan" data-testid="tab-loan">
              <CreditCard className="ml-2" size={16} />
              جزئیات تسهیلات
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analysis" className="space-y-6">
            {/* Row 0: DISC Behavioral Insights */}
            {customer.discPersonality && (
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <Brain size={18} />
                    تحلیل رفتاری پیشرفته (DISC)
                  </CardTitle>
                  <CardDescription>تحلیل تیپ شخصیتی و استراتژی روانی مشتری</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                          customer.discPersonality === 'D' ? 'bg-red-500' :
                          customer.discPersonality === 'I' ? 'bg-yellow-500' :
                          customer.discPersonality === 'S' ? 'bg-green-500' : 'bg-blue-500'
                        }`}>
                          {customer.discPersonality}
                        </div>
                        <div>
                          <p className="font-semibold">
                            {customer.discPersonality === 'D' ? 'سلطه‌گر (Dominance)' :
                             customer.discPersonality === 'I' ? 'تأثیرگذار (Influence)' :
                             customer.discPersonality === 'S' ? 'ثابت‌قدم (Steadiness)' : 'وظیفه‌شناس (Conscientiousness)'}
                          </p>
                          <p className="text-xs text-muted-foreground">{customer.discDescription}</p>
                        </div>
                      </div>
                      {customer.discTraits && customer.discTraits.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {customer.discTraits.map((trait, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{trait}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm flex items-center gap-1">
                        <AlertTriangle size={14} className="text-yellow-600" />
                        نقاط درد مشتری
                      </h4>
                      {customer.painPoints && customer.painPoints.length > 0 ? (
                        <div className="space-y-1">
                          {customer.mainPainPoint && (
                            <Badge variant="destructive" className="text-xs">
                              {customer.mainPainPoint} (شدت: {customer.painPointSeverity}/10)
                            </Badge>
                          )}
                          <div className="flex flex-wrap gap-1">
                            {customer.painPoints.filter(p => p !== customer.mainPainPoint).map((point, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">{point}</Badge>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">نقطه درد مشخصی تشخیص داده نشده</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm flex items-center gap-1">
                        <Target size={14} className="text-green-600" />
                        تحلیل نیت پرداخت
                      </h4>
                      <div className="flex items-center gap-2">
                        <Progress value={customer.intentConfidence || 0} className="flex-1 h-2" />
                        <span className="text-xs font-medium">{customer.intentConfidence || 0}%</span>
                      </div>
                      {customer.intentRationale && (
                        <p className="text-xs text-muted-foreground">{customer.intentRationale}</p>
                      )}
                      {customer.intentSignals && customer.intentSignals.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {customer.intentSignals.slice(0, 3).map((signal, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{signal}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {customer.psychNextAction && (
                    <div className="mt-4 p-3 bg-background rounded-lg border">
                      <h4 className="font-medium text-sm flex items-center gap-1 mb-2">
                        <Sparkles size={14} className="text-primary" />
                        استراتژی روانی تماس بعدی
                      </h4>
                      <p className="text-sm">{customer.psychNextAction}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        {customer.persuasionTechnique && (
                          <span>تکنیک: {
                            customer.persuasionTechnique === 'empathy' ? 'همدردی' :
                            customer.persuasionTechnique === 'social_proof' ? 'تأیید اجتماعی' :
                            customer.persuasionTechnique === 'scarcity' ? 'کمیابی' : 'اقتدار'
                          }</span>
                        )}
                        {customer.negotiationApproach && (
                          <span>رویکرد: {
                            customer.negotiationApproach === 'soft' ? 'نرم' :
                            customer.negotiationApproach === 'balanced' ? 'متعادل' : 'قاطع'
                          }</span>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Row 1: Behavioral Profile + Next Best Action */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <BehavioralRadar
                cooperationLevel={customer.cooperationLevel ?? 50}
                paymentIntentScore={customer.paymentIntentScore ?? 50}
                riskScore={customer.riskScore ?? 0}
                emotionalState={customer.emotionalState}
                personalityType={customer.personalityType}
              />
              <div className="lg:col-span-2">
                <NextBestAction customer={customer} />
              </div>
            </div>

            {/* Row 2: Emotion Analysis + Payment Intent + Risk Engine */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <EmotionTimeline analyses={analyses} />
              <PaymentIntentGauge
                paymentIntentScore={customer.paymentIntentScore}
                promises={promises}
                analyses={analyses}
                excusesUsed={analyses[analyses.length - 1]?.excusesUsed || []}
              />
              <RiskEngine
                riskScore={customer.riskScore ?? 0}
                callLogs={callLogs}
                analyses={analyses}
                emotionalState={customer.emotionalState}
                personalityType={customer.personalityType}
              />
            </div>

            {/* Row 3: AI Summary + Historical KPIs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <AiSummaryCard
                latestCallLog={callLogs[callLogs.length - 1]}
                latestAnalysis={analyses[analyses.length - 1]}
                lastAnalysisSummary={customer.lastAnalysisSummary}
                keyPhrases={customer.keyPhrases}
              />
              <HistoricalKPIs callLogs={callLogs} analyses={analyses} />
            </div>

            {analyses.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 size={18} />
                    تاریخچه تحلیل‌ها
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <div className="space-y-3">
                      {analyses.map((analysis) => (
                        <div key={analysis.id} className="p-3 border rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant={
                              analysis.overallSentiment === "positive" ? "default" :
                              analysis.overallSentiment === "hostile" ? "destructive" : "secondary"
                            }>
                              {analysis.overallSentiment === "positive" ? "مثبت" :
                               analysis.overallSentiment === "negative" ? "منفی" :
                               analysis.overallSentiment === "hostile" ? "خصمانه" : "خنثی"}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(analysis.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm">{analysis.aiSummary}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span>قصد پرداخت: {analysis.paymentIntentScore}%</span>
                            <span>احساسات: {analysis.sentimentScore}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="promises" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar size={18} />
                  وعده‌های پرداخت
                </CardTitle>
                <CardDescription>تعهدات مشتری و نتیجه آنها</CardDescription>
              </CardHeader>
              <CardContent>
                {promises.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">هنوز وعده‌ای ثبت نشده</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {promises.map((promise) => (
                      <div key={promise.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {getPromiseStatusIcon(promise.status || "pending")}
                          <div>
                            <p className="font-medium">{formatCurrency(promise.promisedAmount)}</p>
                            <p className="text-sm text-muted-foreground">
                              سررسید: {formatDate(promise.promisedDate)}
                            </p>
                          </div>
                        </div>
                        <div className="text-left">
                          <Badge variant={
                            promise.status === "fulfilled" ? "default" :
                            promise.status === "broken" ? "destructive" :
                            promise.status === "partial" ? "secondary" : "outline"
                          }>
                            {promise.status === "fulfilled" ? "انجام شده" :
                             promise.status === "broken" ? "نقض شده" :
                             promise.status === "partial" ? "نیمه‌کاره" : "در انتظار"}
                          </Badge>
                          {promise.actualAmount && (
                            <p className="text-xs text-muted-foreground mt-1">
                              پرداختی: {formatCurrency(promise.actualAmount)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calls" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare size={18} />
                  تاریخچه تماس‌ها
                </CardTitle>
                <CardDescription>مکالمات قبلی و تحلیل آنها</CardDescription>
              </CardHeader>
              <CardContent>
                {logsLoading ? (
                  <div className="flex justify-center py-8">
                    <RefreshCw className="animate-spin" size={24} />
                  </div>
                ) : callLogs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">هنوز تماسی ثبت نشده</p>
                  </div>
                ) : (
                  <ScrollArea className="h-96">
                    <div className="space-y-3">
                      {callLogs.map((log) => (
                        <div key={log.id} className="p-3 border rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant={
                              log.sentiment === "positive" ? "default" :
                              log.sentiment === "angry" ? "destructive" : "secondary"
                            }>
                              {log.sentiment === "positive" ? "مثبت" :
                               log.sentiment === "negative" ? "منفی" :
                               log.sentiment === "angry" ? "عصبانی" : "خنثی"}
                            </Badge>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {formatDate(log.createdAt)}
                              </span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => analyzeMutation.mutate(log.id)}
                                disabled={analyzeMutation.isPending}
                                data-testid={`button-analyze-${log.id}`}
                              >
                                {analyzeMutation.isPending ? (
                                  <RefreshCw className="animate-spin" size={14} />
                                ) : (
                                  <Brain size={14} />
                                )}
                                <span className="mr-1">تحلیل</span>
                              </Button>
                            </div>
                          </div>
                          {log.summary && (
                            <p className="text-sm text-muted-foreground mb-2">{log.summary}</p>
                          )}
                          {log.transcript && (
                            <details className="text-sm">
                              <summary className="cursor-pointer text-primary">مشاهده متن مکالمه</summary>
                              <pre className="mt-2 p-2 bg-muted rounded text-xs whitespace-pre-wrap">
                                {log.transcript}
                              </pre>
                            </details>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="loan" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard size={18} />
                  جزئیات تسهیلات
                </CardTitle>
                <CardDescription>اطلاعات وام و اقساط</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">مبلغ کل تسهیلات</p>
                      <p className="text-xl font-bold">{formatCurrency(customer.totalLoanAmount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">مبلغ هر قسط</p>
                      <p className="text-xl font-bold">{formatCurrency(customer.installmentAmount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">بدهی معوق فعلی</p>
                      <p className="text-xl font-bold text-destructive">{formatCurrency(customer.debtAmount)}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">تعداد اقساط</p>
                      <p className="text-xl font-bold">
                        {customer.paidInstallments || 0} / {customer.totalInstallments || "—"}
                      </p>
                      {customer.totalInstallments && (
                        <Progress 
                          value={((customer.paidInstallments || 0) / customer.totalInstallments) * 100} 
                          className="h-2 mt-2"
                        />
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">اقساط معوق</p>
                      <p className="text-xl font-bold text-destructive">
                        {customer.overdueInstallments || 0} قسط
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">سررسید قسط بعدی</p>
                      <p className="text-xl font-bold">{formatDate(customer.nextInstallmentDate)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
