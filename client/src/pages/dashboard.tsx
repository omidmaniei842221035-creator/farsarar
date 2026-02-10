import { Layout } from "@/components/layout";
import { StatCard } from "@/components/stat-card";
import { CustomerList } from "@/components/customer-list";
import { useCustomers, useCreateCustomer } from "@/hooks/use-customers";
import { Loader2, DollarSign, Users, TrendingUp, Plus, AlertTriangle, CheckCircle, BarChart3, Radio } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCustomerSchema } from "@shared/schema";

const formSchema = insertCustomerSchema.extend({
  debtAmount: z.coerce.number().min(0, "مبلغ باید مثبت باشد"),
  riskScore: z.coerce.number().min(0).max(100),
});

type FormValues = z.infer<typeof formSchema>;

function formatPersianNumber(num: number): string {
  return num.toLocaleString('fa-IR');
}

function formatPersianCurrency(amount: number): string {
  if (amount >= 1000000000) {
    return `${formatPersianNumber(Math.round(amount / 1000000000))} میلیارد تومان`;
  } else if (amount >= 1000000) {
    return `${formatPersianNumber(Math.round(amount / 1000000))} میلیون تومان`;
  } else if (amount >= 1000) {
    return `${formatPersianNumber(Math.round(amount / 1000))} هزار تومان`;
  }
  return `${formatPersianNumber(amount)} تومان`;
}

export default function Dashboard() {
  const { data: customers, isLoading, error } = useCustomers();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const totalDebt = customers?.reduce((acc, c) => acc + Number(c.debtAmount), 0) || 0;
  const activeCases = customers?.filter(c => c.status !== 'paid').length || 0;
  const highRisk = customers?.filter(c => (c.riskScore || 0) > 70).length || 0;
  const promisedToPay = customers?.filter(c => c.status === 'promised_to_pay').length || 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-950">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-muted-foreground">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950 dark:to-orange-950">
        <div className="text-center space-y-2">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
          <p className="text-red-600 font-medium">خطا در بارگذاری اطلاعات</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <div className="space-y-8" dir="rtl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-l from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              داشبورد مدیریت
            </h2>
            <p className="text-muted-foreground mt-1">نمای کلی از وصول مطالبات و پرونده‌های فعال</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Link href="/podcast-learning">
              <Button variant="outline" className="border-purple-500/50 text-purple-600 dark:text-purple-400" data-testid="link-podcast-learning">
                <Radio className="ml-2 h-4 w-4" />
                یادگیری از پادکست
              </Button>
            </Link>
            <Link href="/analytics">
              <Button variant="outline" className="border-indigo-500/50 text-indigo-600 dark:text-indigo-400" data-testid="link-analytics">
                <BarChart3 className="ml-2 h-4 w-4" />
                تحلیل مشتریان
              </Button>
            </Link>
            <CreateCustomerDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white shadow-lg shadow-blue-500/25">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">کل بدهی معوق</p>
                <p className="text-2xl font-bold mt-1">{formatPersianCurrency(totalDebt)}</p>
              </div>
              <div className="bg-white/20 rounded-full p-3">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-blue-100 text-xs">
              <TrendingUp className="w-3 h-3" />
              <span>۱۲٪ افزایش نسبت به ماه گذشته</span>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-5 text-white shadow-lg shadow-emerald-500/25">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm">پرونده‌های فعال</p>
                <p className="text-2xl font-bold mt-1">{formatPersianNumber(activeCases)}</p>
              </div>
              <div className="bg-white/20 rounded-full p-3">
                <Users className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 text-emerald-100 text-xs">
              مشتریان در انتظار پیگیری
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-5 text-white shadow-lg shadow-amber-500/25">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm">حساب‌های پرریسک</p>
                <p className="text-2xl font-bold mt-1">{formatPersianNumber(highRisk)}</p>
              </div>
              <div className="bg-white/20 rounded-full p-3">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 text-amber-100 text-xs">
              نیاز به توجه فوری
            </div>
          </div>

          <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl p-5 text-white shadow-lg shadow-violet-500/25">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-violet-100 text-sm">تعهد به پرداخت</p>
                <p className="text-2xl font-bold mt-1">{formatPersianNumber(promisedToPay)}</p>
              </div>
              <div className="bg-white/20 rounded-full p-3">
                <CheckCircle className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 text-violet-100 text-xs">
              منتظر تسویه
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl border shadow-sm">
          <div className="flex items-center justify-between p-5 border-b">
            <h3 className="text-lg font-bold">لیست مشتریان</h3>
          </div>
          <div className="p-4">
            <CustomerList customers={customers || []} />
          </div>
        </div>
      </div>
    </Layout>
  );
}

function CreateCustomerDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const createCustomer = useCreateCustomer();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      phoneNumber: "",
      debtAmount: 0,
      currency: "IRR",
      riskScore: 50,
      status: "pending",
      notes: ""
    }
  });

  const onSubmit = (data: FormValues) => {
    createCustomer.mutate({ ...data, debtAmount: String(data.debtAmount) }, {
      onSuccess: () => {
        toast({ title: "موفق", description: "مشتری با موفقیت اضافه شد" });
        onOpenChange(false);
        form.reset();
      },
      onError: (error) => {
        toast({ title: "خطا", description: error.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-gradient-to-l from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
          <Plus className="ml-2 h-4 w-4" /> افزودن مشتری
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]" dir="rtl">
        <DialogHeader>
          <DialogTitle>افزودن مشتری جدید</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="name">نام و نام خانوادگی</Label>
            <Input id="name" {...form.register("name")} placeholder="علی رضایی" />
            {form.formState.errors.name && <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="phone">شماره تماس</Label>
            <Input id="phone" {...form.register("phoneNumber")} placeholder="۰۹۱۲۱۲۳۴۵۶۷" dir="ltr" />
            {form.formState.errors.phoneNumber && <p className="text-xs text-red-500">{form.formState.errors.phoneNumber.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="debt">مبلغ بدهی (تومان)</Label>
              <Input id="debt" type="number" {...form.register("debtAmount")} placeholder="۰" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="risk">امتیاز ریسک (۰-۱۰۰)</Label>
              <Input id="risk" type="number" {...form.register("riskScore")} placeholder="۵۰" dir="ltr" />
            </div>
          </div>

          <div className="space-y-2">
             <Label htmlFor="notes">یادداشت اولیه</Label>
             <Input id="notes" {...form.register("notes")} placeholder="توضیحات اختیاری..." />
          </div>

          <Button type="submit" className="w-full bg-gradient-to-l from-blue-500 to-indigo-600" disabled={createCustomer.isPending}>
            {createCustomer.isPending ? "در حال افزودن..." : "افزودن مشتری"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
