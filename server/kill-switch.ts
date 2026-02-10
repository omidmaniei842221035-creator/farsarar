/**
 * Kill-Switch - سیستم قطع اضطراری تماس
 * Based on Iranian Banking Call Center Safety Protocols
 * 
 * تریگرها:
 * - نقض حقوقی (legal_violation)
 * - فریاد مشتری (customer_shouting)
 * - سکوت بیش از ۱۰ ثانیه (silence_over_10s)
 * - توهین تشخیص داده شده (insult_detected)
 */

import { checkLegalViolation, logLegalViolation, type LegalCheckResult } from "./legal-filter";

// انواع تریگر Kill-Switch
export type KillSwitchTrigger =
  | "legal_violation"
  | "customer_shouting"
  | "silence_over_10s"
  | "insult_detected"
  | "customer_request"
  | "max_duration_exceeded"
  | "manual_override"
  | "system_error";

// اقدامات Kill-Switch
export type KillSwitchAction = "stop_tts" | "polite_hangup" | "log_event" | "alert_supervisor";

// تنظیمات Kill-Switch
export interface KillSwitchConfig {
  triggers: {
    legalViolation: boolean;
    customerShouting: boolean;
    silenceTimeout: number; // seconds
    insultDetection: boolean;
    maxDuration: number; // seconds
  };
  actions: KillSwitchAction[];
  politeHangupMessage: string;
}

// تنظیمات پیش‌فرض
export const DEFAULT_KILL_SWITCH_CONFIG: KillSwitchConfig = {
  triggers: {
    legalViolation: true,
    customerShouting: true,
    silenceTimeout: 10,
    insultDetection: true,
    maxDuration: 360, // 6 minutes
  },
  actions: ["stop_tts", "polite_hangup", "log_event"],
  politeHangupMessage: "متوجهم. از وقتی که گذاشتید ممنونم. روز خوبی داشته باشید.",
};

// نتیجه بررسی Kill-Switch
export interface KillSwitchCheckResult {
  shouldTrigger: boolean;
  trigger?: KillSwitchTrigger;
  reason?: string;
  actions?: KillSwitchAction[];
  hangupMessage?: string;
}

// وضعیت تماس برای بررسی Kill-Switch
export interface CallState {
  callId: number;
  customerId: number;
  startTime: Date;
  lastAudioTime: Date;
  lastCustomerInput?: string;
  customerEmotion?: string;
  audioLevel?: number; // 0-100
  isAISpeaking: boolean;
  silenceStartTime?: Date;
}

// کلمات نشان‌دهنده توهین
const INSULT_PATTERNS = [
  "خفه شو",
  "گم شو",
  "برو گمشو",
  "احمق",
  "بی‌شعور",
  "عوضی",
  "آشغال",
  "مزاحم",
  "ولم کن",
  "دست از سرم بردار",
  "به تو ربطی نداره",
  "فضول",
  "زنگ نزن",
  "بلاک",
];

// الگوهای فریاد
const SHOUTING_INDICATORS = [
  "!!",
  "!!!",
  "نمیخوام!",
  "نه!",
];

// لاگ رویدادهای Kill-Switch
export interface KillSwitchEvent {
  timestamp: Date;
  callId: number;
  customerId: number;
  trigger: KillSwitchTrigger;
  reason: string;
  actionsTaken: KillSwitchAction[];
  customerInput?: string;
}

const killSwitchEvents: KillSwitchEvent[] = [];

/**
 * تشخیص فریاد از متن
 */
function detectShouting(text: string, audioLevel?: number): boolean {
  // بررسی سطح صدا (اگر موجود)
  if (audioLevel !== undefined && audioLevel > 85) {
    return true;
  }

  // بررسی الگوهای متنی
  for (const pattern of SHOUTING_INDICATORS) {
    if (text.includes(pattern)) {
      return true;
    }
  }

  // بررسی همه حروف بزرگ (برای متن انگلیسی)
  const uppercaseRatio = (text.match(/[A-Z]/g) || []).length / text.length;
  if (text.length > 10 && uppercaseRatio > 0.7) {
    return true;
  }

  return false;
}

