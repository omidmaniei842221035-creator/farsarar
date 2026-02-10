import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ArrowRight, 
  Users, 
  TrendingUp, 
  MapPin, 
  Briefcase, 
  Calendar,
  AlertTriangle,
  BarChart3,
  PieChart,
  Target
} from "lucide-react";
import { Link } from "wouter";

interface DemographicReport {
  totalCustomers: number;
  byAgeGroup: Record<string, { count: number; percentage: number; avgDebt: number; avgPaymentScore: number }>;
  byGender: Record<string, { count: number; percentage: number; avgDebt: number }>;
  byIncomeLevel: Record<string, { count: number; percentage: number; avgDebt: number; avgPaymentRate: number }>;
  byOccupation: Record<string, { count: number; percentage: number; avgDebt: number }>;
  byMaritalStatus: Record<string, { count: number; percentage: number; avgChildren: number }>;
  byRegion: Record<string, { count: number; percentage: number; avgDebt: number }>;
  byFacilityType: Record<string, { count: number; totalValue: number; avgPaymentRate: number }>;
  topRiskGroups: Array<{ group: string; riskScore: number; count: number }>;
  recommendations: string[];
}

const AGE_LABELS: Record<string, string> = {
  young: "جوان (زیر ۲۵)",
  young_adult: "بزرگسال جوان (۲۵-۳۴)",
  middle_aged: "میانسال (۳۵-۴۹)",
  senior: "بالغ (۵۰-۶۴)",
  elderly: "سالمند (۶۵+)",
};

const INCOME_LABELS: Record<string, string> = {
  low: "کم‌درآمد",
  medium: "متوسط",
  high: "بالا",
  very_high: "خیلی بالا",
};

const GENDER_LABELS: Record<string, string> = {
  male: "مرد",
  female: "زن",
  unknown: "نامشخص",
};

const MARITAL_LABELS: Record<string, string> = {
  single: "مجرد",
  married: "متأهل",
  divorced: "مطلقه",
  widowed: "بیوه",
  unknown: "نامشخص",
};

const OCCUPATION_LABELS: Record<string, string> = {
  employee: "کارمند",
  self_employed: "آزاد",
  retired: "بازنشسته",
  unemployed: "بیکار",
  student: "دانشجو",
  business_owner: "صاحب کسب‌وکار",
  housewife: "خانه‌دار",
  unknown: "نامشخص",
};

function formatNumber(num: number): string {
  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1) + " میلیارد";
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + " میلیون";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(0) + " هزار";
  }
  return num.toFixed(0);
}

function StatCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  trend,
  color = "default"
}: { 
  title: string; 
  value: string | number; 
  subtitle?: string; 
  icon: any;
  trend?: string;
  color?: "default" | "success" | "warning" | "danger";
}) {
  const colorClasses = {
    default: "from-blue-500/20 to-blue-600/10",
    success: "from-green-500/20 to-green-600/10",
    warning: "from-yellow-500/20 to-yellow-600/10",
    danger: "from-red-500/20 to-red-600/10",
  };

  return (
    <Card className="overflow-visible">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
            {trend && <Badge variant="outline" className="mt-2">{trend}</Badge>}
          </div>
          <div className={`p-3 rounded-lg bg-gradient-to-br ${colorClasses[color]}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DistributionBar({ 
  data, 
  labels 
}: { 
  data: Record<string, { count: number; percentage: number; avgDebt?: number }>; 
  labels: Record<string, string>;
}) {
  const entries = Object.entries(data).filter(([_, v]) => v.count > 0);
  
  return (
    <div className="space-y-3">
      {entries.map(([key, value]) => (
        <div key={key} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium">{labels[key] || key}</span>
            <span className="text-muted-foreground">
              {value.count} نفر ({value.percentage.toFixed(1)}%)
            </span>
          </div>
          <Progress value={value.percentage} className="h-2" />
          {value.avgDebt !== undefined && value.avgDebt > 0 && (
            <p className="text-xs text-muted-foreground">
              میانگین بدهی: {formatNumber(value.avgDebt)} تومان
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export default function CustomerAnalytics() {
  const { data: report, isLoading } = useQuery<DemographicReport>({
    queryKey: ["/api/analytics/demographic-report"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30 p-6" dir="rtl">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-32 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30 p-6 flex items-center justify-center" dir="rtl">
        <p className="text-muted-foreground">خطا در بارگذاری گزارش</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30" dir="rtl">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">تحلیل جمعیت‌شناختی مشتریان</h1>
            <p className="text-muted-foreground">گزارش جامع رفتارشناسی و طبقه‌بندی</p>
          </div>
          <Link href="/">
            <Button variant="outline" data-testid="button-back-dashboard">
              <ArrowRight className="h-4 w-4 ml-2" />
              بازگشت به داشبورد
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="کل مشتریان"
            value={report.totalCustomers}
            subtitle="در سیستم"
            icon={Users}
            color="default"
          />
          <StatCard
            title="گروه‌های پرریسک"
            value={report.topRiskGroups.length}
            subtitle="نیازمند توجه ویژه"
            icon={AlertTriangle}
            color="danger"
          />
          <StatCard
            title="توصیه‌های سیستم"
            value={report.recommendations.length}
            subtitle="اقدام پیشنهادی"
            icon={Target}
            color="warning"
          />
          <StatCard
            title="دسته‌بندی شغلی"
            value={Object.keys(report.byOccupation).filter(k => report.byOccupation[k].count > 0).length}
            subtitle="دسته فعال"
            icon={Briefcase}
            color="success"
          />
        </div>

        <Tabs defaultValue="age" className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="age" data-testid="tab-age">
              <Calendar className="h-4 w-4 ml-1" />
              سن
            </TabsTrigger>
            <TabsTrigger value="income" data-testid="tab-income">
              <TrendingUp className="h-4 w-4 ml-1" />
              درآمد
            </TabsTrigger>
            <TabsTrigger value="occupation" data-testid="tab-occupation">
              <Briefcase className="h-4 w-4 ml-1" />
              شغل
            </TabsTrigger>
            <TabsTrigger value="location" data-testid="tab-location">
              <MapPin className="h-4 w-4 ml-1" />
              منطقه
            </TabsTrigger>
            <TabsTrigger value="gender" data-testid="tab-gender">
              <Users className="h-4 w-4 ml-1" />
              جنسیت
            </TabsTrigger>
            <TabsTrigger value="marital" data-testid="tab-marital">
              <Users className="h-4 w-4 ml-1" />
              تأهل
            </TabsTrigger>
            <TabsTrigger value="risk" data-testid="tab-risk">
              <AlertTriangle className="h-4 w-4 ml-1" />
              ریسک
            </TabsTrigger>
          </TabsList>

          <TabsContent value="age" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    توزیع سنی مشتریان
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DistributionBar data={report.byAgeGroup} labels={AGE_LABELS} />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>تحلیل رفتار پرداخت براساس سن</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[300px]">
                    <div className="space-y-4">
                      {Object.entries(report.byAgeGroup)
                        .filter(([_, v]) => v.count > 0)
                        .map(([key, value]) => (
                        <div key={key} className="p-3 rounded-lg bg-muted/50">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="font-medium">{AGE_LABELS[key] || key}</span>
                            <Badge variant="outline">
                              امتیاز پرداخت: {value.avgPaymentScore.toFixed(0)}
                            </Badge>
                          </div>
                          <Progress value={value.avgPaymentScore} className="h-2" />
                          <p className="text-xs text-muted-foreground mt-2">
                            میانگین بدهی: {formatNumber(value.avgDebt)} تومان
                          </p>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="income" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5" />
                    توزیع درآمدی مشتریان
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DistributionBar data={report.byIncomeLevel} labels={INCOME_LABELS} />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>تحلیل رفتار براساس سطح درآمد</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(report.byIncomeLevel)
                      .filter(([_, v]) => v.count > 0)
                      .map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between gap-4 p-3 rounded-lg bg-muted/50">
                        <div>
                          <p className="font-medium">{INCOME_LABELS[key] || key}</p>
                          <p className="text-sm text-muted-foreground">{value.count} نفر</p>
                        </div>
                        <div className="text-left">
                          <p className="font-medium">{formatNumber(value.avgDebt)}</p>
                          <p className="text-xs text-muted-foreground">میانگین بدهی</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="occupation" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  توزیع شغلی مشتریان
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(report.byOccupation)
                    .filter(([_, v]) => v.count > 0)
                    .sort((a, b) => b[1].count - a[1].count)
                    .map(([key, value]) => (
                    <div key={key} className="p-4 rounded-lg border">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-medium">{OCCUPATION_LABELS[key] || key}</span>
                        <Badge>{value.count} نفر</Badge>
                      </div>
                      <Progress value={value.percentage} className="h-2 mb-2" />
                      <p className="text-sm text-muted-foreground">
                        میانگین بدهی: {formatNumber(value.avgDebt)} تومان
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="location" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  توزیع جغرافیایی مشتریان
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(report.byRegion)
                      .filter(([_, v]) => v.count > 0)
                      .sort((a, b) => b[1].count - a[1].count)
                      .map(([key, value]) => (
                      <div key={key} className="p-4 rounded-lg border">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-medium">{key === "unknown" ? "نامشخص" : key}</span>
                          <Badge variant="outline">{value.count} نفر</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {value.percentage.toFixed(1)}% از کل
                        </p>
                        <p className="text-sm text-muted-foreground">
                          میانگین بدهی: {formatNumber(value.avgDebt)} تومان
                        </p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="gender" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>توزیع جنسیتی مشتریان</CardTitle>
              </CardHeader>
              <CardContent>
                <DistributionBar data={report.byGender} labels={GENDER_LABELS} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="marital" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>وضعیت تأهل مشتریان</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DistributionBar data={report.byMaritalStatus} labels={MARITAL_LABELS} />
                  <div className="space-y-4">
                    {Object.entries(report.byMaritalStatus)
                      .filter(([_, v]) => v.count > 0)
                      .map(([key, value]) => (
                      <div key={key} className="p-3 rounded-lg bg-muted/50">
                        <p className="font-medium">{MARITAL_LABELS[key] || key}</p>
                        <p className="text-sm text-muted-foreground">
                          میانگین فرزندان: {value.avgChildren.toFixed(1)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="risk" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="h-5 w-5" />
                    گروه‌های پرریسک
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {report.topRiskGroups.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      گروه پرریسکی شناسایی نشده
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {report.topRiskGroups.map((group, index) => (
                        <div key={index} className="p-4 rounded-lg border border-destructive/30 bg-destructive/5">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="font-medium">{group.group}</span>
                            <Badge variant="destructive">
                              ریسک: {group.riskScore}%
                            </Badge>
                          </div>
                          <Progress value={group.riskScore} className="h-2 bg-destructive/20" />
                          <p className="text-sm text-muted-foreground mt-2">
                            {group.count} مشتری در این گروه
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    توصیه‌های سیستم
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {report.recommendations.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      توصیه‌ای موجود نیست
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {report.recommendations.map((rec, index) => (
                        <div key={index} className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                          <p className="text-sm">{rec}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
