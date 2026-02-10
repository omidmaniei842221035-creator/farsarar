/**
 * Understanding Engine - موتور درک پیشرفته مکالمه
 * 
 * تشخیص دقیق احساس، نیت، سطح همکاری و وضعیت مشتری
 * براساس الگوهای فارسی تهرانی
 */

import type { Customer } from "@shared/schema";

// ==================== EMOTION DETECTION ====================

export type EmotionState = "angry" | "anxious" | "neutral" | "cooperative" | "defensive" | "hopeful" | "resigned";

export interface EmotionAnalysis {
  primaryEmotion: EmotionState;
  emotionIntensity: number; // 0-100
  emotionConfidence: number; // 0-100
  secondaryEmotion?: EmotionState;
  emotionTriggers: string[];
  suggestedApproach: string;
}

const EMOTION_PATTERNS = {
  angry: {
    keywords: [
      "عصبانی", "داد", "فحش", "توهین", "ولم کن", "خسته شدم", "چرا زنگ می‌زنید",
      "بس کن", "ساکت باش", "حوصله ندارم", "اذیت می‌کنید", "ول کنید", "گمشو",
      "بی‌شعور", "احمق", "آشغال", "لعنتی", "مزاحم", "خفه شو", "برو بمیر",
      "زهر مار", "درد", "کوفت", "خیلی پررویی"
    ],
    weight: 1.5,
    approach: "اول آرام‌سازی، سپس همدلی. از منطق فاصله بگیر تا آروم بشه."
  },
  anxious: {
    keywords: [
      "نگران", "می‌ترسم", "چیکار کنم", "استرس", "وای", "نمی‌دونم",
      "چه بلایی", "سرم میاد", "می‌ترسم", "دادگاه", "زندان", "توقیف",
      "بدبخت شدم", "آخه چرا", "کمکم کنید", "راه‌حل چیه", "نابود می‌شم",
      "همه چیز خراب شد", "دیگه نمی‌تونم", "فشار زیاده"
    ],
    weight: 1.2,
    approach: "اطمینان‌بخشی و ارائه راه‌حل. استرس رو کم کن با گفتن 'نگران نباش، راه‌حل داریم'"
  },
  cooperative: {
    keywords: [
      "باشه", "قبول", "حتما", "چشم", "می‌دم", "پرداخت می‌کنم",
      "درسته", "موافقم", "می‌فهمم", "حق با شماست", "می‌تونم", "تلاش می‌کنم",
      "فردا", "هفته دیگه", "قول می‌دم", "اوکی", "بسیار خب", "می‌زنم",
      "واریز می‌کنم", "ممنون از صبرتون", "ببخشید تاخیر داشتم"
    ],
    weight: 1.3,
    approach: "تقویت تعهد و گرفتن جزئیات دقیق. مبلغ و تاریخ رو مشخص کن."
  },
  defensive: {
    keywords: [
      "مقصر نیستم", "تقصیر من نیست", "اشتباه گرفتی", "دروغ می‌گی",
      "بانک اشتباه کرده", "سیستم خراب", "من پرداخت کردم", "رسید دارم",
      "شما اشتباه می‌کنید", "چک کنید", "ثابت کن", "مدرک بیار",
      "این مال من نیست", "کارت رو دزدیدن", "هک شدم"
    ],
    weight: 1.1,
    approach: "گوش دادن فعال و بررسی ادعا. بدون قضاوت بپرس و اطلاعات بگیر."
  },
  hopeful: {
    keywords: [
      "امیدوارم", "ان‌شالله", "راه‌حل", "کمک", "تخفیف", "قسط",
      "می‌شه کمکم کنید", "راهی هست", "می‌تونید کاری کنید", "لطفا",
      "خواهش می‌کنم", "یه فرصت بدید", "یه بار دیگه", "این دفعه"
    ],
    weight: 1.0,
    approach: "ارائه راه‌حل‌های بانکی و ایجاد انگیزه. امهال و تقسیط رو مطرح کن."
  },
  resigned: {
    keywords: [
      "هر چی شما بگید", "فرقی نمی‌کنه", "بی‌خیال", "مهم نیست",
      "هر کاری می‌خوای بکن", "دیگه برام مهم نیست", "خسته شدم",
      "دیگه نمی‌تونم بجنگم", "تسلیمم", "بدید دادگاه"
    ],
    weight: 0.8,
    approach: "احیای انگیزه و نشان دادن عواقب. از تکنیک contrast استفاده کن."
  },
  neutral: {
    keywords: [],
    weight: 0.5,
    approach: "شروع با سؤال باز و سنجش وضعیت. 'شرایطت الان چطوره؟'"
  }
};

