import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, Quote, Clock, MessageCircle } from "lucide-react";
import type { CallLog, ConversationAnalysis } from "@shared/schema";

interface AiSummaryCardProps {
  latestCallLog?: CallLog;
  latestAnalysis?: ConversationAnalysis;
  lastAnalysisSummary?: string | null;
  keyPhrases?: string[] | null;
}

export function AiSummaryCard({ 
  latestCallLog, 
  latestAnalysis,
  lastAnalysisSummary,
  keyPhrases = []
}: AiSummaryCardProps) {
  const extractKeyQuotes = (transcript: string | null): string[] => {
    if (!transcript) return [];
    const sentences = transcript.split(/[.!?،؟]/).filter(s => s.trim().length > 15);
    const keywords = ["پرداخت", "قول", "نمی", "نمیتونم", "فردا", "هفته", "ماه", "مشکل", "بانک"];
    return sentences
      .filter(s => keywords.some(kw => s.includes(kw)))
      .slice(0, 3)
      .map(s => s.trim());
  };

  const keyQuotes = extractKeyQuotes(latestCallLog?.transcript || null);
  const hasData = lastAnalysisSummary || keyQuotes.length > 0 || latestAnalysis;

  const bulletPoints = [
    latestAnalysis?.overallSentiment && `احساس کلی: ${
      latestAnalysis.overallSentiment === "positive" ? "مثبت" :
      latestAnalysis.overallSentiment === "negative" ? "منفی" :
      latestAnalysis.overallSentiment === "hostile" ? "خصمانه" : "خنثی"
    }`,
    latestAnalysis?.paymentIntentScore && `قصد پرداخت: ${latestAnalysis.paymentIntentScore}%`,
    latestAnalysis?.excusesUsed?.length && `${latestAnalysis.excusesUsed.length} بهانه شناسایی شد`,
    latestAnalysis?.cooperationIndicators?.length && `${latestAnalysis.cooperationIndicators.length} نشانه همکاری`,
  ].filter(Boolean) as string[];

  return (
    <Card className="overflow-visible">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles size={18} className="text-primary" />
          خلاصه هوشمند مکالمه
        </CardTitle>
        <CardDescription>تحلیل AI از آخرین تماس</CardDescription>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="space-y-4">
            {lastAnalysisSummary && (
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                <p className="text-sm leading-relaxed" data-testid="text-ai-summary">
                  {lastAnalysisSummary}
                </p>
              </div>
            )}

            {bulletPoints.length > 0 && (
              <div className="space-y-1">
                {bulletPoints.map((point, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-primary mt-1">•</span>
                    <span className="text-muted-foreground">{point}</span>
                  </div>
                ))}
              </div>
            )}

            {keyQuotes.length > 0 && (
              <div className="pt-3 border-t space-y-2">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Quote size={12} />
                  جملات کلیدی مشتری:
                </p>
                <ScrollArea className="h-[80px]">
                  <div className="space-y-2">
                    {keyQuotes.map((quote, i) => (
                      <div 
                        key={i} 
                        className="p-2 rounded bg-muted/50 text-xs italic border-r-2 border-primary/50"
                      >
                        "{quote}"
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}

            {keyPhrases && keyPhrases.length > 0 && (
              <div className="pt-3 border-t">
                <p className="text-xs font-medium text-muted-foreground mb-2">کلمات کلیدی:</p>
                <div className="flex flex-wrap gap-1">
                  {keyPhrases.slice(0, 6).map((phrase, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {phrase}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {latestCallLog?.createdAt && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
                <Clock size={12} />
                <span>آخرین تماس: {new Date(latestCallLog.createdAt).toLocaleDateString('fa-IR')}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground">
            <MessageCircle size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">هنوز تحلیلی انجام نشده</p>
            <p className="text-xs mt-1">پس از تماس، مکالمه را تحلیل کنید</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
