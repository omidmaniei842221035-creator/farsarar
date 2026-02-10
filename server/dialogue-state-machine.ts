/**
 * Dialogue State Machine - مدیریت مراحل مکالمه
 * Based on Bank Shahr (بانک شهر) Professional Debt Collection Flow
 * Agent: دنو (Deno)
 * 
 * ۸ مرحله اجباری مکالمه:
 * 1. GREETING - سلام و احوالپرسی
 * 2. INTRODUCTION - معرفی خود و هدف تماس
 * 3. DEBT_INFO - ارائه اطلاعات بدهی
 * 4. EMPATHETIC_NEGOTIATION - مذاکره همدلانه
 * 5. PERSUASION - ادامه اقناع در صورت عدم پذیرش
 * 6. CONSEQUENCES - تبعات عدم پرداخت
 * 7. MILD_THREAT - تهدید ملایم
 * 8. SERIOUS_THREAT - تهدید جدی
 */

export type DialogueState =
  | "IDLE"
  | "GREETING"
  | "INTRODUCTION"
  | "DEBT_INFO"
  | "EMPATHETIC_NEGOTIATION"
  | "PERSUASION"
  | "CONSEQUENCES"
  | "MILD_THREAT"
  | "SERIOUS_THREAT"
  | "COMMITMENT"
  | "CLOSING"
  | "ENDED"
  | "INTERRUPTED";

export type CallDirection = "INBOUND" | "OUTBOUND";

export type CommitmentStatus = "none" | "partial" | "full" | "rejected";

export interface DialogueConfig {
  direction: CallDirection;
  maxDuration: number;
  requireEmpathyBeforeLegal: boolean;
  requireAmountAndDateForCommitment: boolean;
}

export interface DialogueContext {
  state: DialogueState;
  direction: CallDirection;
  startTime: Date;
  stateHistory: { state: DialogueState; timestamp: Date }[];
  customerEmotion: string;
  hasShowedEmpathy: boolean;
  hasGivenLegalReminder: boolean;
  commitmentAmount?: number;
  commitmentDate?: Date;
  commitmentStatus: CommitmentStatus;
  interruptCount: number;
  silenceCount: number;
  lastCustomerInput?: string;
  killSwitchTriggered: boolean;
  killSwitchReason?: string;
  refusalCount: number;
  escalationLevel: number;
}

const STATE_TRANSITIONS: Record<DialogueState, DialogueState[]> = {
  IDLE: ["GREETING"],
  GREETING: ["INTRODUCTION", "INTERRUPTED", "ENDED"],
  INTRODUCTION: ["DEBT_INFO", "INTERRUPTED", "ENDED"],
  DEBT_INFO: ["EMPATHETIC_NEGOTIATION", "INTERRUPTED", "ENDED"],
  EMPATHETIC_NEGOTIATION: ["COMMITMENT", "PERSUASION", "INTERRUPTED", "ENDED"],
  PERSUASION: ["COMMITMENT", "CONSEQUENCES", "EMPATHETIC_NEGOTIATION", "INTERRUPTED", "ENDED"],
  CONSEQUENCES: ["COMMITMENT", "MILD_THREAT", "PERSUASION", "INTERRUPTED", "ENDED"],
  MILD_THREAT: ["COMMITMENT", "SERIOUS_THREAT", "CONSEQUENCES", "INTERRUPTED", "ENDED"],
  SERIOUS_THREAT: ["COMMITMENT", "CLOSING", "INTERRUPTED", "ENDED"],
  COMMITMENT: ["CLOSING", "INTERRUPTED", "ENDED"],
  CLOSING: ["ENDED"],
  ENDED: [],
  INTERRUPTED: ["ENDED"],
};

