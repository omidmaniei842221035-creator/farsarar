import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain } from "lucide-react";

interface BehavioralRadarProps {
  cooperationLevel: number;
  paymentIntentScore: number;
  riskScore: number;
  emotionalState: string | null;
  personalityType: string | null;
}

const personalityColors: Record<string, string> = {
  avoider: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400",
  hardship: "bg-blue-500/20 text-blue-700 dark:text-blue-400",
  forgetful: "bg-orange-500/20 text-orange-700 dark:text-orange-400",
  negotiator: "bg-purple-500/20 text-purple-700 dark:text-purple-400",
  angry: "bg-red-500/20 text-red-700 dark:text-red-400",
  disputer: "bg-gray-500/20 text-gray-700 dark:text-gray-400",
};

const personalityLabels: Record<string, string> = {
  avoider: "اجتنابی",
  hardship: "مشکل‌دار",
  forgetful: "فراموشکار",
  negotiator: "چانه‌زن",
  angry: "پرخاشگر",
  disputer: "منکر",
  cooperative: "همکار",
  resistant: "مقاوم",
  anxious: "مضطرب",
};

const emotionalLabels: Record<string, string> = {
  calm: "آرام",
  stressed: "مضطرب",
  angry: "عصبانی",
  defensive: "تدافعی",
  cooperative: "همکار",
};

export function BehavioralRadar({
  cooperationLevel = 50,
  paymentIntentScore = 50,
  riskScore = 50,
  emotionalState,
  personalityType,
}: BehavioralRadarProps) {
  const trustScore = Math.max(0, 100 - riskScore);
  const responsibilityScore = Math.min(100, cooperationLevel + (paymentIntentScore > 50 ? 20 : -10));
  
  const data = [
    { trait: "همکاری‌پذیری", value: cooperationLevel, fullMark: 100 },
    { trait: "نیت پرداخت", value: paymentIntentScore || 50, fullMark: 100 },
    { trait: "اعتماد به بانک", value: trustScore, fullMark: 100 },
    { trait: "مسئولیت مالی", value: responsibilityScore, fullMark: 100 },
    { trait: "ثبات احساسی", value: emotionalState === "calm" || emotionalState === "cooperative" ? 80 : emotionalState === "angry" ? 20 : 50, fullMark: 100 },
  ];

  const getCommunicationStyle = () => {
    if (emotionalState === "angry" || emotionalState === "defensive") return "تدافعی";
    if (personalityType === "negotiator") return "منطقی";
    if (emotionalState === "cooperative") return "همکار";
    if (paymentIntentScore && paymentIntentScore > 60) return "منطقی";
    return "احساسی";
  };

  return (
    <Card className="overflow-visible">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Brain size={18} className="text-primary" />
          پروفایل رفتاری
        </CardTitle>
        <CardDescription>نمودار عنکبوتی شخصیت</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis 
                dataKey="trait" 
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              />
              <PolarRadiusAxis 
                angle={90} 
                domain={[0, 100]} 
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              />
              <Radar
                name="شاخص‌ها"
                dataKey="value"
                stroke="hsl(var(--primary))"
                fill="hsl(var(--primary))"
                fillOpacity={0.3}
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        
        <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t">
          {personalityType && (
            <Badge className={personalityColors[personalityType] || "bg-muted"} data-testid="badge-personality">
              {personalityLabels[personalityType] || personalityType}
            </Badge>
          )}
          {emotionalState && (
            <Badge variant="outline" data-testid="badge-emotional">
              {emotionalLabels[emotionalState] || emotionalState}
            </Badge>
          )}
          <Badge variant="secondary" data-testid="badge-communication">
            {getCommunicationStyle()}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