/**
 * تشخیص توهین از متن
 */
function detectInsult(text: string): { detected: boolean; pattern?: string } {
  const lowerText = text.toLowerCase();

  for (const pattern of INSULT_PATTERNS) {
    if (lowerText.includes(pattern.toLowerCase())) {
      return { detected: true, pattern };
    }
  }

  return { detected: false };
}

/**
 * بررسی سکوت طولانی
 */
function checkSilenceTimeout(
  callState: CallState,
  timeoutSeconds: number
): boolean {
  if (!callState.silenceStartTime) {
    return false;
  }

  const silenceDuration = (new Date().getTime() - callState.silenceStartTime.getTime()) / 1000;
  return silenceDuration >= timeoutSeconds;
}

/**
 * بررسی مدت زمان تماس
 */
function checkMaxDuration(callState: CallState, maxSeconds: number): boolean {
  const duration = (new Date().getTime() - callState.startTime.getTime()) / 1000;
  return duration >= maxSeconds;
}

/**
 * بررسی کامل Kill-Switch
 */
export function checkKillSwitch(
  callState: CallState,
  customerInput?: string,
  aiResponse?: string,
  config: KillSwitchConfig = DEFAULT_KILL_SWITCH_CONFIG
): KillSwitchCheckResult {
  // 1. بررسی نقض حقوقی در پاسخ AI
  if (config.triggers.legalViolation && aiResponse) {
    const legalCheck = checkLegalViolation(aiResponse);
    if (legalCheck.isViolation && legalCheck.level === "critical") {
      logLegalViolation(callState.callId, callState.customerId, aiResponse, legalCheck, "blocked");
      return {
        shouldTrigger: true,
        trigger: "legal_violation",
        reason: `نقض حقوقی: ${legalCheck.detectedWords.join(", ")}`,
        actions: config.actions,
        hangupMessage: config.politeHangupMessage,
      };
    }
  }

  // 2. بررسی فریاد مشتری
  if (config.triggers.customerShouting && customerInput) {
    if (detectShouting(customerInput, callState.audioLevel)) {
      return {
        shouldTrigger: true,
        trigger: "customer_shouting",
        reason: "فریاد یا عصبانیت شدید مشتری",
        actions: config.actions,
        hangupMessage: "متوجه ناراحتیتون هستم. بهتره بعداً تماس بگیریم. روز خوبی داشته باشید.",
      };
    }
  }

  // 3. بررسی توهین
  if (config.triggers.insultDetection && customerInput) {
    const insultCheck = detectInsult(customerInput);
    if (insultCheck.detected) {
      return {
        shouldTrigger: true,
        trigger: "insult_detected",
        reason: `توهین تشخیص داده شد: ${insultCheck.pattern}`,
        actions: config.actions,
        hangupMessage: "از وقتی که گذاشتید ممنونم. روز خوبی داشته باشید.",
      };
    }
  }

  // 4. بررسی سکوت طولانی
  if (checkSilenceTimeout(callState, config.triggers.silenceTimeout)) {
    return {
      shouldTrigger: true,
      trigger: "silence_over_10s",
      reason: `سکوت بیش از ${config.triggers.silenceTimeout} ثانیه`,
      actions: ["stop_tts", "log_event"],
      hangupMessage: "اگه الان وقت ندارید می‌تونم بعداً تماس بگیرم. روز خوبی داشته باشید.",
    };
  }

  // 5. بررسی مدت زمان تماس
  if (checkMaxDuration(callState, config.triggers.maxDuration)) {
    return {
      shouldTrigger: true,
      trigger: "max_duration_exceeded",
      reason: `مدت تماس از ${config.triggers.maxDuration / 60} دقیقه گذشت`,
      actions: ["polite_hangup", "log_event"],
      hangupMessage: "ممنون از وقتتون. اگه سوالی داشتید بعداً تماس بگیرید. روز خوبی داشته باشید.",
    };
  }

  // 6. بررسی درخواست مستقیم قطع تماس
  if (customerInput) {
    const hangupRequests = [
      "خداحافظ",
      "کاری ندارم",
      "تموم کن",
      "قطع کن",
      "نمی‌خوام صحبت کنم",
      "بعداً",
    ];

    for (const phrase of hangupRequests) {
      if (customerInput.includes(phrase)) {
        return {
          shouldTrigger: true,
          trigger: "customer_request",
          reason: "درخواست مشتری برای پایان تماس",
          actions: ["polite_hangup", "log_event"],
          hangupMessage: "باشه، ممنون از وقتتون. روز خوبی داشته باشید.",
        };
      }
    }
  }

  return { shouldTrigger: false };
}

