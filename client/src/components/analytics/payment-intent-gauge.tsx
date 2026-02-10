import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Target, AlertTriangle, CheckCircle, XCircle, TrendingUp, TrendingDown } from "lucide-react";
import type { PaymentPromise, ConversationAnalysis } from "@shared/schema";

interface PaymentIntentGaugeProps {
  paymentIntentScore: number | null;
  promises: PaymentPromise[];
  analyses: ConversationAnalysis[];
  excusesUsed?: string[];
}

export function PaymentIntentGauge({ 
  paymentIntentScore, 
  promises = [], 
  analyses = [],
  excusesUsed = []
}: PaymentIntentGaugeProps) {
  const score = paymentIntentScore ?? 50;
  
  const safePromises = promises || [];
  const safeAnalyses = analyses || [];
  
  const fulfilledPromises = safePromises.filter(p => p.status === "fulfilled").length;
  const brokenPromises = safePromises.filter(p => p.status === "broken").length;
  const totalPromises = safePromises.length;
  
  const consistencyScore = totalPromises > 0 
    ? Math.round((fulfilledPromises / totalPromises) * 100) 
    : null;

  const previousScores = safeAnalyses.slice(-3).map(a => a.paymentIntentScore ?? 50);
  const avgPrevious = previousScores.length > 0 
    ? previousScores.reduce((a, b) => a + b, 0) / previousScores.length 
    : score;
  const trend = score > avgPrevious ? "up" : score < avgPrevious ? "down" : "stable";

  const isReliable = brokenPromises <= fulfilledPromises && score >= 40;

  const getScoreColor = (s: number) => {
    if (s >= 70) return "text-green-600 dark:text-green-400";
    if (s >= 40) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getProgressColor = (s: number) => {
    if (s >= 70) return "bg-green-500";
    if (s >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  const detectIntentType = () => {
    if (score >= 70 && excusesUsed.length === 0) return { label: "وعده واقعی", icon: <CheckCircle size={14} className="text-green-500" /> };
    if (score < 40 && excusesUsed.length > 2) return { label: "تعویق آگاهانه", icon: <XCircle size={14} className="text-red-500" /> };
    if (excusesUsed.length > 0) return { label: "بهانه‌تراشی", icon: <AlertTriangle size={14} className="text-yellow-500" /> };
    return { label: "نامشخص", icon: null };
  };

  const intentType = detectIntentType();

  return (
    <Card className="overflow-visible">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target size={18} className="text-primary" />
              نیت پرداخت
            </CardTitle>
            <CardDescription>شاخص صداقت و اعتبار وعده</CardDescription>
          </div>
          {trend !== "stable" && (
            <div className="flex items-center gap-1">
              {trend === "up" ? (
                <TrendingUp size={16} className="text-green-500" />
              ) : (
                <TrendingDown size={16} className="text-red-500" />
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className={`text-4xl font-bold ${getScoreColor(score)}`} data-testid="text-intent-score-large">
            {score}%
          </div>
          <div className="flex-1">
            <Progress 
              value={score} 
              className="h-3"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>ضعیف</span>
              <span>متوسط</span>
              <span>قوی</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t">
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground mb-1">تشخیص نوع</p>
            <div className="flex items-center gap-2">
              {intentType.icon}
              <span className="text-sm font-medium">{intentType.label}</span>
            </div>
          </div>
          
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground mb-1">ثبات وعده‌ها</p>
            {consistencyScore !== null ? (
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${getScoreColor(consistencyScore)}`}>
                  {consistencyScore}%
                </span>
                <span className="text-xs text-muted-foreground">
                  ({fulfilledPromises}/{totalPromises})
                </span>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">بدون سابقه</span>
            )}
          </div>
        </div>

        {!isReliable && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle size={16} />
              <span className="text-sm font-medium">وعده غیرقابل اتکا</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              سابقه عدم پایبندی به وعده‌ها یا امتیاز پایین نیت پرداخت
            </p>
          </div>
        )}

        {excusesUsed.length > 0 && (
          <div className="pt-3 border-t">
            <p className="text-xs text-muted-foreground mb-2">بهانه‌های شناسایی شده:</p>
            <div className="flex flex-wrap gap-1">
              {excusesUsed.slice(0, 4).map((excuse, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {excuse}
                </Badge>
              ))}
              {excusesUsed.length > 4 && (
                <Badge variant="secondary" className="text-xs">
                  +{excusesUsed.length - 4}
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
