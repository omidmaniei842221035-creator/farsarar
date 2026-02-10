// ============================================
// سیستم تحلیل جامع مشتریان - Customer Analytics Engine
// تحلیل رفتارشناسی براساس اطلاعات جمعیت‌شناختی
// ============================================

import type { Customer } from "@shared/schema";

// === انواع طبقه‌بندی ===

export type AgeGroup = "young" | "young_adult" | "middle_aged" | "senior" | "elderly";
export type IncomeGroup = "low" | "medium" | "high" | "very_high";
export type RiskCategory = "low_risk" | "medium_risk" | "high_risk" | "critical_risk";
export type PaymentBehavior = "excellent" | "good" | "average" | "poor" | "very_poor";
export type CollectionDifficulty = "easy" | "moderate" | "difficult" | "very_difficult";

// === رده‌های سنی ===
export function getAgeGroup(age: number | null | undefined): AgeGroup {
  if (!age) return "middle_aged";
  if (age < 25) return "young";
  if (age < 35) return "young_adult";
  if (age < 50) return "middle_aged";
  if (age < 65) return "senior";
  return "elderly";
}

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  young: "جوان (زیر ۲۵)",
  young_adult: "بزرگسال جوان (۲۵-۳۴)",
  middle_aged: "میانسال (۳۵-۴۹)",
  senior: "بالغ (۵۰-۶۴)",
  elderly: "سالمند (۶۵+)",
};

// === رده‌های درآمدی ===
export function getIncomeGroup(monthlyIncome: string | null | undefined): IncomeGroup {
  if (!monthlyIncome) return "medium";
  const income = parseFloat(monthlyIncome);
  if (income < 10000000) return "low"; // زیر ۱۰ میلیون
  if (income < 30000000) return "medium"; // ۱۰-۳۰ میلیون
  if (income < 80000000) return "high"; // ۳۰-۸۰ میلیون
  return "very_high"; // بالای ۸۰ میلیون
}

export const INCOME_GROUP_LABELS: Record<IncomeGroup, string> = {
  low: "کم‌درآمد (زیر ۱۰ میلیون)",
  medium: "متوسط (۱۰-۳۰ میلیون)",
  high: "بالا (۳۰-۸۰ میلیون)",
  very_high: "خیلی بالا (بالای ۸۰ میلیون)",
};

// === طبقه‌بندی شغلی ===
export const OCCUPATION_CATEGORIES: Record<string, string> = {
  employee: "کارمند",
  self_employed: "آزاد",
  retired: "بازنشسته",
  unemployed: "بیکار",
  student: "دانشجو",
  business_owner: "صاحب کسب‌وکار",
  housewife: "خانه‌دار",
  farmer: "کشاورز",
  military: "نظامی",
  teacher: "معلم",
  doctor: "پزشک",
  engineer: "مهندس",
  lawyer: "وکیل",
  driver: "راننده",
  worker: "کارگر",
};

// === تحلیل رفتار پرداخت ===
export interface PaymentBehaviorAnalysis {
  behavior: PaymentBehavior;
  score: number; // 0-100
  factors: string[];
  recommendations: string[];
}