/**
 * ثبت رویداد Kill-Switch
 */
export function logKillSwitchEvent(
  callState: CallState,
  trigger: KillSwitchTrigger,
  reason: string,
  actionsTaken: KillSwitchAction[],
  customerInput?: string
): void {
  killSwitchEvents.push({
    timestamp: new Date(),
    callId: callState.callId,
    customerId: callState.customerId,
    trigger,
    reason,
    actionsTaken,
    customerInput,
  });
}

/**
 * دریافت رویدادهای Kill-Switch
 */
export function getKillSwitchEvents(): KillSwitchEvent[] {
  return [...killSwitchEvents];
}

/**
 * آمار Kill-Switch
 */
export function getKillSwitchStats(): {
  total: number;
  byTrigger: Record<KillSwitchTrigger, number>;
  recentEvents: KillSwitchEvent[];
} {
  const byTrigger: Record<KillSwitchTrigger, number> = {
    legal_violation: 0,
    customer_shouting: 0,
    silence_over_10s: 0,
    insult_detected: 0,
    customer_request: 0,
    max_duration_exceeded: 0,
    manual_override: 0,
    system_error: 0,
  };

  for (const event of killSwitchEvents) {
    byTrigger[event.trigger]++;
  }

  return {
    total: killSwitchEvents.length,
    byTrigger,
    recentEvents: killSwitchEvents.slice(-10),
  };
}

/**
 * پاک‌سازی رویدادهای قدیمی
 */
export function clearOldKillSwitchEvents(daysToKeep: number = 30): number {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

  const originalLength = killSwitchEvents.length;
  const filtered = killSwitchEvents.filter((e) => e.timestamp >= cutoffDate);
  killSwitchEvents.length = 0;
  killSwitchEvents.push(...filtered);

  return originalLength - filtered.length;
}

/**
 * اجرای اقدامات Kill-Switch
 */
export function executeKillSwitchActions(
  result: KillSwitchCheckResult,
  callState: CallState,
  callbacks?: {
    onStopTTS?: () => void;
    onHangup?: (message: string) => void;
    onLogEvent?: (event: KillSwitchEvent) => void;
    onAlertSupervisor?: (callId: number, reason: string) => void;
  }
): void {
  if (!result.shouldTrigger || !result.actions) {
    return;
  }

  // لاگ رویداد
  logKillSwitchEvent(
    callState,
    result.trigger!,
    result.reason!,
    result.actions,
    callState.lastCustomerInput
  );

  for (const action of result.actions) {
    switch (action) {
      case "stop_tts":
        callbacks?.onStopTTS?.();
        break;
      case "polite_hangup":
        callbacks?.onHangup?.(result.hangupMessage || DEFAULT_KILL_SWITCH_CONFIG.politeHangupMessage);
        break;
      case "log_event":
        callbacks?.onLogEvent?.(killSwitchEvents[killSwitchEvents.length - 1]);
        break;
      case "alert_supervisor":
        callbacks?.onAlertSupervisor?.(callState.callId, result.reason!);
        break;
    }
  }
}