// ==================== INTENT DETECTION ====================

export type CustomerIntent = 
  | "promise_payment" 
  | "avoidance" 
  | "refusal" 
  | "question" 
  | "agreement" 
  | "greeting" 
  | "goodbye" 
  | "excuse" 
  | "negotiation"
  | "dispute"
  | "unknown";

export interface IntentAnalysis {
  primaryIntent: CustomerIntent;
  intentConfidence: number; // 0-100
  extractedDetails: {
    amount?: number;
    date?: string;
    condition?: string;
  };
  suggestedResponse: string;
}

const INTENT_PATTERNS = {
  promise_payment: {
    patterns: [
      /(?:فردا|پس‌?فردا|شنبه|یک‌?شنبه|دو‌?شنبه|سه‌?شنبه|چهار‌?شنبه|پنج‌?شنبه|جمعه)\s*(?:می‌?[زد]نم|واریز|پرداخت)/i,
      /(?:تا|قبل از)\s*(?:آخر هفته|آخر ماه|پایان وقت)/i,
      /قول\s*می‌?[دز]/i,
      /حتما\s*(?:می‌?[دز]نم|پرداخت)/i,
      /(?:می‌?ذارم|واریز می‌?کنم)/i,
      /(?:\d+|یک|دو|سه|پنج|ده)\s*(?:میلیون|تومن|تومان)/i
    ],
    response: "عالیه! بذار دقیق ثبت کنم: چه تاریخی و چقدر؟"
  },
  avoidance: {
    patterns: [
      /بعدا\s*(?:زنگ|تماس)/i,
      /الان\s*(?:نمی‌?تونم|وقت ندارم|سرم شلوغه)/i,
      /باشه\s*بعدا/i,
      /فعلا\s*(?:خداحافظ|می‌?رم)/i,
      /(?:زنگ بزن|تماس بگیر)\s*(?:هفته دیگه|ماه دیگه|بعدا)/i,
      /الان\s*(?:جلسه|مشغول|بیرون)/i
    ],
    response: "می‌فهمم سرت شلوغه، ولی این موضوع مهمه. فقط دو دقیقه وقتت رو می‌گیرم."
  },
  refusal: {
    patterns: [
      /(?:نمی‌?دم|پرداخت نمی‌?کنم)/i,
      /(?:پول ندارم|نیست که بدم)/i,
      /(?:نمی‌?تونم|امکانش نیست)/i,
      /اصلا\s*(?:ندارم|نمی‌?شه)/i,
      /(?:هیچ پولی|یه ریال هم)/i
    ],
    response: "می‌فهمم که شرایط سخته. بیا ببینیم چه راه‌حلی هست که فشار کمتری بهت وارد بشه."
  },
  excuse: {
    patterns: [
      /(?:کار از دستم|اخراج|بیکار)\s*(?:شدم|شده)/i,
      /(?:بیمار|مریض|بستری|عمل)/i,
      /(?:زن|شوهر|بچه|پدر|مادر)\s*(?:مریض|فوت)/i,
      /(?:پروژه|حقوق|چک)\s*(?:عقب افتاده|نرسیده)/i,
      /(?:ماشین|خونه|ملک)\s*(?:فروختم|می‌فروشم)/i,
      /(?:منتظر|وقتی که)\s*(?:پول بیاد|حقوق|چک)/i
    ],
    response: "درکت می‌کنم، شرایط سختی داری. ولی حتی یه مبلغ کوچیک هم کمک می‌کنه که وضعت بدتر نشه."
  },
  negotiation: {
    patterns: [
      /(?:تخفیف|کم کنید|بذارید کنار)/i,
      /(?:قسط|قسطی|تقسیط)/i,
      /(?:کمتر|نصف|یه قسمت)/i,
      /(?:می‌شه|امکانش هست)/i,
      /(?:اگه|اگر)\s*(?:بدم|پرداخت کنم)/i
    ],
    response: "بله، می‌تونیم راه‌حل پیدا کنیم. چقدر الان می‌تونی بذاری؟"
  },
  dispute: {
    patterns: [
      /(?:اشتباه|غلط|صحیح نیست)/i,
      /(?:پرداخت کردم|دادم که)/i,
      /(?:رسید دارم|فیش)/i,
      /(?:سیستم|بانک)\s*(?:اشتباه|خطا)/i,
      /(?:چک کنید|بررسی کنید)/i
    ],
    response: "باشه، بذار بررسی کنم. می‌تونی شماره پیگیری یا تاریخ پرداخت رو بگی؟"
  },
  question: {
    patterns: [
      /چرا|چطور|چقدر|کی|چه زمانی|چند/i,
      /یعنی چی|منظورت چیه/i,
      /می‌شه توضیح بدید/i
    ],
    response: "سؤال خوبیه، بذار توضیح بدم..."
  },
  greeting: {
    patterns: [
      /^سلام/i,
      /^علیک/i,
      /^صبح بخیر|عصر بخیر|شب بخیر/i
    ],
    response: "سلام، وقتتون بخیر."
  },
  goodbye: {
    patterns: [
      /خدا\s*(?:حافظ|نگهدار)/i,
      /خداحافظ/i,
      /فعلا|بای/i,
      /تماس تمام/i
    ],
    response: "مرسی، مراقب خودت باش. خداحافظ."
  }
};