export function analyzePaymentBehavior(customer: Partial<Customer>): PaymentBehaviorAnalysis {
  let score = 50; // امتیاز پایه
  const factors: string[] = [];
  const recommendations: string[] = [];

  // تأثیر سن
  const ageGroup = getAgeGroup(customer.age ?? null);
  switch (ageGroup) {
    case "young":
      score -= 5;
      factors.push("سن پایین - ریسک بالاتر");
      recommendations.push("استفاده از لحن دوستانه و همدلانه");
      break;
    case "senior":
    case "elderly":
      score += 10;
      factors.push("سن بالا - معمولاً پایبندتر به تعهدات");
      break;
  }

  // تأثیر درآمد
  const incomeGroup = getIncomeGroup(customer.monthlyIncome ?? null);
  switch (incomeGroup) {
    case "low":
      score -= 15;
      factors.push("درآمد پایین - توانایی پرداخت محدود");
      recommendations.push("پیشنهاد تقسیط یا کاهش مبلغ");
      break;
    case "high":
    case "very_high":
      score += 15;
      factors.push("درآمد بالا - توانایی مالی خوب");
      break;
  }

  // تأثیر وضعیت تأهل
  if (customer.maritalStatus === "married") {
    score += 5;
    factors.push("متأهل - معمولاً مسئولیت‌پذیرتر");
    if ((customer.numberOfChildren ?? 0) > 2) {
      score -= 5;
      factors.push("تعداد فرزندان بالا - هزینه‌های خانواده زیاد");
      recommendations.push("درک شرایط خانوادگی");
    }
  }

  // تأثیر نوع سکونت
  if (customer.addressType === "owned") {
    score += 10;
    factors.push("مالک مسکن - ثبات مالی");
  } else if (customer.addressType === "rented") {
    score -= 5;
    factors.push("مستأجر - هزینه اجاره ماهانه");
  }

  // تأثیر شغل
  if (customer.occupationCategory === "unemployed") {
    score -= 25;
    factors.push("بیکار - عدم درآمد ثابت");
    recommendations.push("بررسی امکان کمک یا استمهال");
  } else if (customer.occupationCategory === "retired") {
    score += 5;
    factors.push("بازنشسته - درآمد ثابت");
  } else if (customer.occupationCategory === "business_owner") {
    factors.push("صاحب کسب‌وکار - درآمد متغیر");
    recommendations.push("بررسی وضعیت کسب‌وکار");
  }

  // تأثیر سابقه اعتباری
  if (customer.hasBounceCheck) {
    score -= 20;
    factors.push("سابقه چک برگشتی - ریسک بالا");
    recommendations.push("بررسی دقیق تعهدات قبلی");
  }

  if (customer.hasOtherBankLoans) {
    score -= 10;
    factors.push("بدهی به سایر بانک‌ها - فشار مالی");
  }

  // تأثیر امتیاز اعتباری
  if (customer.creditScore) {
    if (customer.creditScore >= 700) {
      score += 15;
      factors.push("امتیاز اعتباری عالی");
    } else if (customer.creditScore >= 600) {
      score += 5;
      factors.push("امتیاز اعتباری خوب");
    } else if (customer.creditScore < 500) {
      score -= 15;
      factors.push("امتیاز اعتباری ضعیف");
    }
  }

  // محاسبه رفتار پرداخت
  score = Math.max(0, Math.min(100, score));
  let behavior: PaymentBehavior;
  if (score >= 80) behavior = "excellent";
  else if (score >= 65) behavior = "good";
  else if (score >= 45) behavior = "average";
  else if (score >= 25) behavior = "poor";
  else behavior = "very_poor";

  return { behavior, score, factors, recommendations };
}

// === تحلیل سختی وصول ===
export interface CollectionAnalysis {
  difficulty: CollectionDifficulty;
  score: number; // 0-100 (بالاتر = سخت‌تر)
  strategies: string[];
  suggestedTone: string;
  estimatedCalls: number;
  bestContactTime: string;
}

