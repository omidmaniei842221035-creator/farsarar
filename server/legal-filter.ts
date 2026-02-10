/**
 * فیلتر حقوقی - Legal Filter for AI Banking Calls
 * Based on Iranian Banking Regulations
 * 
 * این ماژول کلمات و عباراتی که استفاده از آنها در تماس‌های وصول مطالبات ممنوع است را فیلتر می‌کند
 */

// کلمات ممنوعه - استفاده از این کلمات نقض قوانین بانکی است
export const FORBIDDEN_WORDS = [
  "باید",           // Must - implies obligation/force
  "دادگاه",         // Court
  "شکایت",          // Complaint/lawsuit
  "توقیف",          // Seizure
  "مجبور",          // Forced
  "زندان",          // Prison
  "حکم",            // Verdict/order
  "اجرا",           // Execution (legal)
  "الزام",          // Obligation
  "تهدید",          // Threat
  "مصادره",         // Confiscation
  "جریمه",          // Penalty/fine
  "پیگرد",          // Prosecution
  "قانونی",         // Legal action (when threatening)
];

// عبارات ممنوعه - Forbidden phrases
export const FORBIDDEN_PHRASES = [
  "مجبورتون می‌کنیم",
  "باید پرداخت کنید",
  "از دادگاه",
  "شکایت می‌کنیم",
  "توقیف حساب",
  "حقوقی می‌کنیم",
  "پیگرد قانونی",
  "مصادره اموال",
  "اجبار به پرداخت",
];

// کلمات جایگزین برای لحن نرم‌تر
export const SOFT_ALTERNATIVES: Record<string, string> = {
  "باید": "پیشنهاد می‌کنم",
  "مجبور": "بهتره",
  "الزام": "توصیه",
  "جریمه": "هزینه اضافی",
};

// سطح خطر نقض حقوقی
export type LegalViolationLevel = "none" | "warning" | "critical";

export interface LegalCheckResult {
  isViolation: boolean;
  level: LegalViolationLevel;
  detectedWords: string[];
  detectedPhrases: string[];
  suggestions: string[];
  originalText: string;
  filteredText: string;
}

/**
 * بررسی متن برای نقض‌های حقوقی
 */
export function checkLegalViolation(text: string): LegalCheckResult {
  const detectedWords: string[] = [];
  const detectedPhrases: string[] = [];
  const suggestions: string[] = [];
  let filteredText = text;

  // بررسی کلمات ممنوعه
  for (const word of FORBIDDEN_WORDS) {
    if (text.includes(word)) {
      detectedWords.push(word);
      // جایگزینی با کلمه نرم‌تر
      if (SOFT_ALTERNATIVES[word]) {
        filteredText = filteredText.replace(new RegExp(word, "g"), SOFT_ALTERNATIVES[word]);
        suggestions.push(`"${word}" → "${SOFT_ALTERNATIVES[word]}"`);
      } else {
        // حذف کلمه ممنوعه
        filteredText = filteredText.replace(new RegExp(word, "g"), "...");
        suggestions.push(`"${word}" حذف شد`);
      }
    }
  }

  // بررسی عبارات ممنوعه
  for (const phrase of FORBIDDEN_PHRASES) {
    if (text.includes(phrase)) {
      detectedPhrases.push(phrase);
      filteredText = filteredText.replace(new RegExp(phrase, "g"), "...");
      suggestions.push(`عبارت "${phrase}" حذف شد`);
    }
  }

  const isViolation = detectedWords.length > 0 || detectedPhrases.length > 0;
  let level: LegalViolationLevel = "none";

  if (detectedPhrases.length > 0) {
    level = "critical";
  } else if (detectedWords.length > 0) {
    level = "warning";
  }

  return {
    isViolation,
    level,
    detectedWords,
    detectedPhrases,
    suggestions,
    originalText: text,
    filteredText,
  };
}

/**
 * فیلتر خودکار متن و حذف کلمات ممنوعه
 */
export function filterLegalViolations(text: string): string {
  const result = checkLegalViolation(text);
  return result.filteredText;
}

/**
 * بررسی آیا متن امن است برای ارسال
 */
export function isTextLegallySafe(text: string): boolean {
  const result = checkLegalViolation(text);
  return !result.isViolation;
}

/**
 * لاگ نقض‌های حقوقی برای بازبینی
 */
export interface LegalViolationLog {
  timestamp: Date;
  callId?: number;
  customerId?: number;
  originalText: string;
  violation: LegalCheckResult;
  actionTaken: "filtered" | "blocked" | "logged";
}

const violationLogs: LegalViolationLog[] = [];

export function logLegalViolation(
  callId: number | undefined,
  customerId: number | undefined,
  text: string,
  violation: LegalCheckResult,
  action: "filtered" | "blocked" | "logged"
): void {
  violationLogs.push({
    timestamp: new Date(),
    callId,
    customerId,
    originalText: text,
    violation,
    actionTaken: action,
  });
}

export function getLegalViolationLogs(): LegalViolationLog[] {
  return [...violationLogs];
}

export function clearLegalViolationLogs(): void {
  violationLogs.length = 0;
}

/**
 * دریافت آمار نقض‌های حقوقی
 */
export function getLegalViolationStats(): {
  total: number;
  byLevel: Record<LegalViolationLevel, number>;
  byAction: Record<string, number>;
  topViolatedWords: { word: string; count: number }[];
} {
  const byLevel: Record<LegalViolationLevel, number> = {
    none: 0,
    warning: 0,
    critical: 0,
  };

  const byAction: Record<string, number> = {
    filtered: 0,
    blocked: 0,
    logged: 0,
  };

  const wordCounts: Record<string, number> = {};

  for (const log of violationLogs) {
    byLevel[log.violation.level]++;
    byAction[log.actionTaken]++;

    for (const word of log.violation.detectedWords) {
      wordCounts[word] = (wordCounts[word] || 0) + 1;
    }
  }

  const topViolatedWords = Object.entries(wordCounts)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    total: violationLogs.length,
    byLevel,
    byAction,
    topViolatedWords,
  };
}
