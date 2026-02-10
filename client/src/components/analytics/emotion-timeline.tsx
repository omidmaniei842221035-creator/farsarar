import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Area, AreaChart } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ConversationAnalysis } from "@shared/schema";
import { Activity, Smile, Frown, Meh, AlertCircle } from "lucide-react";

interface EmotionTimelineProps {
  analyses: ConversationAnalysis[];
}

const emotionIcons = {
  positive: <Smile className="text-green-500" size={16} />,
  neutral: <Meh className="text-yellow-500" size={16} />,
  negative: <Frown className="text-orange-500" size={16} />,
  hostile: <AlertCircle className="text-red-500" size={16} />,
};

const emotionLabels: Record<string, string> = {
  positive: "مثبت",
  neutral: "خنثی",
  negative: "منفی",
  hostile: "خصمانه",
};

export function EmotionTimeline({ analyses = [] }: EmotionTimelineProps) {
  const safeAnalyses = analyses || [];
  
  const chartData = safeAnalyses
    .slice(-10)
    .map((a, idx) => ({
      name: `تماس ${idx + 1}`,
      sentiment: a.sentimentScore ?? 0,
      intent: a.paymentIntentScore ?? 50,
      date: a.createdAt ? new Date(a.createdAt).toLocaleDateString('fa-IR') : '',
    }));

  const emotionBreakdown = {
    anger: safeAnalyses.filter(a => a.overallSentiment === "hostile").length,
    anxiety: safeAnalyses.filter(a => a.sentimentScore && a.sentimentScore < -20).length,
    hope: safeAnalyses.filter(a => a.overallSentiment === "positive").length,
    neutral: safeAnalyses.filter(a => a.overallSentiment === "neutral").length,
  };

  const latestSentiment = safeAnalyses.length > 0 ? safeAnalyses[safeAnalyses.length - 1]?.overallSentiment || "neutral" : "neutral";

  return (
    <Card className="overflow-visible">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity size={18} className="text-primary" />
              تحلیل احساسی
            </CardTitle>
            <CardDescription>روند احساسات در مکالمات</CardDescription>
          </div>
          <div className="flex items-center gap-1">
            {emotionIcons[latestSentiment as keyof typeof emotionIcons] || emotionIcons.neutral}
            <span className="text-sm font-medium">
              {emotionLabels[latestSentiment] || "نامشخص"}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length > 1 ? (
          <div className="h-[160px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="sentimentGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                />
                <YAxis 
                  domain={[-100, 100]}
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px"
                  }}
                  formatter={(value: number) => [value, "امتیاز احساس"]}
                />
                <Area
                  type="monotone"
                  dataKey="sentiment"
                  stroke="hsl(var(--primary))"
                  fillOpacity={1}
                  fill="url(#sentimentGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[160px] flex items-center justify-center text-muted-foreground">
            <p className="text-sm">داده کافی برای نمایش نمودار موجود نیست</p>
          </div>
        )}
        
        <div className="grid grid-cols-4 gap-2 mt-4 pt-3 border-t">
          <div className="text-center">
            <div className="text-lg font-bold text-red-500">{emotionBreakdown.anger}</div>
            <div className="text-xs text-muted-foreground">خشم</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-yellow-500">{emotionBreakdown.anxiety}</div>
            <div className="text-xs text-muted-foreground">اضطراب</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-green-500">{emotionBreakdown.hope}</div>
            <div className="text-xs text-muted-foreground">امید</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-500">{emotionBreakdown.neutral}</div>
            <div className="text-xs text-muted-foreground">خنثی</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