export function analyzeCollectionDifficulty(customer: Partial<Customer>): CollectionAnalysis {
  let difficultyScore = 50;
  const strategies: string[] = [];
  let suggestedTone = "friendly";
  let estimatedCalls = 3;
  let bestContactTime = "صبح (۱۰-۱۲)";

  // تأثیر شخصیت
  switch (customer.personalityType) {
    case "avoider":
      difficultyScore += 25;
      strategies.push("پیگیری مداوم و منظم");
      strategies.push("ایجاد حس فوریت");
      estimatedCalls = 7;
      break;
    case "angry":
      difficultyScore += 20;
      suggestedTone = "empathetic";
      strategies.push("آرام کردن قبل از مذاکره");
      strategies.push("گوش دادن فعال");
      break;
    case "hardship":
      difficultyScore += 15;
      strategies.push("پیشنهاد تقسیط");
      strategies.push("همدلی با شرایط");
      suggestedTone = "empathetic";
      break;
    case "negotiator":
      strategies.push("آماده مذاکره باشید");
      strategies.push("پیشنهادات شفاف");
      suggestedTone = "formal";
      break;
    case "forgetful":
      difficultyScore -= 10;
      strategies.push("یادآوری مکرر");
      strategies.push("ارسال پیامک");
      estimatedCalls = 2;
      break;
    case "disputer":
      difficultyScore += 30;
      strategies.push("مستندات کامل");
      strategies.push("ارجاع به واحد حقوقی");
      suggestedTone = "formal";
      estimatedCalls = 10;
      break;
  }

  // تأثیر منطقه
  if (customer.currentRegion) {
    const region = parseInt(customer.currentRegion) || 0;
    if (region >= 1 && region <= 3) {
      difficultyScore -= 10; // مناطق مرفه تهران
      strategies.push("رویکرد حرفه‌ای و محترمانه");
    } else if (region >= 15 && region <= 20) {
      difficultyScore += 10; // مناطق کم‌درآمدتر
      strategies.push("درک شرایط اقتصادی منطقه");
    }
  }

  // تأثیر شغل بر زمان تماس
  if (customer.occupationCategory === "employee") {
    bestContactTime = "عصر (۱۷-۱۹)";
  } else if (customer.occupationCategory === "business_owner") {
    bestContactTime = "صبح زود (۹-۱۰)";
  } else if (customer.occupationCategory === "retired") {
    bestContactTime = "صبح (۱۰-۱۲)";
  }

  // تعیین سطح سختی
  difficultyScore = Math.max(0, Math.min(100, difficultyScore));
  let difficulty: CollectionDifficulty;
  if (difficultyScore <= 25) difficulty = "easy";
  else if (difficultyScore <= 50) difficulty = "moderate";
  else if (difficultyScore <= 75) difficulty = "difficult";
  else difficulty = "very_difficult";

  return {
    difficulty,
    score: difficultyScore,
    strategies,
    suggestedTone,
    estimatedCalls,
    bestContactTime,
  };
}

// === گزارش جامع جمعیت‌شناختی ===
export interface DemographicReport {
  totalCustomers: number;
  byAgeGroup: Record<AgeGroup, { count: number; percentage: number; avgDebt: number; avgPaymentScore: number }>;
  byGender: Record<string, { count: number; percentage: number; avgDebt: number }>;
  byIncomeLevel: Record<IncomeGroup, { count: number; percentage: number; avgDebt: number; avgPaymentRate: number }>;
  byOccupation: Record<string, { count: number; percentage: number; avgDebt: number }>;
  byMaritalStatus: Record<string, { count: number; percentage: number; avgChildren: number }>;
  byRegion: Record<string, { count: number; percentage: number; avgDebt: number }>;
  byFacilityType: Record<string, { count: number; totalValue: number; avgPaymentRate: number }>;
  topRiskGroups: Array<{ group: string; riskScore: number; count: number }>;
  recommendations: string[];
}

