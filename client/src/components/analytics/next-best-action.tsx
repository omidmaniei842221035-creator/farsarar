import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Zap, 
  Phone, 
  Calendar, 
  User, 
  MessageSquare,
  Heart,
  FileText,
  AlertTriangle,
  ArrowRight,
  Clock
} from "lucide-react";
import type { Customer } from "@shared/schema";
import { Link } from "wouter";

interface NextBestActionProps {
  customer: Customer;
}

const toneConfig: Record<string, { label: string; icon: JSX.Element; color: string; description: string }> = {
  friendly: { 
    label: "نرم (همدلانه)", 
    icon: <Heart size={16} />, 
    color: "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30",
    description: "رویکرد دوستانه با تاکید بر همکاری"
  },
  formal: { 
    label: "رسمی", 
    icon: <FileText size={16} />, 
    color: "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30",
    description: "لحن حرفه‌ای و رسمی بانکی"
  },
  firm: { 
    label: "هشداردهنده", 
    icon: <AlertTriangle size={16} />, 
    color: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
    description: "تاکید بر عواقب و فوریت پرداخت"
  },
  legal_warning: { 
    label: "اخطار قانونی", 
    icon: <AlertTriangle size={16} />, 
    color: "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30",
    description: "هشدار رسمی در مورد اقدامات حقوقی"
  },
};

export function NextBestAction({ customer }: NextBestActionProps) {
  const suggestedTone = customer.suggestedNextTone || customer.conversationTone || "friendly";
  const toneInfo = toneConfig[suggestedTone] || toneConfig.friendly;
  
  const calculateSuccessProbability = () => {
    let base = 50;
    if (customer.paymentIntentScore) base = customer.paymentIntentScore;
    if (customer.cooperationLevel) base = Math.round((base + customer.cooperationLevel) / 2);
    if (customer.riskScore && customer.riskScore > 70) base -= 20;
    return Math.max(10, Math.min(90, base));
  };

  const successProbability = calculateSuccessProbability();

  const suggestedScenarios = [
    customer.personalityType === "hardship" && "شروع با همدلی در مورد مشکلات مالی",
    customer.personalityType === "avoider" && "تاکید سریع بر عواقب عدم پرداخت",
    customer.personalityType === "negotiator" && "آماده بودن برای ارائه گزینه‌های انعطاف‌پذیر",
    customer.emotionalState === "angry" && "اجازه دادن به مشتری برای ابراز نارضایتی",
    customer.paymentIntentScore && customer.paymentIntentScore > 60 && "تمرکز بر تثبیت وعده پرداخت",
    !customer.personalityType && "سوالات باز برای شناخت بهتر مشتری",
  ].filter(Boolean) as string[];

  return (
    <Card className="overflow-visible border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Zap size={18} className="text-primary" />
          اقدام پیشنهادی بعدی
        </CardTitle>
        <CardDescription>بهترین استراتژی برای تماس آینده</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={`p-4 rounded-lg border ${toneInfo.color}`}>
          <div className="flex items-center gap-2 mb-2">
            {toneInfo.icon}
            <span className="font-medium" data-testid="text-suggested-tone">{toneInfo.label}</span>
          </div>
          <p className="text-sm opacity-80">{toneInfo.description}</p>
          {customer.toneChangeReason && (
            <p className="text-xs mt-2 opacity-70">
              دلیل: {customer.toneChangeReason}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Calendar size={14} />
              <span className="text-xs">زمان پیشنهادی</span>
            </div>
            {customer.suggestedNextCallDate ? (
              <div>
                <p className="text-sm font-medium" data-testid="text-suggested-date">
                  {new Date(customer.suggestedNextCallDate).toLocaleDateString('fa-IR')}
                </p>
                {customer.suggestedNextCallTime && (
                  <p className="text-xs text-muted-foreground">{customer.suggestedNextCallTime}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">تعیین نشده</p>
            )}
          </div>
          
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <User size={14} />
              <span className="text-xs">اپراتور پیشنهادی</span>
            </div>
            <p className="text-sm font-medium">
              {customer.emotionalState === "angry" ? "اپراتور ارشد" : 
               customer.riskScore && customer.riskScore > 60 ? "تیم حقوقی" : 
               "AI دنو"}
            </p>
          </div>
        </div>

        {suggestedScenarios.length > 0 && (
          <div className="pt-3 border-t">
            <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
              <MessageSquare size={12} />
              سناریوی پیشنهادی:
            </p>
            <ul className="space-y-1">
              {suggestedScenarios.slice(0, 2).map((scenario, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <ArrowRight size={14} className="text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-muted-foreground">{scenario}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-3 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">درصد موفقیت تخمینی:</span>
            <span className={`text-sm font-bold ${
              successProbability >= 60 ? "text-green-600 dark:text-green-400" :
              successProbability >= 40 ? "text-yellow-600 dark:text-yellow-400" :
              "text-red-600 dark:text-red-400"
            }`} data-testid="text-success-probability">
              {successProbability}%
            </span>
          </div>
          <Progress value={successProbability} className="h-2" />
        </div>

        {customer.nextCallReasoning && (
          <div className="p-3 rounded-lg bg-muted/30 border">
            <p className="text-xs text-muted-foreground mb-1">توضیحات:</p>
            <p className="text-sm" data-testid="text-reasoning">{customer.nextCallReasoning}</p>
          </div>
        )}

        <Link href={`/call/${customer.id}`}>
          <Button className="w-full" data-testid="button-start-recommended-call">
            <Phone size={16} className="ml-2" />
            شروع تماس با استراتژی پیشنهادی
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
