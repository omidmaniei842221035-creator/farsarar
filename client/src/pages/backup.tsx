import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Download, Upload, Database, FileJson, Brain, Users, Phone, GraduationCap, Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { useState, useRef } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface BackupStats {
  customers: number;
  callLogs: number;
  aiSkills: number;
  callEvaluations: number;
  learningLogs: number;
  podcastLearnings: number;
  trainingSessions: number;
  trainingCorrections: number;
  conversationLearnings: number;
  trainingPresets: number;
}

interface ImportResult {
  message: string;
  imported: Record<string, number>;
}

function formatPersianNumber(num: number): string {
  return num.toLocaleString('fa-IR');
}

export default function Backup() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const { data: stats, isLoading: statsLoading } = useQuery<BackupStats>({
    queryKey: ['/api/backup/stats'],
  });

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const text = await file.text();
      const data = JSON.parse(text);
      const response = await apiRequest('POST', '/api/backup/import', data);
      return response.json() as Promise<ImportResult>;
    },
    onSuccess: (data) => {
      setImportResult(data);
      queryClient.invalidateQueries({ queryKey: ['/api/backup/stats'] });
      toast({
        title: "وارد شد",
        description: data.message,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "خطا",
        description: error.message || "خطا در وارد کردن فایل",
        variant: "destructive",
      });
    },
  });

  const handleExportAll = () => {
    window.open('/api/backup/export', '_blank');
    toast({
      title: "دانلود شروع شد",
      description: "فایل پشتیبان کامل در حال دانلود است",
    });
  };

  const handleExportLearning = () => {
    window.open('/api/backup/export/learning', '_blank');
    toast({
      title: "دانلود شروع شد",
      description: "فایل داده‌های یادگیری در حال دانلود است",
    });
  };

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.json')) {
        toast({
          title: "فایل نامعتبر",
          description: "لطفاً یک فایل JSON انتخاب کنید",
          variant: "destructive",
        });
        return;
      }
      importMutation.mutate(file);
      e.target.value = '';
    }
  };

  const statCards = [
    { label: "مشتریان", value: stats?.customers || 0, icon: Users, color: "text-blue-500" },
    { label: "تماس‌ها", value: stats?.callLogs || 0, icon: Phone, color: "text-green-500" },
    { label: "مهارت‌های AI", value: stats?.aiSkills || 0, icon: Brain, color: "text-purple-500" },
    { label: "ارزیابی تماس‌ها", value: stats?.callEvaluations || 0, icon: CheckCircle, color: "text-orange-500" },
    { label: "لاگ‌های یادگیری", value: stats?.learningLogs || 0, icon: Database, color: "text-cyan-500" },
    { label: "یادگیری پادکست", value: stats?.podcastLearnings || 0, icon: FileJson, color: "text-pink-500" },
    { label: "جلسات آموزشی", value: stats?.trainingSessions || 0, icon: GraduationCap, color: "text-amber-500" },
    { label: "تصحیحات آموزشی", value: stats?.trainingCorrections || 0, icon: AlertTriangle, color: "text-red-500" },
    { label: "الگوهای مکالمه", value: stats?.conversationLearnings || 0, icon: Brain, color: "text-indigo-500" },
    { label: "تنظیمات آموزشی", value: stats?.trainingPresets || 0, icon: Database, color: "text-teal-500" },
  ];

  const totalRecords = statCards.reduce((sum, card) => sum + card.value, 0);

  return (
    <Layout>
      <div className="space-y-6" dir="rtl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-backup-title">پشتیبان‌گیری و انتقال</h1>
            <p className="text-muted-foreground mt-1">مدیریت داده‌ها، خروجی گرفتن و انتقال به سیستم‌های دیگر</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleExportAll} data-testid="button-export-all">
              <Download className="ml-2" size={16} />
              خروجی کامل
            </Button>
            <Button variant="outline" onClick={handleExportLearning} data-testid="button-export-learning">
              <Brain className="ml-2" size={16} />
              خروجی یادگیری
            </Button>
            <Button variant="outline" onClick={handleImport} disabled={importMutation.isPending} data-testid="button-import">
              {importMutation.isPending ? (
                <Loader2 className="ml-2 animate-spin" size={16} />
              ) : (
                <Upload className="ml-2" size={16} />
              )}
              وارد کردن
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleFileChange}
              data-testid="input-file-import"
            />
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database size={20} />
              آمار سیستم
              {statsLoading && <Loader2 className="animate-spin" size={16} />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {statCards.map((card) => (
                <div
                  key={card.label}
                  className="flex items-center gap-3 p-3 rounded-md bg-muted/50"
                  data-testid={`stat-${card.label}`}
                >
                  <card.icon className={card.color} size={20} />
                  <div>
                    <p className="text-lg font-bold">{formatPersianNumber(card.value)}</p>
                    <p className="text-xs text-muted-foreground">{card.label}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t flex items-center justify-between">
              <span className="text-sm text-muted-foreground">مجموع رکوردها</span>
              <span className="text-lg font-bold">{formatPersianNumber(totalRecords)}</span>
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download size={20} />
                خروجی گرفتن (Export)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-md bg-muted/50 space-y-3">
                <h4 className="font-medium">خروجی کامل</h4>
                <p className="text-sm text-muted-foreground">
                  شامل تمام اطلاعات مشتریان، تماس‌ها، مهارت‌های AI، ارزیابی‌ها، جلسات آموزشی و تنظیمات
                </p>
                <Button onClick={handleExportAll} className="w-full" data-testid="button-export-full">
                  <Download className="ml-2" size={16} />
                  دانلود فایل کامل
                </Button>
              </div>
              <div className="p-4 rounded-md bg-muted/50 space-y-3">
                <h4 className="font-medium">خروجی داده‌های یادگیری</h4>
                <p className="text-sm text-muted-foreground">
                  فقط داده‌های یادگیری AI شامل مهارت‌ها، الگوها، تصحیحات و تنظیمات آموزشی - مناسب برای انتقال به سیستم دیگر
                </p>
                <Button variant="outline" onClick={handleExportLearning} className="w-full" data-testid="button-export-learn">
                  <Brain className="ml-2" size={16} />
                  دانلود داده‌های یادگیری
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload size={20} />
                وارد کردن (Import)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-md bg-muted/50 space-y-3">
                <h4 className="font-medium">وارد کردن از فایل پشتیبان</h4>
                <p className="text-sm text-muted-foreground">
                  فایل JSON خروجی گرفته شده از سیستم DebtAI رو انتخاب کنید. داده‌های یادگیری، مهارت‌ها و تنظیمات وارد می‌شن.
                </p>
                <Button 
                  variant="outline" 
                  onClick={handleImport} 
                  className="w-full" 
                  disabled={importMutation.isPending}
                  data-testid="button-import-file"
                >
                  {importMutation.isPending ? (
                    <Loader2 className="ml-2 animate-spin" size={16} />
                  ) : (
                    <Upload className="ml-2" size={16} />
                  )}
                  انتخاب فایل و وارد کردن
                </Button>
              </div>

              {importResult && (
                <div className="p-4 rounded-md bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 space-y-2" data-testid="import-result">
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle size={16} />
                    <span className="font-medium">{importResult.message}</span>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    {Object.entries(importResult.imported).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span>{key}</span>
                        <span className="font-medium">{formatPersianNumber(value as number)} رکورد</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileJson size={20} />
              راهنمای انتقال داده
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 text-sm text-muted-foreground">
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 rounded-md bg-muted/50 space-y-2">
                  <div className="flex items-center gap-2 text-foreground font-medium">
                    <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">۱</span>
                    خروجی بگیرید
                  </div>
                  <p>از دکمه "خروجی کامل" یا "خروجی یادگیری" استفاده کنید. فایل JSON دانلود می‌شه.</p>
                </div>
                <div className="p-4 rounded-md bg-muted/50 space-y-2">
                  <div className="flex items-center gap-2 text-foreground font-medium">
                    <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">۲</span>
                    انتقال بدید
                  </div>
                  <p>فایل JSON رو به سیستم مقصد منتقل کنید - ایمیل، فلش یا هر روش دیگه.</p>
                </div>
                <div className="p-4 rounded-md bg-muted/50 space-y-2">
                  <div className="flex items-center gap-2 text-foreground font-medium">
                    <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">۳</span>
                    وارد کنید
                  </div>
                  <p>در سیستم مقصد، از "وارد کردن" استفاده کنید و فایل JSON رو انتخاب کنید.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