export function generateDemographicReport(customers: Partial<Customer>[]): DemographicReport {
  const total = customers.length || 1;
  
  // ساختار اولیه گزارش
  const report: DemographicReport = {
    totalCustomers: customers.length,
    byAgeGroup: {
      young: { count: 0, percentage: 0, avgDebt: 0, avgPaymentScore: 0 },
      young_adult: { count: 0, percentage: 0, avgDebt: 0, avgPaymentScore: 0 },
      middle_aged: { count: 0, percentage: 0, avgDebt: 0, avgPaymentScore: 0 },
      senior: { count: 0, percentage: 0, avgDebt: 0, avgPaymentScore: 0 },
      elderly: { count: 0, percentage: 0, avgDebt: 0, avgPaymentScore: 0 },
    },
    byGender: {},
    byIncomeLevel: {
      low: { count: 0, percentage: 0, avgDebt: 0, avgPaymentRate: 0 },
      medium: { count: 0, percentage: 0, avgDebt: 0, avgPaymentRate: 0 },
      high: { count: 0, percentage: 0, avgDebt: 0, avgPaymentRate: 0 },
      very_high: { count: 0, percentage: 0, avgDebt: 0, avgPaymentRate: 0 },
    },
    byOccupation: {},
    byMaritalStatus: {},
    byRegion: {},
    byFacilityType: {},
    topRiskGroups: [],
    recommendations: [],
  };

  // جمع‌آوری داده‌ها
  const debtByAge: Record<AgeGroup, number[]> = {
    young: [], young_adult: [], middle_aged: [], senior: [], elderly: []
  };
  const paymentScoreByAge: Record<AgeGroup, number[]> = {
    young: [], young_adult: [], middle_aged: [], senior: [], elderly: []
  };
  const debtByGender: Record<string, number[]> = {};
  const debtByIncome: Record<IncomeGroup, number[]> = {
    low: [], medium: [], high: [], very_high: []
  };
  const debtByOccupation: Record<string, number[]> = {};
  const childrenByMarital: Record<string, number[]> = {};
  const debtByRegion: Record<string, number[]> = {};

  for (const customer of customers) {
    const debt = parseFloat(customer.debtAmount?.toString() || "0");
    const paymentScore = customer.paymentIntentScore ?? 50;

    // سن
    const ageGroup = getAgeGroup(customer.age ?? null);
    report.byAgeGroup[ageGroup].count++;
    debtByAge[ageGroup].push(debt);
    paymentScoreByAge[ageGroup].push(paymentScore);

    // جنسیت
    const gender = customer.gender || "unknown";
    if (!report.byGender[gender]) {
      report.byGender[gender] = { count: 0, percentage: 0, avgDebt: 0 };
      debtByGender[gender] = [];
    }
    report.byGender[gender].count++;
    debtByGender[gender].push(debt);

    // درآمد
    const incomeGroup = getIncomeGroup(customer.monthlyIncome ?? null);
    report.byIncomeLevel[incomeGroup].count++;
    debtByIncome[incomeGroup].push(debt);

    // شغل
    const occupation = customer.occupationCategory || customer.occupation || "unknown";
    if (!report.byOccupation[occupation]) {
      report.byOccupation[occupation] = { count: 0, percentage: 0, avgDebt: 0 };
      debtByOccupation[occupation] = [];
    }
    report.byOccupation[occupation].count++;
    debtByOccupation[occupation].push(debt);

    // وضعیت تأهل
    const marital = customer.maritalStatus || "unknown";
    if (!report.byMaritalStatus[marital]) {
      report.byMaritalStatus[marital] = { count: 0, percentage: 0, avgChildren: 0 };
      childrenByMarital[marital] = [];
    }
    report.byMaritalStatus[marital].count++;
    childrenByMarital[marital].push(customer.numberOfChildren ?? 0);

    // منطقه
    const region = customer.currentRegion || customer.currentCity || "unknown";
    if (!report.byRegion[region]) {
      report.byRegion[region] = { count: 0, percentage: 0, avgDebt: 0 };
      debtByRegion[region] = [];
    }
    report.byRegion[region].count++;
    debtByRegion[region].push(debt);

    // نوع تسهیلات
    if (customer.facilityTypes) {
      for (const facilityType of customer.facilityTypes) {
        if (!report.byFacilityType[facilityType]) {
          report.byFacilityType[facilityType] = { count: 0, totalValue: 0, avgPaymentRate: 0 };
        }
        report.byFacilityType[facilityType].count++;
        report.byFacilityType[facilityType].totalValue += debt;
      }
    }
  }

  // محاسبه میانگین‌ها و درصدها
  const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  for (const group of Object.keys(report.byAgeGroup) as AgeGroup[]) {
    report.byAgeGroup[group].percentage = (report.byAgeGroup[group].count / total) * 100;
    report.byAgeGroup[group].avgDebt = avg(debtByAge[group]);
    report.byAgeGroup[group].avgPaymentScore = avg(paymentScoreByAge[group]);
  }

  for (const gender of Object.keys(report.byGender)) {
    report.byGender[gender].percentage = (report.byGender[gender].count / total) * 100;
    report.byGender[gender].avgDebt = avg(debtByGender[gender]);
  }

  for (const income of Object.keys(report.byIncomeLevel) as IncomeGroup[]) {
    report.byIncomeLevel[income].percentage = (report.byIncomeLevel[income].count / total) * 100;
    report.byIncomeLevel[income].avgDebt = avg(debtByIncome[income]);
  }

  for (const occ of Object.keys(report.byOccupation)) {
    report.byOccupation[occ].percentage = (report.byOccupation[occ].count / total) * 100;
    report.byOccupation[occ].avgDebt = avg(debtByOccupation[occ]);
  }

  for (const marital of Object.keys(report.byMaritalStatus)) {
    report.byMaritalStatus[marital].percentage = (report.byMaritalStatus[marital].count / total) * 100;
    report.byMaritalStatus[marital].avgChildren = avg(childrenByMarital[marital]);
  }

  for (const region of Object.keys(report.byRegion)) {
    report.byRegion[region].percentage = (report.byRegion[region].count / total) * 100;
    report.byRegion[region].avgDebt = avg(debtByRegion[region]);
  }

  // شناسایی گروه‌های پرریسک
  const riskGroups: Array<{ group: string; riskScore: number; count: number }> = [];
  
  for (const [group, data] of Object.entries(report.byAgeGroup)) {
    if (data.avgPaymentScore < 40 && data.count > 0) {
      riskGroups.push({ group: AGE_GROUP_LABELS[group as AgeGroup], riskScore: 100 - data.avgPaymentScore, count: data.count });
    }
  }
  
  for (const [occ, data] of Object.entries(report.byOccupation)) {
    if (occ === "unemployed" && data.count > 0) {
      riskGroups.push({ group: `شغل: ${OCCUPATION_CATEGORIES[occ] || occ}`, riskScore: 85, count: data.count });
    }
  }

  report.topRiskGroups = riskGroups.sort((a, b) => b.riskScore - a.riskScore).slice(0, 5);

  // توصیه‌ها
  if (report.byIncomeLevel.low.count > total * 0.3) {
    report.recommendations.push("بیش از ۳۰٪ مشتریان کم‌درآمد هستند - برنامه تقسیط ویژه پیشنهاد شود");
  }
  if (report.byAgeGroup.young.count > total * 0.25) {
    report.recommendations.push("تعداد زیاد مشتریان جوان - استفاده از کانال‌های دیجیتال");
  }
  if (report.byMaritalStatus["married"]?.avgChildren > 2) {
    report.recommendations.push("میانگین فرزندان بالا - درک فشار مالی خانواده‌ها");
  }

  return report;
}

