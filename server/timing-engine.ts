/**
 * Timing Engine - موتور تحلیل زمانی
 * تحلیل الگوی پرداخت مشتری و پیشنهاد بهترین زمان تماس
 */

import { db } from './db';
import { customers, paymentHistory, paymentPromises, callLogs } from '@shared/schema';
import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';

// ==================== CONSTANTS ====================

// روزهای هفته به فارسی
export const PERSIAN_DAYS = [
  'یکشنبه',    // 0
  'دوشنبه',    // 1
  'سه‌شنبه',   // 2
  'چهارشنبه',  // 3
  'پنج‌شنبه',  // 4
  'جمعه',      // 5
  'شنبه'       // 6
];

// ساعات کاری بانک
export const BANK_HOURS = {
  start: 8,  // ۸ صبح
  end: 16,   // ۴ عصر
  lunchStart: 12,
  lunchEnd: 13
};

// بازه‌های زمانی روز
export const TIME_SLOTS = {
  morning: { start: 8, end: 12, label: 'صبح' },
  afternoon: { start: 13, end: 17, label: 'بعدازظهر' },
  evening: { start: 17, end: 21, label: 'عصر' }
};

// ==================== TYPES ====================

export interface PaymentPattern {
  preferredDaysOfMonth: number[];
  preferredDayOfWeek: number | null;
  preferredHour: number | null;
  averageDelay: number;
  reliabilityScore: number;
  totalPayments: number;
  onTimePayments: number;
  lastPaymentDate: Date | null;
}

export interface CallTimeRecommendation {
  recommendedDate: Date;
  recommendedHour: number;
  confidence: number; // 0-100
  reasoning: string;
  alternativeTimes: Array<{
    date: Date;
    hour: number;
    confidence: number;
  }>;
}

export interface OverdueAlert {
  customerId: number;
  customerName: string;
  expectedPaymentDate: Date;
  daysOverdue: number;
  lastPromiseDate: Date | null;
  recommendedCallTime: Date;
  priority: 'low' | 'medium' | 'high' | 'critical';
  reasoning: string;
}

export interface TimingAnalysis {
  customerId: number;
  paymentPattern: PaymentPattern;
  bestCallTime: CallTimeRecommendation;
  isOverdue: boolean;
  overdueInfo?: OverdueAlert;
}

// ==================== ANALYSIS FUNCTIONS ====================

/**
 * تحلیل الگوی پرداخت مشتری از تاریخچه واریزها
 */
export async function analyzePaymentPattern(customerId: number): Promise<PaymentPattern> {
  const payments = await db.select()
    .from(paymentHistory)
    .where(eq(paymentHistory.customerId, customerId))
    .orderBy(desc(paymentHistory.paymentDate))
    .limit(24); // ۲۴ پرداخت آخر (حدود ۲ سال)

  if (payments.length === 0) {
    return {
      preferredDaysOfMonth: [],
      preferredDayOfWeek: null,
      preferredHour: null,
      averageDelay: 0,
      reliabilityScore: 50,
      totalPayments: 0,
      onTimePayments: 0,
      lastPaymentDate: null
    };
  }

  // شمارش روزهای ماه
  const dayOfMonthCounts: Record<number, number> = {};
  const dayOfWeekCounts: Record<number, number> = {};
  const hourCounts: Record<number, number> = {};
  
  let totalDelay = 0;
  let onTimeCount = 0;

  for (const payment of payments) {
    const dayOfMonth = payment.dayOfMonth ?? new Date(payment.paymentDate).getDate();
    const dayOfWeek = payment.dayOfWeek ?? new Date(payment.paymentDate).getDay();
    const hour = payment.hourOfDay ?? new Date(payment.paymentDate).getHours();

    dayOfMonthCounts[dayOfMonth] = (dayOfMonthCounts[dayOfMonth] || 0) + 1;
    dayOfWeekCounts[dayOfWeek] = (dayOfWeekCounts[dayOfWeek] || 0) + 1;
    hourCounts[hour] = (hourCounts[hour] || 0) + 1;

    totalDelay += payment.daysLate ?? 0;
    if (payment.wasOnTime) onTimeCount++;
  }

  // پیدا کردن روزهای پرتکرار (بالای میانگین)
  const avgDayCount = payments.length / 31;
  const preferredDays = Object.entries(dayOfMonthCounts)
    .filter(([_, count]) => count > avgDayCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([day]) => parseInt(day));

  // روز هفته غالب
  const preferredDayOfWeek = Object.entries(dayOfWeekCounts)
    .sort((a, b) => b[1] - a[1])[0];

  // ساعت غالب
  const preferredHour = Object.entries(hourCounts)
    .sort((a, b) => b[1] - a[1])[0];

  const reliabilityScore = Math.round((onTimeCount / payments.length) * 100);
  const averageDelay = Math.round(totalDelay / payments.length);

  return {
    preferredDaysOfMonth: preferredDays,
    preferredDayOfWeek: preferredDayOfWeek ? parseInt(preferredDayOfWeek[0]) : null,
    preferredHour: preferredHour ? parseInt(preferredHour[0]) : null,
    averageDelay,
    reliabilityScore,
    totalPayments: payments.length,
    onTimePayments: onTimeCount,
    lastPaymentDate: payments[0]?.paymentDate ? new Date(payments[0].paymentDate) : null
  };
}

