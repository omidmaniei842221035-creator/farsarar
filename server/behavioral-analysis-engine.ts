import { Customer, CallLog } from "@shared/schema";

// ==================== PERSIAN TEXT NORMALIZATION ====================

function normalizePersian(text: string): string {
  return text
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/\u200C/g, '') // Remove zero-width non-joiner
    .replace(/‌/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// ==================== DISC PERSONALITY FRAMEWORK ====================

export type DISCType = "D" | "I" | "S" | "C";

export interface DISCProfile {
  type: DISCType;
  persianName: string;
  traits: string[];
  description: string;
  negotiationApproach: string;
  persuasionTechnique: string;
  communicationTips: string[];
}

const DISC_PROFILES: Record<DISCType, DISCProfile> = {
  D: {
    type: "D",
    persianName: "سلطه‌گر (Dominance)",
    traits: ["مستقیم", "قاطع", "نتیجه‌گرا", "چالش‌پذیر", "رقابتی"],
    description: "فردی که به نتایج فوری علاقه‌مند است و صحبت مستقیم را ترجیح می‌دهد",
    negotiationApproach: "firm",
    persuasionTechnique: "authority",
    communicationTips: [
      "مستقیم و بدون حاشیه صحبت کن",
      "اعداد و ارقام دقیق بده",
      "وقت‌شون رو هدر نده",
      "گزینه‌های محدود ارائه بده"
    ]
  },
  I: {
    type: "I",
    persianName: "تأثیرگذار (Influence)",
    traits: ["اجتماعی", "خوش‌برخورد", "هیجانی", "متقاعدکننده", "خوش‌بین"],
    description: "فردی که رابطه‌محور است و با گرمی و صمیمیت بهتر ارتباط برقرار می‌کند",
    negotiationApproach: "soft",
    persuasionTechnique: "social_proof",
    communicationTips: [
      "صمیمی و گرم صحبت کن",
      "از تجربه دیگران بگو",
      "به احساساتشون توجه کن",
      "انعطاف نشون بده"
    ]
  },
  S: {
    type: "S",
    persianName: "ثابت‌قدم (Steadiness)",
    traits: ["صبور", "وفادار", "آرام", "محتاط", "قابل اعتماد"],
    description: "فردی که نیاز به امنیت و ثبات دارد و از تغییرات ناگهانی خوشش نمیاد",
    negotiationApproach: "balanced",
    persuasionTechnique: "empathy",
    communicationTips: [
      "آرام و بدون فشار صحبت کن",
      "اطمینان بده که کمکش می‌کنی",
      "زمان بده برای تصمیم‌گیری",
      "حمایت و همدردی نشون بده"
    ]
  },
  C: {
    type: "C",
    persianName: "وظیفه‌شناس (Conscientiousness)",
    traits: ["تحلیلی", "دقیق", "منطقی", "سازمان‌یافته", "کمال‌گرا"],
    description: "فردی که به جزئیات اهمیت می‌دهد و نیاز به داده و منطق دارد",
    negotiationApproach: "balanced",
    persuasionTechnique: "authority",
    communicationTips: [
      "اطلاعات دقیق و مستند بده",
      "جزئیات محاسبات رو توضیح بده",
      "صبور باش - سوالات زیاد می‌پرسه",
      "منطقی صحبت کن نه احساسی"
    ]
  }
};

// DISC Detection Keywords
const DISC_INDICATORS = {
  D: {
    keywords: ["سریع", "فوری", "چرا باید", "نتیجه", "مستقیم بگو", "وقت ندارم", "چکار کنم"],
    speechPatterns: ["جملات کوتاه و دستوری", "بی‌صبر", "قطع کردن صحبت"],
    responseStyle: "direct"
  },
  I: {
    keywords: ["خوبی", "چطوری", "راستش", "ببین", "میدونی", "یه جورایی", "اتفاقا"],
    speechPatterns: ["صمیمی", "داستان‌گویی", "شوخی"],
    responseStyle: "friendly"
  },
  S: {
    keywords: ["نگران", "نمیدونم", "باید فکر کنم", "با خانواده مشورت", "ممکنه", "شاید"],
    speechPatterns: ["تردید", "نیاز به اطمینان", "سوالات تأییدی"],
    responseStyle: "cautious"
  },
  C: {
    keywords: ["چقدر دقیقا", "محاسبه", "قانون", "مستند", "چرا", "توضیح بده", "دلیل"],
    speechPatterns: ["سوالات جزئی", "درخواست مستندات", "تحلیلی"],
    responseStyle: "analytical"
  }
};

// ==================== PAIN POINT DETECTION ====================

export interface PainPoint {
  category: string;
  keywords: string[];
  persianName: string;
  severity: number; // 1-10
  suggestedApproach: string;
}

const PAIN_POINTS: PainPoint[] = [
  {
    category: "financial_hardship",
    keywords: ["پول ندارم", "بیکار", "اخراج", "کم‌درآمد", "هزینه‌ها زیاد", "قسط", "وام دیگه", "مشکل مالی"],
    persianName: "مشکلات مالی",
    severity: 8,
    suggestedApproach: "همدردی + پیشنهاد قسط‌بندی مناسب"
  },
  {
    category: "health_issues",
    keywords: ["مریض", "بیمار", "عمل", "دکتر", "بیمارستان", "دارو", "سرطان", "تصادف"],
    persianName: "مشکلات سلامتی",
    severity: 9,
    suggestedApproach: "همدردی عمیق + صبر + پیشنهاد زمان بیشتر"
  },
  {
    category: "family_problems",
    keywords: ["طلاق", "فوت", "بچه‌ها", "همسرم", "خانواده", "مادرم", "پدرم", "تنها"],
    persianName: "مشکلات خانوادگی",
    severity: 7,
    suggestedApproach: "درک شرایط خانوادگی + انعطاف در شرایط"
  },
  {
    category: "job_insecurity",
    keywords: ["کار ندارم", "شغل", "حقوق نگرفتم", "تعدیل", "قرارداد تموم شد", "بازار خراب"],
    persianName: "بی‌ثباتی شغلی",
    severity: 7,
    suggestedApproach: "امید دادن + پیشنهاد پرداخت پس از اشتغال"
  },
  {
    category: "distrust_system",
    keywords: ["اعتماد ندارم", "کلاهبرداری", "دروغ", "فریب", "بانک", "سیستم", "ظلم"],
    persianName: "بی‌اعتمادی به سیستم",
    severity: 6,
    suggestedApproach: "شفافیت + ارائه مستندات + ایجاد اعتماد"
  },
  {
    category: "confusion",
    keywords: ["نمی‌فهمم", "گیج شدم", "چی میگی", "توضیح بده", "متوجه نمیشم", "پیچیده"],
    persianName: "سردرگمی و گیجی",
    severity: 4,
    suggestedApproach: "توضیح ساده‌تر + صبر + تکرار با زبان آسان"
  },
  {
    category: "time_pressure",
    keywords: ["وقت ندارم", "عجله دارم", "سرم شلوغ", "الان نمی‌تونم", "بعدا"],
    persianName: "فشار زمانی",
    severity: 3,
    suggestedApproach: "خلاصه‌گویی + تعیین زمان مناسب"
  },
  {
    category: "embarrassment",
    keywords: ["خجالت", "آبروم", "مردم چی میگن", "زشته", "حیثیتم"],
    persianName: "نگرانی آبرویی",
    severity: 5,
    suggestedApproach: "محرمانگی + اطمینان + احترام"
  }
];

// ==================== INTENT ANALYSIS ====================

export interface IntentSignal {
  signal: string;
  confidence: number;
  category: "genuine_intent" | "stalling" | "comparison" | "refusal" | "negotiating";
}

const INTENT_PATTERNS = {
  genuine_intent: {
    keywords: ["پرداخت می‌کنم", "میدم", "قبوله", "موافقم", "باشه", "چطوری بدم", "شماره حساب"],
    weight: 90
  },
  stalling: {
    keywords: ["بعدا", "فردا", "هفته دیگه", "ماه دیگه", "باید فکر کنم", "نمیدونم", "ببینم چی میشه"],
    weight: 40
  },
  comparison: {
    keywords: ["چرا اینقدر", "بانک دیگه", "جای دیگه", "گرونه", "زیاده", "کم کنید"],
    weight: 50
  },
  refusal: {
    keywords: ["نمیدم", "نمی‌خوام", "نه", "غیرممکن", "اصلا", "هرگز", "حرفشم نزن"],
    weight: 10
  },
  negotiating: {
    keywords: ["قسط", "تخفیف", "کمتر", "می‌تونید کمک کنید", "شرایط", "راه‌حل"],
    weight: 70
  }
};

// ==================== SENTIMENT TIMELINE ====================

export interface SentimentPoint {
  position: "start" | "middle" | "end";
  sentiment: "positive" | "neutral" | "negative" | "angry";
  indicators: string[];
}

const SENTIMENT_KEYWORDS = {
  positive: ["ممنون", "خوب", "باشه", "قبول", "عالی", "مرسی", "لطف کردی", "دستت درد نکنه"],
  neutral: ["بله", "اوهوم", "خب", "میفهمم", "متوجهم", "آها"],
  negative: ["نه", "نمیشه", "سخته", "مشکل", "نمی‌تونم", "نگرانم", "ناراحت"],
  angry: ["چرا", "زنگ نزن", "ولم کن", "مزاحم", "شکایت", "دادگاه", "وکیل", "پلیس"]
};

// ==================== AGENT EFFECTIVENESS ====================

export interface AgentAction {
  type: "positive" | "negative";
  action: string;
  impact: string;
}

const AGENT_POSITIVE_INDICATORS = [
  { pattern: /می‌فهمم|درک می‌کنم|متوجهم/, action: "ابراز همدردی", impact: "کاهش مقاومت مشتری" },
  { pattern: /راه‌حل|پیشنهاد|کمک/, action: "ارائه راه‌حل", impact: "افزایش همکاری" },
  { pattern: /وقت بدید|صبر|آرام/, action: "صبر و شکیبایی", impact: "ایجاد اعتماد" },
  { pattern: /ببخشید|متأسفم/, action: "عذرخواهی مناسب", impact: "کاهش تنش" }
];

const AGENT_NEGATIVE_INDICATORS = [
  { pattern: /باید|مجبورید|اجبار/, action: "لحن دستوری", impact: "افزایش مقاومت" },
  { pattern: /قطع می‌کنم|تهدید/, action: "تهدید نامناسب", impact: "از دست دادن اعتماد" },
  { pattern: /گوش نمی‌دید|توجه نمی‌کنید/, action: "سرزنش مشتری", impact: "افزایش دفاعی بودن" }
];

// ==================== ANALYSIS FUNCTIONS ====================

export function analyzeDISCPersonality(
  conversation: string[],
  customerResponses: string[]
): {
  type: DISCType;
  profile: DISCProfile;
  confidence: number;
  detectedTraits: string[];
} {
  const scores: Record<DISCType, number> = { D: 0, I: 0, S: 0, C: 0 };
  const detectedTraits: string[] = [];
  const allText = normalizePersian(customerResponses.join(" "));
  
  // Analyze keywords for each DISC type (normalize both text and keywords)
  for (const [type, indicators] of Object.entries(DISC_INDICATORS)) {
    for (const keyword of indicators.keywords) {
      const normalizedKeyword = normalizePersian(keyword);
      if (allText.includes(normalizedKeyword)) {
        scores[type as DISCType] += 10;
        if (!detectedTraits.includes(keyword)) {
          detectedTraits.push(keyword);
        }
      }
    }
  }
  
  // Find dominant type
  let maxScore = 0;
  let dominantType: DISCType = "S"; // Default to Steadiness
  for (const [type, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      dominantType = type as DISCType;
    }
  }
  
  // Calculate confidence based on score difference
  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
  const confidence = totalScore > 0 ? Math.min(100, Math.round((maxScore / totalScore) * 100 + 20)) : 30;
  
  return {
    type: dominantType,
    profile: DISC_PROFILES[dominantType],
    confidence,
    detectedTraits: detectedTraits.slice(0, 5)
  };
}

export function detectPainPoints(
  customerResponses: string[]
): {
  painPoints: string[];
  mainPainPoint: string | null;
  severity: number;
  suggestedApproach: string;
} {
  const allText = normalizePersian(customerResponses.join(" "));
  const detected: { point: PainPoint; count: number }[] = [];
  
  for (const painPoint of PAIN_POINTS) {
    let count = 0;
    for (const keyword of painPoint.keywords) {
      const normalizedKeyword = normalizePersian(keyword);
      if (allText.includes(normalizedKeyword)) {
        count++;
      }
    }
    if (count > 0) {
      detected.push({ point: painPoint, count });
    }
  }
  
  // Sort by count and severity
  detected.sort((a, b) => (b.count * b.point.severity) - (a.count * a.point.severity));
  
  const painPoints = detected.map(d => d.point.persianName);
  const mainPainPoint = detected[0]?.point || null;
  
  return {
    painPoints,
    mainPainPoint: mainPainPoint?.persianName || null,
    severity: mainPainPoint?.severity || 0,
    suggestedApproach: mainPainPoint?.suggestedApproach || "ادامه روند عادی"
  };
}

export function analyzeIntent(
  customerResponses: string[]
): {
  signals: IntentSignal[];
  paymentIntentScore: number;
  confidence: number;
  rationale: string;
} {
  const allText = normalizePersian(customerResponses.join(" "));
  const signals: IntentSignal[] = [];
  
  for (const [category, patterns] of Object.entries(INTENT_PATTERNS)) {
    let matchCount = 0;
    const matchedKeywords: string[] = [];
    
    for (const keyword of patterns.keywords) {
      const normalizedKeyword = normalizePersian(keyword);
      if (allText.includes(normalizedKeyword)) {
        matchCount++;
        matchedKeywords.push(keyword);
      }
    }
    
    if (matchCount > 0) {
      const confidence = Math.min(100, matchCount * 25);
      signals.push({
        signal: matchedKeywords.join("، "),
        confidence,
        category: category as IntentSignal["category"]
      });
    }
  }
  
  // Calculate overall payment intent score
  let intentScore = 50; // Neutral baseline
  for (const signal of signals) {
    if (signal.category === "genuine_intent") {
      intentScore += signal.confidence * 0.5;
    } else if (signal.category === "refusal") {
      intentScore -= signal.confidence * 0.5;
    } else if (signal.category === "stalling") {
      intentScore -= signal.confidence * 0.2;
    } else if (signal.category === "negotiating") {
      intentScore += signal.confidence * 0.3;
    }
  }
  
  intentScore = Math.max(0, Math.min(100, Math.round(intentScore)));
  
  // Generate rationale
  const dominantSignal = signals.sort((a, b) => b.confidence - a.confidence)[0];
  let rationale = "بدون سیگنال مشخص";
  if (dominantSignal) {
    switch (dominantSignal.category) {
      case "genuine_intent":
        rationale = "نشانه‌های قصد واقعی پرداخت: " + dominantSignal.signal;
        break;
      case "stalling":
        rationale = "به نظر میاد وقت‌کشی می‌کنه: " + dominantSignal.signal;
        break;
      case "refusal":
        rationale = "نشانه‌های امتناع از پرداخت: " + dominantSignal.signal;
        break;
      case "comparison":
        rationale = "در حال مقایسه یا چانه‌زنی: " + dominantSignal.signal;
        break;
      case "negotiating":
        rationale = "تمایل به مذاکره: " + dominantSignal.signal;
        break;
    }
  }
  
  return {
    signals,
    paymentIntentScore: intentScore,
    confidence: dominantSignal?.confidence || 30,
    rationale
  };
}

export function analyzeSentimentTimeline(
  conversation: { role: string; content: string }[]
): {
  start: SentimentPoint;
  middle: SentimentPoint;
  end: SentimentPoint;
  journey: "improved" | "worsened" | "stable";
  turningPoints: string[];
} {
  const customerMessages = conversation
    .filter(m => m.role === "user")
    .map(m => m.content.toLowerCase());
  
  const totalMessages = customerMessages.length;
  if (totalMessages === 0) {
    return {
      start: { position: "start", sentiment: "neutral", indicators: [] },
      middle: { position: "middle", sentiment: "neutral", indicators: [] },
      end: { position: "end", sentiment: "neutral", indicators: [] },
      journey: "stable",
      turningPoints: []
    };
  }
  
  const analyzeSegment = (messages: string[], position: SentimentPoint["position"]): SentimentPoint => {
    const text = messages.join(" ");
    const indicators: string[] = [];
    let sentiment: SentimentPoint["sentiment"] = "neutral";
    let maxScore = 0;
    
    for (const [sent, keywords] of Object.entries(SENTIMENT_KEYWORDS)) {
      let score = 0;
      for (const keyword of keywords) {
        if (text.includes(keyword)) {
          score++;
          indicators.push(keyword);
        }
      }
      if (score > maxScore) {
        maxScore = score;
        sentiment = sent as SentimentPoint["sentiment"];
      }
    }
    
    return { position, sentiment, indicators: indicators.slice(0, 3) };
  };
  
  const third = Math.ceil(totalMessages / 3);
  const startMessages = customerMessages.slice(0, third);
  const middleMessages = customerMessages.slice(third, third * 2);
  const endMessages = customerMessages.slice(third * 2);
  
  const start = analyzeSegment(startMessages, "start");
  const middle = analyzeSegment(middleMessages, "middle");
  const end = analyzeSegment(endMessages, "end");
  
  // Determine journey
  const sentimentValue = (s: string): number => {
    switch (s) {
      case "positive": return 3;
      case "neutral": return 2;
      case "negative": return 1;
      case "angry": return 0;
      default: return 2;
    }
  };
  
  const startVal = sentimentValue(start.sentiment);
  const endVal = sentimentValue(end.sentiment);
  
  let journey: "improved" | "worsened" | "stable" = "stable";
  if (endVal > startVal) journey = "improved";
  else if (endVal < startVal) journey = "worsened";
  
  // Find turning points
  const turningPoints: string[] = [];
  if (start.sentiment !== middle.sentiment) {
    turningPoints.push(`تغییر از ${start.sentiment} به ${middle.sentiment} در میانه تماس`);
  }
  if (middle.sentiment !== end.sentiment) {
    turningPoints.push(`تغییر از ${middle.sentiment} به ${end.sentiment} در پایان تماس`);
  }
  
  return { start, middle, end, journey, turningPoints };
}

export function evaluateAgentEffectiveness(
  agentResponses: string[]
): {
  positiveActions: string[];
  mistakes: string[];
  effectivenessScore: number;
  improvementTips: string[];
} {
  const allText = agentResponses.join(" ");
  const positiveActions: string[] = [];
  const mistakes: string[] = [];
  
  // Check positive indicators
  for (const indicator of AGENT_POSITIVE_INDICATORS) {
    if (indicator.pattern.test(allText)) {
      positiveActions.push(`${indicator.action}: ${indicator.impact}`);
    }
  }
  
  // Check negative indicators
  for (const indicator of AGENT_NEGATIVE_INDICATORS) {
    if (indicator.pattern.test(allText)) {
      mistakes.push(`${indicator.action}: ${indicator.impact}`);
    }
  }
  
  // Calculate effectiveness score
  const positiveScore = positiveActions.length * 15;
  const negativeScore = mistakes.length * 20;
  const effectivenessScore = Math.max(0, Math.min(100, 50 + positiveScore - negativeScore));
  
  // Generate improvement tips
  const improvementTips: string[] = [];
  if (mistakes.length > 0) {
    improvementTips.push("از لحن دستوری و تهدیدآمیز اجتناب کن");
  }
  if (positiveActions.length < 2) {
    improvementTips.push("همدردی بیشتری با مشتری نشان بده");
    improvementTips.push("پیشنهادات عملی و راه‌حل‌محور ارائه کن");
  }
  if (effectivenessScore < 60) {
    improvementTips.push("صبر و شکیبایی بیشتری داشته باش");
  }
  
  return {
    positiveActions,
    mistakes,
    effectivenessScore,
    improvementTips: improvementTips.slice(0, 3)
  };
}

// ==================== COMPREHENSIVE ANALYSIS ====================

export interface BehavioralAnalysisResult {
  disc: {
    type: DISCType;
    profile: DISCProfile;
    confidence: number;
    detectedTraits: string[];
  };
  painPoints: {
    points: string[];
    mainPoint: string | null;
    severity: number;
    approach: string;
  };
  intent: {
    signals: IntentSignal[];
    score: number;
    confidence: number;
    rationale: string;
  };
  sentiment: {
    start: SentimentPoint;
    middle: SentimentPoint;
    end: SentimentPoint;
    journey: string;
    turningPoints: string[];
  };
  agentEval: {
    positiveActions: string[];
    mistakes: string[];
    score: number;
    tips: string[];
  };
  psychNextAction: string;
}

export function performFullBehavioralAnalysis(
  conversation: { role: string; content: string }[]
): BehavioralAnalysisResult {
  const customerResponses = conversation
    .filter(m => m.role === "user")
    .map(m => m.content);
  const agentResponses = conversation
    .filter(m => m.role === "assistant")
    .map(m => m.content);
  
  const disc = analyzeDISCPersonality(conversation.map(c => c.content), customerResponses);
  const painPoints = detectPainPoints(customerResponses);
  const intent = analyzeIntent(customerResponses);
  const sentiment = analyzeSentimentTimeline(conversation);
  const agentEval = evaluateAgentEffectiveness(agentResponses);
  
  // Generate psychological next action
  let psychNextAction = "";
  if (disc.type === "D") {
    psychNextAction = "مستقیم و نتیجه‌محور صحبت کن. گزینه‌های محدود و واضح ارائه بده.";
  } else if (disc.type === "I") {
    psychNextAction = "صمیمی شروع کن و از تجربه دیگران بگو. رابطه‌سازی اول.";
  } else if (disc.type === "S") {
    psychNextAction = "با آرامش و اطمینان صحبت کن. زمان بده و فشار نیار.";
  } else {
    psychNextAction = "جزئیات کامل بده. اعداد و محاسبات دقیق ارائه کن.";
  }
  
  if (painPoints.mainPainPoint) {
    psychNextAction += ` توجه ویژه به ${painPoints.mainPainPoint}: ${painPoints.suggestedApproach}`;
  }
  
  if (sentiment.journey === "worsened") {
    psychNextAction += " احساسات منفی شده - با همدردی بیشتر شروع کن.";
  }
  
  return {
    disc,
    painPoints: {
      points: painPoints.painPoints,
      mainPoint: painPoints.mainPainPoint,
      severity: painPoints.severity,
      approach: painPoints.suggestedApproach
    },
    intent: {
      signals: intent.signals,
      score: intent.paymentIntentScore,
      confidence: intent.confidence,
      rationale: intent.rationale
    },
    sentiment: {
      start: sentiment.start,
      middle: sentiment.middle,
      end: sentiment.end,
      journey: sentiment.journey,
      turningPoints: sentiment.turningPoints
    },
    agentEval: {
      positiveActions: agentEval.positiveActions,
      mistakes: agentEval.mistakes,
      score: agentEval.effectivenessScore,
      tips: agentEval.improvementTips
    },
    psychNextAction
  };
}

export function generateBehavioralPromptEnhancement(analysis: BehavioralAnalysisResult): string {
  const lines: string[] = [];
  
  lines.push("━━━━━━━━━━━━━━━━━━━━");
  lines.push("تحلیل رفتاری مشتری (DISC)");
  lines.push("━━━━━━━━━━━━━━━━━━━━");
  lines.push(`تیپ شخصیتی: ${analysis.disc.profile.persianName}`);
  lines.push(`اطمینان: ${analysis.disc.confidence}%`);
  lines.push(`ویژگی‌ها: ${analysis.disc.profile.traits.slice(0, 3).join("، ")}`);
  lines.push("");
  lines.push("[نحوه برخورد:]");
  analysis.disc.profile.communicationTips.slice(0, 2).forEach(tip => {
    lines.push(`- ${tip}`);
  });
  
  if (analysis.painPoints.mainPoint) {
    lines.push("");
    lines.push(`نقطه درد اصلی: ${analysis.painPoints.mainPoint} (شدت: ${analysis.painPoints.severity}/10)`);
    lines.push(`رویکرد پیشنهادی: ${analysis.painPoints.approach}`);
  }
  
  lines.push("");
  lines.push(`نیت پرداخت: ${analysis.intent.score}% | ${analysis.intent.rationale}`);
  
  lines.push("");
  lines.push(`استراتژی روانی: ${analysis.psychNextAction}`);
  
  return lines.join("\n");
}