// === تحلیل پروفایل کامل مشتری ===
export interface CustomerProfile {
  demographic: {
    ageGroup: string;
    incomeGroup: string;
    occupation: string;
    education: string;
    maritalStatus: string;
    location: string;
    familySize: number;
  };
  financial: {
    totalDebt: number;
    monthlyIncome: number;
    debtToIncomeRatio: number;
    creditScore: number;
    paymentHistory: string;
  };
  behavioral: PaymentBehaviorAnalysis;
  collection: CollectionAnalysis;
  riskCategory: RiskCategory;
  suggestedApproach: {
    tone: string;
    strategy: string;
    negotiationTechniques: string[];
    avoidTechniques: string[];
  };
  summary: string;
}

export function generateCustomerProfile(customer: Partial<Customer>): CustomerProfile {
  const behavioral = analyzePaymentBehavior(customer);
  const collection = analyzeCollectionDifficulty(customer);

  const monthlyIncome = parseFloat(customer.monthlyIncome?.toString() || "0");
  const totalDebt = parseFloat(customer.debtAmount?.toString() || "0");
  const debtToIncomeRatio = monthlyIncome > 0 ? (totalDebt / monthlyIncome) : 0;

  // تعیین دسته ریسک
  let riskCategory: RiskCategory;
  if (behavioral.score >= 70 && collection.score <= 30) {
    riskCategory = "low_risk";
  } else if (behavioral.score >= 50 && collection.score <= 50) {
    riskCategory = "medium_risk";
  } else if (behavioral.score >= 30 || collection.score <= 70) {
    riskCategory = "high_risk";
  } else {
    riskCategory = "critical_risk";
  }

  // تکنیک‌های پیشنهادی
  const negotiationTechniques: string[] = [];
  const avoidTechniques: string[] = [];

  if (customer.personalityType === "angry") {
    negotiationTechniques.push("همدلی تاکتیکی", "گوش دادن فعال", "آینه‌کاری احساسات");
    avoidTechniques.push("لحن رسمی خشک", "فشار مستقیم");
  } else if (customer.personalityType === "negotiator") {
    negotiationTechniques.push("پیشنهادات شفاف", "مذاکره برد-برد", "امتیازات متقابل");
    avoidTechniques.push("اولتیماتوم", "عدم انعطاف");
  } else if (customer.personalityType === "hardship") {
    negotiationTechniques.push("تقسیط بلندمدت", "کاهش جریمه", "درک شرایط");
    avoidTechniques.push("تهدید قانونی", "فشار مالی");
  }

  // خلاصه
  const ageGroup = getAgeGroup(customer.age ?? null);
  const incomeGroup = getIncomeGroup(customer.monthlyIncome ?? null);
  const summary = `مشتری ${AGE_GROUP_LABELS[ageGroup]}، ${INCOME_GROUP_LABELS[incomeGroup]}، ${customer.occupationCategory ? OCCUPATION_CATEGORIES[customer.occupationCategory] || customer.occupationCategory : "شغل نامشخص"}. ریسک: ${riskCategory === "low_risk" ? "کم" : riskCategory === "medium_risk" ? "متوسط" : riskCategory === "high_risk" ? "بالا" : "بحرانی"}. رویکرد پیشنهادی: ${collection.suggestedTone}.`;

  return {
    demographic: {
      ageGroup: AGE_GROUP_LABELS[ageGroup],
      incomeGroup: INCOME_GROUP_LABELS[incomeGroup],
      occupation: customer.occupation || "نامشخص",
      education: customer.educationLevel || "نامشخص",
      maritalStatus: customer.maritalStatus || "نامشخص",
      location: customer.currentCity || "نامشخص",
      familySize: 1 + (customer.numberOfChildren ?? 0) + (customer.numberOfDependents ?? 0),
    },
    financial: {
      totalDebt,
      monthlyIncome,
      debtToIncomeRatio,
      creditScore: customer.creditScore ?? 0,
      paymentHistory: behavioral.behavior,
    },
    behavioral,
    collection,
    riskCategory,
    suggestedApproach: {
      tone: collection.suggestedTone,
      strategy: collection.strategies[0] || "رویکرد استاندارد",
      negotiationTechniques,
      avoidTechniques,
    },
    summary,
  };
}