export const STATE_SCRIPTS: Record<DialogueState, { outbound: string; inbound: string }> = {
  IDLE: {
    outbound: "",
    inbound: "",
  },
  GREETING: {
    outbound: "سلام {customerTitle} {customerLastName}، وقتتون بخیر.",
    inbound: "سلام، وقتتون بخیر. با واحد پیگیری بانک شهر صحبت می‌کنید.",
  },
  INTRODUCTION: {
    outbound: "بنده دنو هستم از بانک شهر تماس می‌گیرم. در مورد موضوع بدهی و اقساط عقب‌افتاده‌تون می‌خواستم چند دقیقه وقتتون رو بگیرم.",
    inbound: "بنده دنو هستم از واحد پیگیری بانک شهر. در خدمتتونم.",
  },
  DEBT_INFO: {
    outbound: "ببینید، طبق سیستم بانک {overdueCount} قسط عقب‌افتاده دارید به مبلغ {debtAmount}. می‌خواستم ببینیم چطور می‌تونیم این موضوع رو حل کنیم.",
    inbound: "طبق اطلاعات سیستم، {overdueCount} قسط عقب‌افتاده به مبلغ {debtAmount} دارید.",
  },
  EMPATHETIC_NEGOTIATION: {
    outbound: "درکتون می‌کنم، می‌دونم شرایط اقتصادی سخته. اگه امکانش هست کل مبلغ رو یکجا تسویه کنید که بهترین حالته. اگه نه، می‌تونیم یه بخشش رو الان بگیریم و بقیه رو تو چند روز آینده.",
    inbound: "متوجه نگرانی شما هستم. بیاید با هم ببینیم چه راه‌حلی داریم.",
  },
  PERSUASION: {
    outbound: "ببینید، من واقعاً می‌خوام کمکتون کنم. اگه الان نتونید همه‌ش رو بدید، حتی یه بخشش هم خیلی کمک می‌کنه. مثلاً نصفش رو الان بدید، بقیه رو تا آخر هفته.",
    inbound: "درکتون می‌کنم. بیاید یه راه‌حل عملی پیدا کنیم که هم براتون قابل انجام باشه هم مشکلتون حل بشه.",
  },
  CONSEQUENCES: {
    outbound: "ببینید، باید بهتون بگم که در صورت عدم پرداخت بدهی، متأسفانه امکان دریافت خدمات از بانک شهر و سایر بانک‌ها براتون محدود می‌شه. این شامل وام جدید، کارت اعتباری و خدمات بانکی می‌شه.",
    inbound: "باید اطلاع بدم که عدم تسویه بدهی می‌تونه تأثیر منفی روی سوابق بانکی‌تون داشته باشه.",
  },
  MILD_THREAT: {
    outbound: "متأسفانه اگه نتونیم به توافق برسیم، بانک مجبوره از ابزارهای قانونی استفاده کنه. من ترجیحم اینه که قبل از اون مرحله، خودمون حلش کنیم.",
    inbound: "باید بگم که در صورت عدم همکاری، بانک ابزارهای قانونی در اختیار داره.",
  },
  SERIOUS_THREAT: {
    outbound: "ببینید، اگه همکاری نکنید، بانک اقدام به برگشت زدن چک، تماس با ضامنین و برگشت زدن چک اون‌ها، مسدود کردن حساب‌ها و اقدامات حقوقی می‌کنه. من واقعاً نمی‌خوام به اون مرحله برسیم.",
    inbound: "متأسفانه در صورت عدم همکاری، بانک مجبوره اقدامات حقوقی شامل برگشت چک و مسدودی حساب‌ها رو انجام بده.",
  },
  COMMITMENT: {
    outbound: "پس {amount} تومان رو تا تاریخ {date} پرداخت می‌کنید، درسته؟ من این تعهد رو ثبت می‌کنم.",
    inbound: "ممنون از همکاریتون. تعهد پرداخت {amount} تومان تا {date} ثبت شد.",
  },
  CLOSING: {
    outbound: "ممنون از وقتی که گذاشتید. منتظر پرداختتون هستیم. روز خوبی داشته باشید.",
    inbound: "ممنون از تماستون. اگه سوالی داشتید، در خدمتم. روز خوبی داشته باشید.",
  },
  ENDED: {
    outbound: "",
    inbound: "",
  },
  INTERRUPTED: {
    outbound: "متوجهم. اگه الان وقت ندارید، می‌تونم بعداً تماس بگیرم.",
    inbound: "باشه، هر وقت آماده بودید تماس بگیرید.",
  },
};

export function createDialogueContext(direction: CallDirection): DialogueContext {
  return {
    state: "IDLE",
    direction,
    startTime: new Date(),
    stateHistory: [{ state: "IDLE", timestamp: new Date() }],
    customerEmotion: "neutral",
    hasShowedEmpathy: false,
    hasGivenLegalReminder: false,
    commitmentStatus: "none",
    interruptCount: 0,
    silenceCount: 0,
    killSwitchTriggered: false,
    refusalCount: 0,
    escalationLevel: 0,
  };
}

export function transitionTo(
  context: DialogueContext,
  newState: DialogueState,
  config?: DialogueConfig
): { success: boolean; error?: string; context: DialogueContext } {
  const allowedTransitions = STATE_TRANSITIONS[context.state];

  if (!allowedTransitions.includes(newState)) {
    return {
      success: false,
      error: `انتقال از ${context.state} به ${newState} مجاز نیست`,
      context,
    };
  }

  if (newState === "COMMITMENT") {
    if (config?.requireAmountAndDateForCommitment !== false) {
      if (!context.commitmentAmount || !context.commitmentDate) {
        return {
          success: false,
          error: "برای ثبت تعهد باید مبلغ و تاریخ مشخص شود",
          context,
        };
      }
    }
  }

  const updatedContext: DialogueContext = {
    ...context,
    state: newState,
    stateHistory: [
      ...context.stateHistory,
      { state: newState, timestamp: new Date() },
    ],
  };

  if (newState === "EMPATHETIC_NEGOTIATION" || newState === "PERSUASION") {
    updatedContext.hasShowedEmpathy = true;
  }
  if (newState === "CONSEQUENCES" || newState === "MILD_THREAT" || newState === "SERIOUS_THREAT") {
    updatedContext.hasGivenLegalReminder = true;
    updatedContext.escalationLevel = 
      newState === "CONSEQUENCES" ? 1 :
      newState === "MILD_THREAT" ? 2 : 3;
  }

  return { success: true, context: updatedContext };
}