// ==================== COOPERATION LEVEL ====================

export interface CooperationAnalysis {
  level: number; // 0-100
  trend: "improving" | "stable" | "declining";
  factors: {
    positiveSignals: string[];
    negativeSignals: string[];
  };
  prediction: string;
}

// ==================== MAIN ANALYSIS FUNCTIONS ====================

/**
 * تحلیل احساس از متن
 */
export function analyzeEmotion(text: string): EmotionAnalysis {
  const normalizedText = normalizeText(text);
  const scores: Record<EmotionState, number> = {
    angry: 0,
    anxious: 0,
    cooperative: 0,
    defensive: 0,
    hopeful: 0,
    resigned: 0,
    neutral: 10 // baseline score
  };

  const triggers: string[] = [];

  for (const [emotion, config] of Object.entries(EMOTION_PATTERNS)) {
    const emotionKey = emotion as EmotionState;
    for (const keyword of config.keywords) {
      if (normalizedText.includes(keyword)) {
        scores[emotionKey] += config.weight * 15;
        triggers.push(keyword);
      }
    }
  }

  // Find primary and secondary emotions
  const sortedEmotions = Object.entries(scores)
    .sort(([, a], [, b]) => b - a);

  const [primaryEmotion, primaryScore] = sortedEmotions[0] as [EmotionState, number];
  const [secondaryEmotion, secondaryScore] = sortedEmotions[1] as [EmotionState, number];

  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
  const intensity = Math.min(100, primaryScore);
  const confidence = totalScore > 10 ? Math.min(100, (primaryScore / totalScore) * 100) : 30;

  return {
    primaryEmotion,
    emotionIntensity: intensity,
    emotionConfidence: confidence,
    secondaryEmotion: secondaryScore > 15 ? secondaryEmotion : undefined,
    emotionTriggers: triggers.slice(0, 5),
    suggestedApproach: EMOTION_PATTERNS[primaryEmotion].approach
  };
}

/**
 * تحلیل نیت از متن
 */
export function analyzeIntent(text: string): IntentAnalysis {
  const normalizedText = normalizeText(text);
  let bestMatch: CustomerIntent = "unknown";
  let bestConfidence = 0;
  let suggestedResponse = "ممنون که گفتی. بیا با هم یه راه‌حل پیدا کنیم.";

  for (const [intent, config] of Object.entries(INTENT_PATTERNS)) {
    const intentKey = intent as CustomerIntent;
    let matchCount = 0;

    for (const pattern of config.patterns) {
      if (pattern.test(normalizedText)) {
        matchCount++;
      }
    }

    const confidence = (matchCount / config.patterns.length) * 100;
    if (confidence > bestConfidence) {
      bestConfidence = confidence;
      bestMatch = intentKey;
      suggestedResponse = config.response;
    }
  }

  // Extract details for promise_payment
  const extractedDetails: IntentAnalysis["extractedDetails"] = {};
  
  if (bestMatch === "promise_payment" || bestMatch === "negotiation") {
    // Extract amount
    const amountMatch = normalizedText.match(/(\d+)\s*(?:میلیون|تومن|تومان)/);
    if (amountMatch) {
      extractedDetails.amount = parseInt(amountMatch[1]) * 1000000;
    }

    // Extract date
    const dayMatch = normalizedText.match(/(فردا|پس‌?فردا|شنبه|یک‌?شنبه|دو‌?شنبه|سه‌?شنبه|چهار‌?شنبه|پنج‌?شنبه|جمعه|آخر هفته|آخر ماه)/);
    if (dayMatch) {
      extractedDetails.date = dayMatch[1];
    }
  }

  return {
    primaryIntent: bestMatch,
    intentConfidence: Math.min(100, bestConfidence * 2),
    extractedDetails,
    suggestedResponse
  };
}