// === مقایسه گروه‌های جمعیتی ===
export interface GroupComparison {
  groupA: { name: string; count: number; avgDebt: number; avgPaymentScore: number };
  groupB: { name: string; count: number; avgDebt: number; avgPaymentScore: number };
  debtDifference: number;
  paymentScoreDifference: number;
  recommendation: string;
}

export function compareGroups(
  customers: Partial<Customer>[],
  groupAFilter: (c: Partial<Customer>) => boolean,
  groupBFilter: (c: Partial<Customer>) => boolean,
  groupAName: string,
  groupBName: string
): GroupComparison {
  const groupA = customers.filter(groupAFilter);
  const groupB = customers.filter(groupBFilter);

  const avgDebtA = groupA.length
    ? groupA.reduce((sum, c) => sum + parseFloat(c.debtAmount?.toString() || "0"), 0) / groupA.length
    : 0;
  const avgDebtB = groupB.length
    ? groupB.reduce((sum, c) => sum + parseFloat(c.debtAmount?.toString() || "0"), 0) / groupB.length
    : 0;

  const avgScoreA = groupA.length
    ? groupA.reduce((sum, c) => sum + (c.paymentIntentScore ?? 50), 0) / groupA.length
    : 50;
  const avgScoreB = groupB.length
    ? groupB.reduce((sum, c) => sum + (c.paymentIntentScore ?? 50), 0) / groupB.length
    : 50;

  const debtDiff = avgDebtA - avgDebtB;
  const scoreDiff = avgScoreA - avgScoreB;

  let recommendation = "";
  if (Math.abs(scoreDiff) > 15) {
    if (scoreDiff > 0) {
      recommendation = `گروه ${groupAName} تمایل بالاتری به پرداخت دارد. اولویت‌بندی تماس با این گروه`;
    } else {
      recommendation = `گروه ${groupBName} تمایل بالاتری به پرداخت دارد. اولویت‌بندی تماس با این گروه`;
    }
  }

  return {
    groupA: { name: groupAName, count: groupA.length, avgDebt: avgDebtA, avgPaymentScore: avgScoreA },
    groupB: { name: groupBName, count: groupB.length, avgDebt: avgDebtB, avgPaymentScore: avgScoreB },
    debtDifference: debtDiff,
    paymentScoreDifference: scoreDiff,
    recommendation,
  };
}