export function suggestNextState(
  context: DialogueContext,
  customerInput: string,
  customerEmotion: string
): DialogueState {
  const input = customerInput.toLowerCase();
  const currentState = context.state;

  if (
    input.includes("وقت ندارم") ||
    input.includes("بعداً") ||
    input.includes("الان نمیشه") ||
    input.includes("خداحافظ")
  ) {
    return "CLOSING";
  }

  if (
    input.includes("می‌تونم") ||
    input.includes("میدم") ||
    input.includes("پرداخت می‌کنم") ||
    input.includes("تومان") ||
    input.includes("باشه") ||
    input.includes("قبول")
  ) {
    return "COMMITMENT";
  }

  const isRefusal = 
    input.includes("نمی‌تونم") ||
    input.includes("پول ندارم") ||
    input.includes("نمیدم") ||
    input.includes("نمی‌خوام") ||
    input.includes("نه") ||
    input.includes("امکانش نیست");

  if (isRefusal) {
    context.refusalCount = (context.refusalCount || 0) + 1;
    
    if (currentState === "EMPATHETIC_NEGOTIATION" || currentState === "DEBT_INFO") {
      return "PERSUASION";
    }
    if (currentState === "PERSUASION") {
      return "CONSEQUENCES";
    }
    if (currentState === "CONSEQUENCES") {
      return "MILD_THREAT";
    }
    if (currentState === "MILD_THREAT") {
      return "SERIOUS_THREAT";
    }
  }

  if (customerEmotion === "angry" || customerEmotion === "anxious") {
    if (currentState === "CONSEQUENCES" || currentState === "MILD_THREAT" || currentState === "SERIOUS_THREAT") {
      return "EMPATHETIC_NEGOTIATION";
    }
  }

  switch (currentState) {
    case "IDLE":
      return "GREETING";
    case "GREETING":
      return "INTRODUCTION";
    case "INTRODUCTION":
      return "DEBT_INFO";
    case "DEBT_INFO":
      return "EMPATHETIC_NEGOTIATION";
    case "EMPATHETIC_NEGOTIATION":
      return "PERSUASION";
    case "PERSUASION":
      return "CONSEQUENCES";
    case "CONSEQUENCES":
      return "MILD_THREAT";
    case "MILD_THREAT":
      return "SERIOUS_THREAT";
    case "SERIOUS_THREAT":
      return "CLOSING";
    case "COMMITMENT":
      return "CLOSING";
    default:
      return "CLOSING";
  }
}

export function getStateScript(
  context: DialogueContext,
  variables?: Record<string, string>
): string {
  const scripts = STATE_SCRIPTS[context.state];
  let script = context.direction === "OUTBOUND" ? scripts.outbound : scripts.inbound;

  if (variables) {
    for (const [key, value] of Object.entries(variables)) {
      script = script.replace(`{${key}}`, value);
    }
  }

  return script;
}

function persianToEnglishDigits(text: string): string {
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  
  let result = text;
  for (let i = 0; i < 10; i++) {
    result = result.replace(new RegExp(persianDigits[i], "g"), String(i));
    result = result.replace(new RegExp(arabicDigits[i], "g"), String(i));
  }
  return result;
}

const PERSIAN_TEXT_NUMBERS: Record<string, number> = {
  "یک": 1, "یه": 1, "دو": 2, "سه": 3, "چهار": 4, "پنج": 5,
  "شش": 6, "هفت": 7, "هشت": 8, "نه": 9, "ده": 10,
  "یازده": 11, "دوازده": 12, "سیزده": 13, "چهارده": 14, "پانزده": 15,
  "شانزده": 16, "هفده": 17, "هجده": 18, "نوزده": 19, "بیست": 20,
  "سی": 30, "چهل": 40, "پنجاه": 50, "شصت": 60, "هفتاد": 70,
  "هشتاد": 80, "نود": 90, "صد": 100,
};