/**
 * پیشنهاد بهترین زمان تماس بر اساس الگوی پرداخت
 */
export function recommendCallTime(
  pattern: PaymentPattern,
  nextInstallmentDate?: Date
): CallTimeRecommendation {
  const now = new Date();
  const tehranOffset = 3.5 * 60 * 60 * 1000; // UTC+3:30
  
  let recommendedDate = new Date(now);
  let reasoning = '';
  let confidence = 50;

  // اگر تاریخ سررسید داریم
  if (nextInstallmentDate) {
    const installmentDate = new Date(nextInstallmentDate);
    
    // بر اساس میانگین تأخیر، زمان مناسب تماس را تعیین کن
    if (pattern.averageDelay > 0) {
      // اگر معمولاً دیر می‌پردازد، چند روز بعد از سررسید تماس بگیر
      recommendedDate = new Date(installmentDate);
      recommendedDate.setDate(recommendedDate.getDate() + Math.min(pattern.averageDelay, 7));
      reasoning = `مشتری معمولاً ${pattern.averageDelay} روز تأخیر دارد. تماس ${Math.min(pattern.averageDelay, 7)} روز بعد از سررسید`;
      confidence = 70;
    } else {
      // اگر به‌موقع می‌پردازد، یک روز قبل از سررسید یادآوری کن
      recommendedDate = new Date(installmentDate);
      recommendedDate.setDate(recommendedDate.getDate() - 1);
      reasoning = 'مشتری معمولاً به‌موقع می‌پردازد. یادآوری یک روز قبل از سررسید';
      confidence = 85;
    }
  }

  // اگر روز ترجیحی داریم
  if (pattern.preferredDaysOfMonth.length > 0) {
    const today = now.getDate();
    const preferredDay = pattern.preferredDaysOfMonth.find(d => d >= today) 
      || pattern.preferredDaysOfMonth[0];
    
    if (preferredDay >= today) {
      recommendedDate.setDate(preferredDay);
    } else {
      recommendedDate.setMonth(recommendedDate.getMonth() + 1);
      recommendedDate.setDate(preferredDay);
    }
    reasoning += `. روز ${preferredDay} ماه زمان معمول پرداخت مشتری است`;
    confidence += 10;
  }

  // تعیین ساعت مناسب
  let recommendedHour = pattern.preferredHour ?? 10; // پیش‌فرض: ۱۰ صبح
  
  // اگر ساعت خارج از ساعات کاری است، تنظیم کن
  if (recommendedHour < BANK_HOURS.start) recommendedHour = BANK_HOURS.start;
  if (recommendedHour >= BANK_HOURS.end) recommendedHour = BANK_HOURS.start + 2;
  
  // اجتناب از ساعت ناهار
  if (recommendedHour >= BANK_HOURS.lunchStart && recommendedHour < BANK_HOURS.lunchEnd) {
    recommendedHour = BANK_HOURS.lunchEnd;
  }

  recommendedDate.setHours(recommendedHour, 0, 0, 0);

  // اگر تاریخ پیشنهادی گذشته، به روز بعد منتقل کن
  if (recommendedDate < now) {
    recommendedDate.setDate(recommendedDate.getDate() + 1);
  }

  // محاسبه زمان‌های جایگزین
  const alternatives = [];
  for (let i = 1; i <= 3; i++) {
    const altDate = new Date(recommendedDate);
    altDate.setDate(altDate.getDate() + i);
    alternatives.push({
      date: altDate,
      hour: recommendedHour,
      confidence: Math.max(confidence - (i * 10), 30)
    });
  }

  return {
    recommendedDate,
    recommendedHour,
    confidence: Math.min(confidence, 95),
    reasoning: reasoning || 'بر اساس ساعات کاری بانک',
    alternativeTimes: alternatives
  };
}

/**
 * شناسایی مشتریان با تأخیر پرداخت
 */
