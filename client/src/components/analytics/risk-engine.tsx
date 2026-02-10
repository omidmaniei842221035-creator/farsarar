import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Shield, ShieldAlert, ShieldCheck, PhoneOff, MessageSquare, Scale } from "lucide-react";
import type { CallLog, ConversationAnalysis } from "@shared/schema";

interface RiskEngineProps {
  riskScore: number;
  callLogs: CallLog[];
  analyses: ConversationAnalysis[];
  emotionalState?: string | null;
  personalityType?: string | null;
}

export function RiskEngine({ 
  riskScore, 
  callLogs = [], 
  analyses = [],
  emotionalState,
  personalityType 
}: RiskEngineProps) {
  const safeLogs = callLogs || [];
  const safeAnalyses = analyses || [];
  
  const missedCalls = safeLogs.filter(l => !l.transcript || l.transcript.length < 10).length;
  const totalCalls = safeLogs.length;
  
  const storyChanges = safeAnalyses.length > 1 ? safeAnalyses.filter((a, i, arr) => {
    if (i === 0) return false;
    const prev = arr[i - 1];
    return a.excusesUsed?.some(e => !prev.excusesUsed?.includes(e));
  }).length : 0;

  const defensiveReactions = safeAnalyses.filter(a => 
    a.overallSentiment === "hostile" || 
    a.overallSentiment === "negative"
  ).length;

  const escalationProbability = Math.min(100, 
    riskScore + 
    (missedCalls * 5) + 
    (storyChanges * 10) + 
    (defensiveReactions * 8)
  );

  const avoidancePattern = missedCalls >= 2 || personalityType === "avoider";

  const getRiskLevel = (score: number): { level: "low" | "medium" | "high"; color: string; label: string } => {
    if (score >= 70) return { level: "high", color: "text-red-600 dark:text-red-400", label: "بالا" };
    if (score >= 40) return { level: "medium", color: "text-yellow-600 dark:text-yellow-400", label: "متوسط" };
    return { level: "low", color: "text-green-600 dark:text-green-400", label: "پایین" };
  };

  const riskLevel = getRiskLevel(riskScore);
  const escalationLevel = getRiskLevel(escalationProbability);

  const TrafficLight = ({ level }: { level: "low" | "medium" | "high" }) => (
    <div className="flex gap-1">
      <div className={`w-4 h-4 rounded-full ${level === "high" ? "bg-red-500" : "bg-red-500/20"}`} />
      <div className={`w-4 h-4 rounded-full ${level === "medium" ? "bg-yellow-500" : "bg-yellow-500/20"}`} />
      <div className={`w-4 h-4 rounded-full ${level === "low" ? "bg-green-500" : "bg-green-500/20"}`} />
    </div>
  );

  const riskFlags = [
    { 
      active: missedCalls >= 2, 
      icon: <PhoneOff size={14} />, 
      label: "قطع تماس مکرر",
      count: missedCalls 
    },
    { 
      active: storyChanges >= 1, 
      icon: <MessageSquare size={14} />, 
      label: "تغییر داستان",
      count: storyChanges 
    },
    { 
      active: defensiveReactions >= 1, 
      icon: <ShieldAlert size={14} />, 
      label: "واکنش تدافعی",
      count: defensiveReactions 
    },
    { 
      active: avoidancePattern, 
      icon: <AlertTriangle size={14} />, 
      label: "الگوی اجتناب",
      count: null 
    },
  ];

  return (
    <Card className="overflow-visible">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Shield size={18} className="text-primary" />
          موتور ریسک رفتاری
        </CardTitle>
        <CardDescription>پیش‌بینی رفتار آینده</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-muted/50 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <TrafficLight level={riskLevel.level} />
            </div>
            <div className={`text-2xl font-bold ${riskLevel.color}`} data-testid="text-risk-level">
              {riskScore}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">سطح ریسک</p>
          </div>
          
          <div className="p-4 rounded-lg bg-muted/50 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Scale size={20} className={escalationLevel.color} />
            </div>
            <div className={`text-2xl font-bold ${escalationLevel.color}`} data-testid="text-escalation">
              {escalationProbability}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">احتمال ورود به حقوقی</p>
          </div>
        </div>

        <div className="pt-3 border-t">
          <p className="text-xs font-medium text-muted-foreground mb-2">پرچم‌های ریسک:</p>
          <div className="grid grid-cols-2 gap-2">
            {riskFlags.map((flag, i) => (
              <div 
                key={i}
                className={`p-2 rounded-lg flex items-center gap-2 text-xs ${
                  flag.active 
                    ? "bg-destructive/10 text-destructive border border-destructive/20" 
                    : "bg-muted/30 text-muted-foreground"
                }`}
              >
                {flag.icon}
                <span>{flag.label}</span>
                {flag.count !== null && flag.active && (
                  <Badge variant="destructive" className="text-[10px] px-1 py-0 ml-auto">
                    {flag.count}
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </div>

        {escalationProbability >= 60 && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <Scale size={16} />
              <span className="text-sm font-medium">هشدار مرحله حقوقی</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              احتمال بالای نیاز به اقدام قانونی - پیشنهاد: ارسال اخطاریه رسمی
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