export function extractAmount(text: string): number | undefined {
  const normalizedText = persianToEnglishDigits(text);
  
  const patterns = [
    /(\d+(?:,\d{3})*)\s*(?:تومان|تومن|ریال)/,
    /(\d+)\s*میلیون/,
    /(\d+)\s*هزار/,
    /(\d+)\s*(?:تومان|تومن)/,
  ];

  for (const pattern of patterns) {
    const match = normalizedText.match(pattern);
    if (match) {
      let amount = parseInt(match[1].replace(/,/g, ""), 10);
      if (normalizedText.includes("میلیون")) {
        amount *= 1000000;
      } else if (normalizedText.includes("هزار")) {
        amount *= 1000;
      }
      return amount;
    }
  }

  for (const [word, value] of Object.entries(PERSIAN_TEXT_NUMBERS)) {
    if (text.includes(word + " میلیون")) {
      return value * 1000000;
    }
    if (text.includes(word + " هزار")) {
      return value * 1000;
    }
  }

  return undefined;
}

export function extractDate(text: string): Date | undefined {
  const now = new Date();
  const normalizedText = persianToEnglishDigits(text);

  if (text.includes("فردا")) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }

  if (text.includes("پس‌فردا") || text.includes("پسفردا")) {
    const dayAfter = new Date(now);
    dayAfter.setDate(dayAfter.getDate() + 2);
    return dayAfter;
  }

  if (text.includes("هفته")) {
    const match = normalizedText.match(/(\d+)\s*هفته/);
    if (match) {
      const weeks = parseInt(match[1], 10);
      const future = new Date(now);
      future.setDate(future.getDate() + weeks * 7);
      return future;
    }
    if (text.includes("یه هفته") || text.includes("یک هفته")) {
      const nextWeek = new Date(now);
      nextWeek.setDate(nextWeek.getDate() + 7);
      return nextWeek;
    }
  }

  if (text.includes("روز")) {
    const match = normalizedText.match(/(\d+)\s*روز/);
    if (match) {
      const days = parseInt(match[1], 10);
      const future = new Date(now);
      future.setDate(future.getDate() + days);
      return future;
    }
    for (const [word, value] of Object.entries(PERSIAN_TEXT_NUMBERS)) {
      if (text.includes(word + " روز")) {
        const future = new Date(now);
        future.setDate(future.getDate() + value);
        return future;
      }
    }
  }

  if (text.includes("ماه")) {
    const match = normalizedText.match(/(\d+)\s*ماه/);
    if (match) {
      const months = parseInt(match[1], 10);
      const future = new Date(now);
      future.setMonth(future.getMonth() + months);
      return future;
    }
    if (text.includes("یه ماه") || text.includes("یک ماه")) {
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return nextMonth;
    }
  }

  if (text.includes("آخر ماه") || text.includes("آخرماه")) {
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return endOfMonth;
  }

  if (text.includes("اول ماه")) {
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return firstOfMonth;
  }

  return undefined;
}

export function updateCommitment(
  context: DialogueContext,
  customerInput: string
): DialogueContext {
  const amount = extractAmount(customerInput);
  const date = extractDate(customerInput);

  const updated = { ...context, lastCustomerInput: customerInput };

  if (amount) {
    updated.commitmentAmount = amount;
  }

  if (date) {
    updated.commitmentDate = date;
  }

  if (updated.commitmentAmount && updated.commitmentDate) {
    updated.commitmentStatus = "full";
  } else if (updated.commitmentAmount || updated.commitmentDate) {
    updated.commitmentStatus = "partial";
  }

  return updated;
}

export function shouldEndCall(context: DialogueContext, config?: DialogueConfig): boolean {
  if (context.killSwitchTriggered) {
    return true;
  }

  if (context.interruptCount > 3) {
    return true;
  }

  if (context.silenceCount > 3) {
    return true;
  }

  if (config?.maxDuration) {
    const elapsed = (new Date().getTime() - context.startTime.getTime()) / 1000;
    if (elapsed > config.maxDuration) {
      return true;
    }
  }

  return false;
}

export function generateCallReport(context: DialogueContext): {
  duration: number;
  statesVisited: DialogueState[];
  empathyShown: boolean;
  legalReminderGiven: boolean;
  commitmentStatus: CommitmentStatus;
  commitmentAmount?: number;
  commitmentDate?: Date;
  wasInterrupted: boolean;
  killSwitchUsed: boolean;
  escalationLevel: number;
  refusalCount: number;
} {
  const duration = (new Date().getTime() - context.startTime.getTime()) / 1000;

  return {
    duration,
    statesVisited: context.stateHistory.map((h) => h.state),
    empathyShown: context.hasShowedEmpathy,
    legalReminderGiven: context.hasGivenLegalReminder,
    commitmentStatus: context.commitmentStatus,
    commitmentAmount: context.commitmentAmount,
    commitmentDate: context.commitmentDate,
    wasInterrupted: context.state === "INTERRUPTED",
    killSwitchUsed: context.killSwitchTriggered,
    escalationLevel: context.escalationLevel,
    refusalCount: context.refusalCount,
  };
}