/**
 * تحلیل سطح همکاری
 */
export function analyzeCooperation(
  currentText: string,
  previousTexts: string[] = []
): CooperationAnalysis {
  const normalizedText = normalizeText(currentText);
  
  const positiveSignals: string[] = [];
  const negativeSignals: string[] = [];

  // Positive signals
  const positiveKeywords = [
    "باشه", "قبول", "چشم", "حتما", "می‌دم", "پرداخت می‌کنم",
    "ممنون", "متشکر", "درسته", "فهمیدم", "اوکی"
  ];
  
  // Negative signals
  const negativeKeywords = [
    "نه", "نمی‌تونم", "نمی‌دم", "ولم کن", "خداحافظ",
    "بعدا", "نمی‌شه", "امکانش نیست"
  ];

  for (const keyword of positiveKeywords) {
    if (normalizedText.includes(keyword)) {
      positiveSignals.push(keyword);
    }
  }

  for (const keyword of negativeKeywords) {
    if (normalizedText.includes(keyword)) {
      negativeSignals.push(keyword);
    }
  }

  const positiveScore = positiveSignals.length * 15;
  const negativeScore = negativeSignals.length * 20;
  let level = 50 + positiveScore - negativeScore;
  level = Math.max(0, Math.min(100, level));

  // Calculate trend from previous texts
  let trend: "improving" | "stable" | "declining" = "stable";
  if (previousTexts.length >= 2) {
    const prevAnalysis = analyzeCooperation(previousTexts[previousTexts.length - 1]);
    if (level > prevAnalysis.level + 10) trend = "improving";
    else if (level < prevAnalysis.level - 10) trend = "declining";
  }

  // Prediction
  let prediction = "مشتری در وضعیت متوسط همکاری است.";
  if (level >= 70) prediction = "مشتری آماده پرداخت است. تعهد دقیق بگیر.";
  else if (level >= 50) prediction = "مشتری نیاز به متقاعد شدن دارد.";
  else if (level >= 30) prediction = "مشتری مقاومت می‌کند. همدلی بیشتر نیاز است.";
  else prediction = "مشتری بسیار مقاوم است. شاید نیاز به تماس مجدد باشد.";

  return {
    level,
    trend,
    factors: { positiveSignals, negativeSignals },
    prediction
  };
}

/**
 * تحلیل کامل یک پیام
 */
export function analyzeMessage(
  text: string,
  previousMessages: string[] = []
): {
  emotion: EmotionAnalysis;
  intent: IntentAnalysis;
  cooperation: CooperationAnalysis;
  overallRisk: number;
  recommendedAction: string;
  pauseRecommendation: number;
  backchannelSuggestion?: string;
} {
  const emotion = analyzeEmotion(text);
  const intent = analyzeIntent(text);
  const cooperation = analyzeCooperation(text, previousMessages);

  // Calculate overall risk
  let overallRisk = 50;
  if (emotion.primaryEmotion === "angry") overallRisk += 30;
  if (emotion.primaryEmotion === "defensive") overallRisk += 15;
  if (intent.primaryIntent === "refusal") overallRisk += 25;
  if (intent.primaryIntent === "avoidance") overallRisk += 20;
  if (cooperation.level < 30) overallRisk += 20;
  overallRisk = Math.min(100, overallRisk);

  // Recommended action based on state
  let recommendedAction = "ادامه مکالمه عادی";
  if (emotion.primaryEmotion === "angry") {
    recommendedAction = "آرام‌سازی فوری - از تکنیک tactical empathy استفاده کن";
  } else if (intent.primaryIntent === "promise_payment") {
    recommendedAction = "تأیید تعهد و گرفتن جزئیات دقیق (مبلغ + تاریخ + روش)";
  } else if (intent.primaryIntent === "excuse") {
    recommendedAction = "همدلی کوتاه + هدایت به راه‌حل";
  } else if (intent.primaryIntent === "negotiation") {
    recommendedAction = "ارائه گزینه‌های بانکی (امهال، قسطی، تخفیف)";
  } else if (cooperation.level < 30) {
    recommendedAction = "ایجاد رابطه - سؤال باز بپرس و گوش بده";
  }

  // Pause recommendation (ms)
  let pauseRecommendation = 500;
  if (emotion.primaryEmotion === "angry") pauseRecommendation = 900;
  else if (emotion.primaryEmotion === "anxious") pauseRecommendation = 700;
  else if (intent.primaryIntent === "question") pauseRecommendation = 400;

  // Backchannel suggestion (40% probability)
  let backchannelSuggestion: string | undefined;
  if (Math.random() < 0.4) {
    const backchannels = ["بله", "متوجه‌ام", "می‌فهمم", "آره", "درسته"];
    backchannelSuggestion = backchannels[Math.floor(Math.random() * backchannels.length)];
  }

  return {
    emotion,
    intent,
    cooperation,
    overallRisk,
    recommendedAction,
    pauseRecommendation,
    backchannelSuggestion
  };
}