export async function getOverdueCustomers(): Promise<OverdueAlert[]> {
  const now = new Date();
  const alerts: OverdueAlert[] = [];

  // مشتریان با قسط معوق
  const overdueCustomers = await db.select()
    .from(customers)
    .where(
      and(
        gte(customers.overdueInstallments, 1),
        lte(customers.nextInstallmentDate, now)
      )
    );

  for (const customer of overdueCustomers) {
    const daysOverdue = customer.nextInstallmentDate 
      ? Math.floor((now.getTime() - new Date(customer.nextInstallmentDate).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    // دریافت آخرین وعده
    const lastPromise = await db.select()
      .from(paymentPromises)
      .where(eq(paymentPromises.customerId, customer.id))
      .orderBy(desc(paymentPromises.createdAt))
      .limit(1);

    // تعیین اولویت
    let priority: 'low' | 'medium' | 'high' | 'critical' = 'low';
    if (daysOverdue > 90) priority = 'critical';
    else if (daysOverdue > 60) priority = 'high';
    else if (daysOverdue > 30) priority = 'medium';

    // تحلیل الگو و پیشنهاد زمان تماس
    const pattern = await analyzePaymentPattern(customer.id);
    const callRecommendation = recommendCallTime(pattern);

    alerts.push({
      customerId: customer.id,
      customerName: customer.name,
      expectedPaymentDate: customer.nextInstallmentDate ? new Date(customer.nextInstallmentDate) : now,
      daysOverdue,
      lastPromiseDate: lastPromise[0]?.promisedDate ? new Date(lastPromise[0].promisedDate) : null,
      recommendedCallTime: callRecommendation.recommendedDate,
      priority,
      reasoning: generateOverdueReasoning(daysOverdue, lastPromise[0], pattern)
    });
  }

  // مرتب‌سازی بر اساس اولویت
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  return alerts.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
}

/**
 * تولید توضیح برای تأخیر
 */
function generateOverdueReasoning(
  daysOverdue: number,
  lastPromise: any,
  pattern: PaymentPattern
): string {
  let reasoning = `${daysOverdue} روز از سررسید گذشته.`;

  if (lastPromise) {
    const promiseDays = Math.floor(
      (new Date().getTime() - new Date(lastPromise.promisedDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (promiseDays > 0) {
      reasoning += ` آخرین وعده ${promiseDays} روز پیش بوده که تحقق نیافته.`;
    }
  }

  if (pattern.reliabilityScore < 50) {
    reasoning += ' مشتری سابقه ضعیف در پرداخت به‌موقع دارد.';
  } else if (pattern.reliabilityScore > 80) {
    reasoning += ' این تأخیر غیرعادی است - احتمالاً مشکل خاصی پیش آمده.';
  }

  return reasoning;
}

/**
 * ثبت پرداخت جدید و به‌روزرسانی الگو
 */
export async function recordPayment(
  customerId: number,
  amount: number,
  paymentDate: Date,
  promiseId?: number,
  installmentNumber?: number
): Promise<void> {
  const dayOfWeek = paymentDate.getDay();
  const dayOfMonth = paymentDate.getDate();
  const hourOfDay = paymentDate.getHours();
  const isWeekend = dayOfWeek === 5; // جمعه
  const isEndOfMonth = dayOfMonth >= 25;

  // محاسبه تأخیر
  let daysLate = 0;
  let wasOnTime = true;
  
  if (promiseId) {
    const promise = await db.select()
      .from(paymentPromises)
      .where(eq(paymentPromises.id, promiseId))
      .limit(1);
    
    if (promise[0]?.promisedDate) {
      const promiseDate = new Date(promise[0].promisedDate);
      daysLate = Math.floor((paymentDate.getTime() - promiseDate.getTime()) / (1000 * 60 * 60 * 24));
      wasOnTime = daysLate <= 0;
      
      // به‌روزرسانی وضعیت وعده
      await db.update(paymentPromises)
        .set({
          status: wasOnTime ? 'fulfilled' : 'partial',
          actualPaymentDate: paymentDate,
          actualAmount: String(amount),
          updatedAt: new Date()
        })
        .where(eq(paymentPromises.id, promiseId));
    }
  }

  // ثبت در تاریخچه
  await db.insert(paymentHistory).values({
    customerId,
    amount: String(amount),
    paymentDate,
    dayOfWeek,
    dayOfMonth,
    hourOfDay,
    isWeekend,
    isEndOfMonth,
    paymentMethod: 'unknown',
    wasOnTime,
    daysLate: Math.max(0, daysLate),
    promiseId,
    installmentNumber
  });

  // به‌روزرسانی الگوی مشتری
  await updateCustomerPattern(customerId);
}

/**
 * به‌روزرسانی الگوی پرداخت در پروفایل مشتری
 */
export async function updateCustomerPattern(customerId: number): Promise<void> {
  const pattern = await analyzePaymentPattern(customerId);

  await db.update(customers)
    .set({
      preferredPaymentDays: pattern.preferredDaysOfMonth,
      preferredPaymentDayOfWeek: pattern.preferredDayOfWeek,
      preferredPaymentHour: pattern.preferredHour,
      averagePaymentDelay: pattern.averageDelay,
      paymentReliabilityScore: pattern.reliabilityScore,
      lastPaymentDate: pattern.lastPaymentDate,
      totalPaymentsCount: pattern.totalPayments,
      onTimePaymentsCount: pattern.onTimePayments,
      updatedAt: new Date()
    })
    .where(eq(customers.id, customerId));
}

/**
 * تحلیل کامل زمانی مشتری
 */
export async function getFullTimingAnalysis(customerId: number): Promise<TimingAnalysis> {
  const customer = await db.select()
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);

  if (!customer[0]) {
    throw new Error('مشتری یافت نشد');
  }

  const pattern = await analyzePaymentPattern(customerId);
  const bestCallTime = recommendCallTime(
    pattern,
    customer[0].nextInstallmentDate ? new Date(customer[0].nextInstallmentDate) : undefined
  );

  // بررسی تأخیر
  const now = new Date();
  const isOverdue = customer[0].nextInstallmentDate 
    ? new Date(customer[0].nextInstallmentDate) < now && (customer[0].overdueInstallments ?? 0) > 0
    : false;

  let overdueInfo: OverdueAlert | undefined;
  if (isOverdue) {
    const daysOverdue = customer[0].nextInstallmentDate
      ? Math.floor((now.getTime() - new Date(customer[0].nextInstallmentDate).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    const lastPromise = await db.select()
      .from(paymentPromises)
      .where(eq(paymentPromises.customerId, customerId))
      .orderBy(desc(paymentPromises.createdAt))
      .limit(1);

    let priority: 'low' | 'medium' | 'high' | 'critical' = 'low';
    if (daysOverdue > 90) priority = 'critical';
    else if (daysOverdue > 60) priority = 'high';
    else if (daysOverdue > 30) priority = 'medium';

    overdueInfo = {
      customerId,
      customerName: customer[0].name,
      expectedPaymentDate: new Date(customer[0].nextInstallmentDate!),
      daysOverdue,
      lastPromiseDate: lastPromise[0]?.promisedDate ? new Date(lastPromise[0].promisedDate) : null,
      recommendedCallTime: bestCallTime.recommendedDate,
      priority,
      reasoning: generateOverdueReasoning(daysOverdue, lastPromise[0], pattern)
    };
  }

  return {
    customerId,
    paymentPattern: pattern,
    bestCallTime,
    isOverdue,
    overdueInfo
  };
}

/**
 * دریافت لیست تماس‌های امروز بر اساس تحلیل زمانی
 */
export async function getTodaysCallList(): Promise<Array<{
  customerId: number;
  customerName: string;
  phoneNumber: string;
  recommendedHour: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  reasoning: string;
}>> {
  const now = new Date();
  const today = now.getDate();
  const currentHour = now.getHours();

  // مشتریان با تأخیر
  const overdueCustomers = await getOverdueCustomers();
  
  // مشتریان با قسط نزدیک
  const upcomingPayments = await db.select()
    .from(customers)
    .where(
      and(
        gte(customers.nextInstallmentDate, now),
        lte(customers.nextInstallmentDate, new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000))
      )
    );

  const callList = [];

  // افزودن مشتریان با تأخیر
  for (const od of overdueCustomers) {
    const customer = await db.select()
      .from(customers)
      .where(eq(customers.id, od.customerId))
      .limit(1);
    
    if (customer[0]) {
      callList.push({
        customerId: od.customerId,
        customerName: od.customerName,
        phoneNumber: customer[0].phoneNumber,
        recommendedHour: od.recommendedCallTime.getHours(),
        priority: od.priority,
        reasoning: od.reasoning
      });
    }
  }

  // افزودن مشتریان با سررسید نزدیک
  for (const customer of upcomingPayments) {
    const pattern = await analyzePaymentPattern(customer.id);
    const recommendation = recommendCallTime(pattern, customer.nextInstallmentDate ? new Date(customer.nextInstallmentDate) : undefined);
    
    callList.push({
      customerId: customer.id,
      customerName: customer.name,
      phoneNumber: customer.phoneNumber,
      recommendedHour: recommendation.recommendedHour,
      priority: 'medium' as const,
      reasoning: 'سررسید قسط در ۷ روز آینده - یادآوری'
    });
  }

  // مرتب‌سازی بر اساس اولویت و ساعت
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  return callList.sort((a, b) => {
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    return a.recommendedHour - b.recommendedHour;
  });
}

// ==================== EXPORTS ====================

export default {
  analyzePaymentPattern,
  recommendCallTime,
  getOverdueCustomers,
  recordPayment,
  updateCustomerPattern,
  getFullTimingAnalysis,
  getTodaysCallList,
  PERSIAN_DAYS,
  BANK_HOURS,
  TIME_SLOTS
};
