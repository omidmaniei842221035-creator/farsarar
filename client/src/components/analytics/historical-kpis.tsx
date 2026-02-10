import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  BarChart3, 
  Phone, 
  PhoneIncoming, 
  PhoneMissed,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  MessageSquare
} from "lucide-react";
import type { CallLog, ConversationAnalysis } from "@shared/schema";

interface HistoricalKPIsProps {
  callLogs: CallLog[];
  analyses: ConversationAnalysis[];
}

export function HistoricalKPIs({ callLogs = [], analyses = [] }: HistoricalKPIsProps) {
  const safeLogs = callLogs || [];
  const safeAnalyses = analyses || [];
  
  const totalCalls = safeLogs.length;
  const answeredCalls = safeLogs.filter(l => l.transcript && l.transcript.length > 20).length;
  const responseRate = totalCalls > 0 ? Math.round((answeredCalls / totalCalls) * 100) : 0;
  
  const sentimentTrend = safeAnalyses.slice(-5).map(a => a.sentimentScore ?? 0);
  const avgSentiment = sentimentTrend.length > 0 
    ? Math.round(sentimentTrend.reduce((a, b) => a + b, 0) / sentimentTrend.length)
    : 0;
  const sentimentDirection = sentimentTrend.length >= 2 
    ? sentimentTrend[sentimentTrend.length - 1] > sentimentTrend[0] ? "up" : "down"
    : "stable";

  const warningResponses = safeAnalyses.filter(a => 
    a.overallSentiment === "hostile" || a.overallSentiment === "negative"
  ).length;
  const positiveResponses = safeAnalyses.filter(a => a.overallSentiment === "positive").length;

  const timelineEvents = [...safeLogs]
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 6)
    .map((log, i) => {
      const analysis = analyses.find(a => a.callLogId === log.id);
      return {
        id: log.id,
        date: log.createdAt ? new Date(log.createdAt).toLocaleDateString('fa-IR') : '',
        time: log.createdAt ? new Date(log.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '',
        hasTranscript: Boolean(log.transcript && log.transcript.length > 20),
        sentiment: analysis?.overallSentiment || "unknown",
        summary: log.summary || analysis?.aiSummary || "بدون خلاصه",
      };
    });

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "positive": return "bg-green-500";
      case "neutral": return "bg-gray-400";
      case "negative": return "bg-yellow-500";
      case "hostile": return "bg-red-500";
      default: return "bg-muted";
    }
  };

  return (
    <Card className="overflow-visible">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 size={18} className="text-primary" />
          عملکرد تاریخی
        </CardTitle>
        <CardDescription>شاخص‌های کلیدی در طول زمان</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-4 gap-2">
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <div className="flex items-center justify-center mb-1">
              <Phone size={16} className="text-primary" />
            </div>
            <div className="text-xl font-bold" data-testid="text-total-calls">{totalCalls}</div>
            <p className="text-xs text-muted-foreground">کل تماس‌ها</p>
          </div>
          
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <div className="flex items-center justify-center mb-1">
              <PhoneIncoming size={16} className="text-green-500" />
            </div>
            <div className="text-xl font-bold text-green-600 dark:text-green-400" data-testid="text-response-rate">
              {responseRate}%
            </div>
            <p className="text-xs text-muted-foreground">پاسخ‌گویی</p>
          </div>
          
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <div className="flex items-center justify-center mb-1">
              {sentimentDirection === "up" ? (
                <TrendingUp size={16} className="text-green-500" />
              ) : sentimentDirection === "down" ? (
                <TrendingDown size={16} className="text-red-500" />
              ) : (
                <MessageSquare size={16} className="text-gray-500" />
              )}
            </div>
            <div className={`text-xl font-bold ${
              avgSentiment > 20 ? "text-green-600 dark:text-green-400" :
              avgSentiment < -20 ? "text-red-600 dark:text-red-400" :
              "text-muted-foreground"
            }`} data-testid="text-avg-sentiment">
              {avgSentiment > 0 ? "+" : ""}{avgSentiment}
            </div>
            <p className="text-xs text-muted-foreground">میانگین احساس</p>
          </div>
          
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-xs">{positiveResponses}</span>
              <div className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-xs">{warningResponses}</span>
            </div>
            <div className="text-xl font-bold" data-testid="text-analyses-count">{analyses.length}</div>
            <p className="text-xs text-muted-foreground">تحلیل‌ها</p>
          </div>
        </div>

        <div className="pt-3 border-t">
          <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
            <Calendar size={12} />
            تایم‌لاین تعاملات:
          </p>
          <ScrollArea className="h-[150px]">
            <div className="space-y-2">
              {timelineEvents.length > 0 ? timelineEvents.map((event) => (
                <div 
                  key={event.id}
                  className="flex items-start gap-3 p-2 rounded-lg hover-elevate bg-muted/30"
                >
                  <div className="flex flex-col items-center gap-1">
                    <div className={`w-3 h-3 rounded-full ${getSentimentColor(event.sentiment)}`} />
                    <div className="w-px h-full bg-border" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock size={10} />
                      <span>{event.date}</span>
                      <span>{event.time}</span>
                      {!event.hasTranscript && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                          <PhoneMissed size={10} className="ml-1" />
                          بی‌پاسخ
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm truncate mt-1">{event.summary}</p>
                  </div>
                </div>
              )) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p className="text-sm">هنوز تماسی ثبت نشده</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  );
}