/**
 * نرمال‌سازی متن فارسی
 */
function normalizeText(text: string): string {
  return text
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728 + 48))
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// ==================== KPI TRACKING ====================

export interface ConversationKPIs {
  commitmentRate: number; // درصد تماس‌هایی که منجر به تعهد شد
  fulfillmentRate: number; // درصد تعهدهایی که عملی شد
  repeatCallReduction: number; // درصد کاهش تماس‌های تکراری
  emotionImprovement: number; // میانگین بهبود احساس در طول تماس
  averageCallDuration: number; // میانگین طول تماس (ثانیه)
  firstCallResolution: number; // درصد حل مشکل در اولین تماس
}

/**
 * محاسبه KPIs از لاگ‌های تماس
 */
export function calculateKPIs(
  callLogs: Array<{
    outcome: string;
    promiseAmount?: number;
    actualPayment?: number;
    callDuration?: number;
    isRepeatCall?: boolean;
    emotionStart?: EmotionState;
    emotionEnd?: EmotionState;
  }>
): ConversationKPIs {
  if (callLogs.length === 0) {
    return {
      commitmentRate: 0,
      fulfillmentRate: 0,
      repeatCallReduction: 0,
      emotionImprovement: 0,
      averageCallDuration: 0,
      firstCallResolution: 0
    };
  }

  const totalCalls = callLogs.length;
  const callsWithCommitment = callLogs.filter(c => c.outcome === "commitment" || c.promiseAmount);
  const commitmentRate = (callsWithCommitment.length / totalCalls) * 100;

  const fulfilledCommitments = callLogs.filter(c => 
    c.promiseAmount && c.actualPayment && c.actualPayment >= c.promiseAmount * 0.8
  );
  const fulfillmentRate = callsWithCommitment.length > 0 
    ? (fulfilledCommitments.length / callsWithCommitment.length) * 100 
    : 0;

  const repeatCalls = callLogs.filter(c => c.isRepeatCall);
  const repeatCallReduction = 100 - ((repeatCalls.length / totalCalls) * 100);

  const emotionScores: Record<EmotionState, number> = {
    angry: 0, anxious: 20, defensive: 30, neutral: 50, resigned: 40, hopeful: 70, cooperative: 90
  };
  
  let emotionImprovementSum = 0;
  let emotionCount = 0;
  for (const call of callLogs) {
    if (call.emotionStart && call.emotionEnd) {
      const improvement = emotionScores[call.emotionEnd] - emotionScores[call.emotionStart];
      emotionImprovementSum += improvement;
      emotionCount++;
    }
  }
  const emotionImprovement = emotionCount > 0 ? emotionImprovementSum / emotionCount : 0;

  const totalDuration = callLogs.reduce((sum, c) => sum + (c.callDuration || 0), 0);
  const averageCallDuration = totalDuration / totalCalls;

  const firstCallResolutions = callLogs.filter(c => 
    !c.isRepeatCall && (c.outcome === "resolved" || c.outcome === "payment" || c.actualPayment)
  );
  const firstCallResolution = (firstCallResolutions.length / callLogs.filter(c => !c.isRepeatCall).length) * 100 || 0;

  return {
    commitmentRate,
    fulfillmentRate,
    repeatCallReduction,
    emotionImprovement,
    averageCallDuration,
    firstCallResolution
  };
}
