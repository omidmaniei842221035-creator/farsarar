/**
 * Emotion & Memory Engine for Persian AI
 * موتور احساسات و حافظه برای هوش مصنوعی فارسی
 * 
 * این ماژول شامل:
 * 1. Emotion Engine - تشخیص و القای احساسات
 * 2. Memory System - حافظه کوتاه‌مدت و بلندمدت مشتری
 * 3. Adaptive Response - پاسخ احساسی تطبیقی
 * 4. Podcast Tone Integration - یادگیری لحن از پادکست
 */

import { EMOTION_PROSODY } from "./ssml-generator";
import { styleTone, generateDebtFocusedResponse, getLearningCache, type DebtResponseContext } from "./tone-styler";

// ==================== TYPES ====================

export type EmotionType = 
  | "neutral" 
  | "anxious" 
  | "angry" 
  | "cooperative" 
  | "hesitant" 
  | "sad" 
  | "empathetic"
  | "reassuring"
  | "assertive"
  | "supportive";

export interface EmotionDetectionResult {
  emotion: EmotionType;
  intensity: number; // 0.0 - 1.0
  confidence: number;
  triggers: string[];
}

export interface SessionMemory {
  sessionId: string;
  customerId: string;
  lastUserText: string;
  lastEmotion: EmotionType;
  lastIntent: string;
  dialogueState: string;
  responseStyle: string;
  conversationHistory: Array<{
    role: "user" | "assistant";
    content: string;
    emotion?: EmotionType;
    timestamp: number;
  }>;
  timestamps: {
    started: number;
    lastActivity: number;
  };
}

export interface SuccessPattern {
  trigger: string;
  effectiveness: number;
  emotion: EmotionType;
  response: string;
}

export interface LongTermMemory {
  customerId: string;
  tonePreference: EmotionType;
  successfulPatterns: SuccessPattern[];
  failedPatterns: SuccessPattern[];
  behaviorProfile: {
    resistant: boolean;
    hesitant: boolean;
    cooperative: boolean;
    aggressive: boolean;
  };
  paymentHistory: Array<{
    date: string;
    status: "paid" | "late" | "partial" | "refused";
    amount?: number;
  }>;
  emotionHistory: EmotionType[];
  lastContactDate?: string;
  preferredApproach?: string;
  effectiveResponses: string[];
  ineffectiveResponses: string[];
}

export interface EmotionProsodyParams {
  rate: string;
  pitch: string;
  volume: string;
}

// ==================== PERSIAN TEXT NORMALIZATION ====================

function normalizePersian(text: string): string {
  return text
    .replace(/[\u200c\u200b\u200d\u00a0]/g, '') // Remove zero-width joiners/spaces
    .replace(/\s+/g, ' ') // Normalize spaces
    .replace(/ي/g, 'ی') // Arabic yeh -> Persian
    .replace(/ك/g, 'ک') // Arabic kaf -> Persian
    .replace(/ة/g, 'ه') // Arabic teh marbuta
    .replace(/ؤ/g, 'و')
    .replace(/إ|أ/g, 'ا')
    .trim()
    .toLowerCase();
}

// ==================== EMOTION DETECTION ====================

// Keywords with priority weights - higher priority emotions are checked first
// No overlapping keywords between emotion categories
const EMOTION_KEYWORDS: Record<EmotionType, { keywords: string[]; priority: number }> = {
  angry: { 
    keywords: ["عصبانی", "بدحاله", "چرا زنگ میزنید", "ولم کنید", "بس کنید", "خسته شدم", "دیگه نمیخوام", "ولم کن", "گمشو", "برو پی کارت", "دست از سرم بردار"],
    priority: 10 
  },
  anxious: { 
    keywords: ["نگرانم", "استرس", "میترسم", "نگران", "ترس", "وحشت", "دلشوره"],
    priority: 8 
  },
  hesitant: { 
    keywords: ["شاید", "فکر میکنم", "باید ببینم", "مطمئن نیستم", "احتمالا", "نمیدونم", "گیجم", "سردرگم"],
    priority: 7 
  },
  sad: { 
    keywords: ["ناراحتم", "غمگین", "سخته", "درکم کنید", "شرایط بد", "مشکل دارم", "بدبختم", "توان ندارم"],
    priority: 6 
  },
  cooperative: { 
    keywords: ["متشکرم", "خیلی خوب", "قبول", "همکاری میکنم", "مرسی", "ممنون", "قبوله", "موافقم", "حتما", "چشم"],
    priority: 5 
  },
  neutral: { 
    keywords: ["بله", "باشه", "خب", "اوهوم", "متوجهم", "اها", "درسته"],
    priority: 1 
  },
  empathetic: { keywords: [], priority: 0 },
  reassuring: { keywords: [], priority: 0 },
  assertive: { keywords: [], priority: 0 },
  supportive: { keywords: [], priority: 0 }
};

const EMOTION_INTENSITY_WEIGHTS: Record<string, number> = {
  "خیلی": 0.2,
  "واقعا": 0.15,
  "اصلا": 0.15,
  "کاملا": 0.2,
  "!": 0.1,
  "؟؟": 0.1,
  "خیلی خیلی": 0.3,
  "اه": 0.1
};

export function detectEmotion(text: string): EmotionDetectionResult {
  const normalizedText = normalizePersian(text);
  const triggers: string[] = [];
  let detectedEmotion: EmotionType = "neutral";
  let maxScore = 0;
  let maxPriority = 0;
  let baseIntensity = 0.3;

  // Sort emotions by priority (highest first)
  const sortedEmotions = Object.entries(EMOTION_KEYWORDS)
    .sort((a, b) => b[1].priority - a[1].priority);

  for (const [emotion, config] of sortedEmotions) {
    let score = 0;
    const matchedKeywords: string[] = [];
    
    for (const keyword of config.keywords) {
      const normalizedKeyword = normalizePersian(keyword);
      if (normalizedText.includes(normalizedKeyword)) {
        score++;
        matchedKeywords.push(keyword);
      }
    }
    
    // Use both score and priority for tie-breaking
    const effectiveScore = score * config.priority;
    
    if (score > 0 && effectiveScore > maxScore * maxPriority) {
      maxScore = score;
      maxPriority = config.priority;
      detectedEmotion = emotion as EmotionType;
      triggers.length = 0;
      triggers.push(...matchedKeywords);
      baseIntensity = Math.min(0.9, 0.3 + (score * 0.15));
    }
  }

  // Apply intensity modifiers
  for (const [intensifier, weight] of Object.entries(EMOTION_INTENSITY_WEIGHTS)) {
    const normalizedIntensifier = normalizePersian(intensifier);
    if (normalizedText.includes(normalizedIntensifier)) {
      baseIntensity = Math.min(1.0, baseIntensity + weight);
    }
  }

  const confidence = maxScore > 0 ? Math.min(100, 50 + (maxScore * 20)) : 30;

  return {
    emotion: detectedEmotion,
    intensity: Math.round(baseIntensity * 100) / 100,
    confidence,
    triggers
  };
}

// ==================== EMOTION → PROSODY MAPPING ====================

const EMOTION_PROSODY_MAP: Record<EmotionType, EmotionProsodyParams> = {
  neutral: { rate: "-8%", pitch: "+0Hz", volume: "100%" },
  anxious: { rate: "-10%", pitch: "-10Hz", volume: "95%" },
  angry: { rate: "-12%", pitch: "-20Hz", volume: "98%" },
  cooperative: { rate: "-5%", pitch: "+5Hz", volume: "100%" },
  hesitant: { rate: "-10%", pitch: "-5Hz", volume: "95%" },
  sad: { rate: "-15%", pitch: "-15Hz", volume: "90%" },
  empathetic: { rate: "-12%", pitch: "-5Hz", volume: "92%" },
  reassuring: { rate: "-10%", pitch: "+0Hz", volume: "95%" },
  assertive: { rate: "-2%", pitch: "+10Hz", volume: "105%" },
  supportive: { rate: "-8%", pitch: "+5Hz", volume: "98%" }
};

export function getEmotionProsody(emotion: EmotionType): EmotionProsodyParams {
  return EMOTION_PROSODY_MAP[emotion] || EMOTION_PROSODY_MAP.neutral;
}

// ==================== RESPONSE STYLE SELECTION ====================

export function selectResponseStyle(
  customerEmotion: EmotionType,
  longTermMemory?: LongTermMemory
): EmotionType {
  if (longTermMemory?.behaviorProfile.resistant) {
    return "empathetic";
  }

  if (longTermMemory?.behaviorProfile.aggressive) {
    return "reassuring";
  }

  const preferredTone = longTermMemory?.tonePreference;
  if (preferredTone && longTermMemory?.successfulPatterns.some(p => p.emotion === preferredTone)) {
    return preferredTone;
  }

  switch (customerEmotion) {
    case "angry":
      return "empathetic";
    case "anxious":
      return "reassuring";
    case "sad":
      return "supportive";
    case "cooperative":
      return "supportive";
    case "hesitant":
      return "reassuring";
    default:
      return "neutral";
  }
}

// ==================== EMOTIONAL RESPONSE TEMPLATES ====================

// Main responses with varied styles and subtle humor where appropriate
const EMOTIONAL_RESPONSES: Record<EmotionType, string[]> = {
  neutral: [
    "خب، پس بیاید ببینیم چطور می‌تونیم این پرونده رو جمع و جور کنیم.",
    "بله متوجهم. راستش یه راهی هست که هر دو طرف راضی باشیم، نظرتون چیه؟",
    "آها، پس وضعیت اینطوریه. خب، بذارید یه پیشنهاد خوب بدم.",
    "ممنون که وقت گذاشتید. بیاید یه نگاهی به گزینه‌ها بندازیم.",
    "بله، گوش می‌کنم. البته من هم یه چیزایی دارم که فکر کنم به دردتون بخوره!"
  ],
  anxious: [
    "می‌فهمم که نگرانید... ولی خبر خوب اینه که راه‌حل داریم! بذارید بگم.",
    "نگران نباشید، من خودم هم یه زمانی همین حسو داشتم. بیاید آروم پیش بریم.",
    "استرس نداشته باشید، قول می‌دم ساده‌تر از اونیه که فکر می‌کنید.",
    "کاملاً حق دارید نگران باشید، ولی من اینجام که بار رو از دوشتون کم کنم.",
    "آروم باشید، این مسائل یه راه‌حلی داره. با هم پیداش می‌کنیم."
  ],
  angry: [
    "کاملاً حق دارید ناراحت باشید... بذارید یه لحظه نفس عمیق بکشیم و ببینیم چه کار می‌شه کرد.",
    "می‌فهمم عصبانی هستید، ولی اجازه بدید بگم که من طرف شمام نه علیه‌تون!",
    "درک می‌کنم که این وضع خوب نیست. ولی خب، ما که دشمن همدیگه نیستیم، هستیم؟",
    "حق دارید، این وضعیت واقعاً اذیت‌کننده‌ست. بیاید ببینیم چطور می‌تونیم درستش کنیم.",
    "متوجهم که عصبانی هستید. اگه جای شما بودم منم همین‌طور بودم. بذارید کمک کنم."
  ],
  cooperative: [
    "عالی! خوشحالم که همراهید. با این همکاری، کارمون خیلی راحت‌تر می‌شه.",
    "ممنون که همکاری می‌کنید! این خیلی به کار سرعت می‌ده.",
    "چه خوب! با این رویکرد، مطمئنم زود به نتیجه می‌رسیم.",
    "دمتون گرم! این همکاری واقعاً کار رو راحت می‌کنه.",
    "خیلی ممنون! با همین روحیه، این کار رو تموم می‌کنیم."
  ],
  hesitant: [
    "متوجهم که می‌خواید فکر کنید. اصلاً عجله نیست! ولی بذارید چند تا نکته بگم.",
    "حق دارید که مطمئن نیستید. ولی خب، یه ضرب‌المثل هست می‌گه: 'کار امروز رو به فردا نذار'!",
    "می‌فهمم. اما راستش اگه الان تصمیم بگیریم، یه فشار از روی دوشتون برداشته می‌شه.",
    "طبیعیه که می‌خواید فکر کنید. بذارید من اطلاعات بیشتری بدم تا تصمیم‌گیری راحت‌تر بشه.",
    "بله درسته، تصمیم‌گیری سخته. ولی نگران نباشید، من کمکتون می‌کنم گزینه‌ها رو بسنجید."
  ],
  sad: [
    "می‌دونم شرایط سخته... ولی قول می‌دم با هم یه راهی پیدا کنیم.",
    "متاسفم که این اتفاق افتاده. ولی خب، هر مشکلی راه‌حلی داره، نه؟",
    "درک می‌کنم که سخته. من اینجام که کمک کنم، نه اینکه فشار بیارم.",
    "می‌فهمم... شرایط واقعاً آسون نیست. ولی بیاید با هم ببینیم چه کار می‌شه کرد.",
    "غصه نخورید! هر چی هست یه راهی داره. بذارید باهم فکر کنیم."
  ],
  empathetic: [
    "کاملاً درکتون می‌کنم... خودم هم تو شرایط مشابه بودم. بیاید یه راهی پیدا کنیم.",
    "می‌فهمم چی می‌گید. این وضع واقعاً سخته ولی شما تنها نیستید.",
    "حق دارید. این شرایط هر کسی رو کلافه می‌کنه. بذارید کمکتون کنم.",
    "متوجهم... بیاید با هم فکر کنیم ببینیم چطور می‌شه این بار رو سبک‌تر کرد.",
    "درک می‌کنم فشار زیادی روتونه. من اینجام که کارها رو راحت‌تر کنم."
  ],
  reassuring: [
    "نگران نباشید، این مسائل حل‌شدنیه! با هم پیداش می‌کنیم.",
    "اطمینان داشته باشید، راه‌حل‌هایی هست که شاید هنوز بهشون فکر نکردید.",
    "همه چیز درست می‌شه. فقط یه قدم قدم پیش بریم.",
    "خیالتون راحت باشه! من اینجام که کمک کنم این موضوع حل بشه.",
    "نترسید! این مشکل از اون‌هایی نیست که حل نمی‌شه."
  ],
  assertive: [
    "بله، این خیلی مهمه و واقعاً باید بهش رسیدگی کنیم.",
    "راستش رو بخواید، باید یه تصمیم مشخص بگیریم. نظرتون چیه؟",
    "وقت محدوده و بهتره به نتیجه برسیم. بیاید مستقیم بریم سر اصل مطلب.",
    "خب، بیاید رک و راست صحبت کنیم. چه راه‌حلی می‌تونه جفتمون رو راضی کنه؟",
    "درسته که وقت تنگه، ولی من مطمئنم می‌تونیم به توافق برسیم."
  ],
  supportive: [
    "من کنارتون هستم. با هم حلش می‌کنیم، نگران نباشید!",
    "تنها نیستید تو این راه. من اینجام که کمکتون کنم.",
    "بیاید با هم این مسیر رو طی کنیم. قدم به قدم جلو می‌ریم.",
    "نگران نباشید، من از اول تا آخر همراهتونم.",
    "هر سوالی دارید بپرسید. من اینجام که کارها رو راحت‌تر کنم."
  ]
};

// Follow-up questions to keep conversation flowing
const FOLLOW_UP_QUESTIONS: Record<EmotionType, string[]> = {
  neutral: [
    "می‌تونی ۳ قسط بدی - هر قسط ماهی یه سومش. چطوره؟",
    "مثلاً نصفش رو الان بده، بقیه رو ماه دیگه. موافقی؟",
    "قسط‌بندی ۶ ماهه می‌تونم بذارم. کی شروع کنی؟"
  ],
  anxious: [
    "نگران نباش - حتی ماهی ۵۰۰ هزار تومن هم قبوله. شروع کن.",
    "می‌تونیم اقساط رو سبک‌تر کنیم. مثلاً ماهی ۳۰۰ هزار تومن.",
    "یه قسط کوچیک بده که پرونده‌ات فعال بمونه. چه مبلغی الان داری؟"
  ],
  angry: [
    "قسط‌بندی می‌ذارم - مثلاً ۳ قسط. اینجوری فشار نمیاد.",
    "می‌تونی فقط معوقات رو بدی، بقیه سر موعد خودشون باقیه.",
    "درخواست امهال بده، اقساطت سبک‌تر می‌شه. فقط باید بری شعبه."
  ],
  cooperative: [
    "عالیه! پس کی واریز می‌کنی؟ تاریخ دقیق بده ثبت کنم.",
    "چه مبلغی ماهانه می‌تونی بدی؟ بذار برنامه بچینم.",
    "نصفش رو الان بده، بقیه رو ماه دیگه. باشه؟"
  ],
  hesitant: [
    "ببین دو راه داری: قسط‌بندی ۳ ماهه یا درخواست امهال. کدوم بهتره؟",
    "حتی یه میلیون هم شروع خوبیه. همین هفته می‌تونی بدی؟",
    "اگه کل مبلغ سخته، ماهی ۵۰۰ هزار تومن بده. ۶ ماهه تسویه می‌شه."
  ],
  sad: [
    "می‌تونم درخواست امهال بذارم - اقساطت سبک‌تر می‌شه. بری شعبه کافیه.",
    "حتی یه مبلغ کوچیک هم کمک می‌کنه. این هفته چقدر می‌تونی بدی؟",
    "بانک برنامه قسط‌بندی بلندمدت داره. مثلاً ماهی ۳۰۰ هزار تومن."
  ],
  empathetic: [
    "چی می‌تونه کمک کنه؟",
    "از نظرتون چه راهی بهتره؟",
    "اگه پیشنهادی دارید، خوشحال می‌شم بشنوم."
  ],
  reassuring: [
    "پس با هم شروع کنیم؟",
    "نظرتون چیه اول از کجا شروع کنیم؟",
    "آماده‌اید که برنامه‌ریزی کنیم؟"
  ],
  assertive: [
    "پس نظرتون چیه؟",
    "چه تصمیمی می‌گیرید؟",
    "آماده‌اید که توافق کنیم؟"
  ],
  supportive: [
    "چه کار دیگه‌ای می‌تونم براتون انجام بدم؟",
    "سوالی هست که بتونم جواب بدم؟",
    "چیز دیگه‌ای هست که بخواید بدونید؟"
  ]
};

// Subtle humor fillers (to be used occasionally)
const HUMOR_FILLERS = [
  "البته من که جای شما نیستم، ولی...",
  "راستش اگه بخوام صادق باشم...",
  "خب، حالا که داریم رک صحبت می‌کنیم...",
  "می‌دونید، یه ضرب‌المثل هست که می‌گه...",
  "بین خودمون بمونه ها..."
];

export interface ResponseGeneratorOptions {
  includeFollowUp?: boolean;
  includeHumor?: boolean;
  dialogueState?: string;
}

export function generateEmotionalResponse(
  emotion: EmotionType, 
  options: ResponseGeneratorOptions = {}
): string {
  const { includeFollowUp = true, includeHumor = false, dialogueState } = options;
  
  const responses = EMOTIONAL_RESPONSES[emotion] || EMOTIONAL_RESPONSES.neutral;
  const randomIndex = Math.floor(Math.random() * responses.length);
  let response = responses[randomIndex];
  
  // Add humor occasionally (20% chance when enabled and not in serious states)
  if (includeHumor && emotion !== "angry" && emotion !== "sad" && Math.random() < 0.2) {
    const humorIndex = Math.floor(Math.random() * HUMOR_FILLERS.length);
    response = HUMOR_FILLERS[humorIndex] + " " + response;
  }
  
  // Add follow-up question based on dialogue state
  if (includeFollowUp && dialogueState !== "closing") {
    const followUps = FOLLOW_UP_QUESTIONS[emotion] || FOLLOW_UP_QUESTIONS.neutral;
    const followUpIndex = Math.floor(Math.random() * followUps.length);
    response += " " + followUps[followUpIndex];
  }
  
  return response;
}

// Map dialogue state to debt response context
function mapDialogueToDebtContext(dialogueState: string): DebtResponseContext {
  const stateMap: Record<string, DebtResponseContext> = {
    "opening": "greeting",
    "OPENING": "greeting",
    "greeting": "greeting",
    "empathy": "objection_handling",
    "EMPATHY": "objection_handling",
    "legal_reminder": "payment_inquiry",
    "LEGAL_REMINDER": "payment_inquiry",
    "negotiation": "negotiation",
    "NEGOTIATION": "negotiation",
    "commitment": "commitment_request",
    "COMMITMENT": "commitment_request",
    "closing": "closing",
    "CLOSING": "closing",
    "follow_up": "follow_up",
    "FOLLOW_UP": "follow_up"
  };
  return stateMap[dialogueState] || "negotiation";
}

// Generate contextual response based on conversation context
// Priority: Debt collection framework + Podcast learned tone
export function generateContextualResponse(
  customerEmotion: EmotionType,
  session?: SessionMemory,
  memory?: LongTermMemory,
  isFirstMessage: boolean = true  // سلام فقط در اولین پیام
): { response: string; responseStyle: EmotionType; followUp: string } {
  // Determine response style based on customer emotion and history
  const responseStyle = selectResponseStyle(customerEmotion, memory);
  
  // Get dialogue state from session
  const dialogueState = session?.dialogueState || "opening";
  const debtContext = mapDialogueToDebtContext(dialogueState);
  
  // Get session/customer ID for tracking template usage
  const sessionId = session?.customerId || session?.sessionId;
  
  // Check if we have podcast learnings available
  const podcastCache = getLearningCache();
  const hasPodcastLearnings = podcastCache && 
    (podcastCache.techniques.length > 0 || Object.keys(podcastCache.phrasesByUseCase).length > 0);
  
  let response: string;
  let followUp: string;
  
  if (hasPodcastLearnings) {
    // Use debt-focused response with podcast-learned tone
    // Pass isFirstMessage and sessionId to prevent greeting/template repetition
    const debtResponse = generateDebtFocusedResponse(customerEmotion, debtContext, isFirstMessage, sessionId);
    response = debtResponse.response;
    followUp = debtResponse.followUp;
  } else {
    // Fallback to emotional response with tone styling
    const includeHumor = memory?.behaviorProfile.cooperative || 
      customerEmotion === "cooperative" || 
      customerEmotion === "neutral";
    
    const baseResponse = generateEmotionalResponse(responseStyle, {
      includeFollowUp: false,
      includeHumor,
      dialogueState
    });
    
    // Apply tone styling to ensure debt context
    const toneContext = debtContext === "commitment_request" ? "commitment" :
                        debtContext === "closing" ? "closing" :
                        debtContext === "greeting" ? "opening" : "negotiation";
    
    const styledResult = styleTone(baseResponse, customerEmotion, toneContext);
    response = styledResult.response;
    
    // Generate separate follow-up
    const followUps = FOLLOW_UP_QUESTIONS[responseStyle] || FOLLOW_UP_QUESTIONS.neutral;
    followUp = followUps[Math.floor(Math.random() * followUps.length)];
  }
  
  return {
    response,
    responseStyle,
    followUp
  };
}

// ==================== MEMORY STORE ====================

const sessionMemories: Map<string, SessionMemory> = new Map();
const longTermMemories: Map<string, LongTermMemory> = new Map();

export function createSession(customerId: string): SessionMemory {
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const session: SessionMemory = {
    sessionId,
    customerId,
    lastUserText: "",
    lastEmotion: "neutral",
    lastIntent: "",
    dialogueState: "opening",
    responseStyle: "neutral",
    conversationHistory: [],
    timestamps: {
      started: Date.now(),
      lastActivity: Date.now()
    }
  };
  sessionMemories.set(sessionId, session);
  return session;
}

export function getSession(sessionId: string): SessionMemory | undefined {
  return sessionMemories.get(sessionId);
}

export function updateSession(
  sessionId: string,
  updates: Partial<SessionMemory>
): SessionMemory | undefined {
  const session = sessionMemories.get(sessionId);
  if (session) {
    Object.assign(session, updates, {
      timestamps: { ...session.timestamps, lastActivity: Date.now() }
    });
    return session;
  }
  return undefined;
}

export function addToConversationHistory(
  sessionId: string,
  role: "user" | "assistant",
  content: string,
  emotion?: EmotionType
): void {
  const session = sessionMemories.get(sessionId);
  if (session) {
    session.conversationHistory.push({
      role,
      content,
      emotion,
      timestamp: Date.now()
    });
    session.timestamps.lastActivity = Date.now();
  }
}

// ==================== LONG-TERM MEMORY ====================

export function getCustomerMemory(customerId: string): LongTermMemory {
  let memory = longTermMemories.get(customerId);
  if (!memory) {
    memory = {
      customerId,
      tonePreference: "neutral",
      successfulPatterns: [],
      failedPatterns: [],
      behaviorProfile: {
        resistant: false,
        hesitant: false,
        cooperative: false,
        aggressive: false
      },
      paymentHistory: [],
      emotionHistory: [],
      effectiveResponses: [],
      ineffectiveResponses: []
    };
    longTermMemories.set(customerId, memory);
  }
  return memory;
}

export function updateCustomerMemory(
  customerId: string,
  emotion: EmotionType,
  success: boolean,
  pattern?: { trigger: string; response: string }
): LongTermMemory {
  const memory = getCustomerMemory(customerId);
  
  memory.emotionHistory.push(emotion);
  if (memory.emotionHistory.length > 20) {
    memory.emotionHistory = memory.emotionHistory.slice(-20);
  }

  memory.lastContactDate = new Date().toISOString();

  if (pattern) {
    const patternRecord: SuccessPattern = {
      trigger: pattern.trigger,
      effectiveness: success ? 0.9 : 0.2,
      emotion,
      response: pattern.response
    };

    if (success) {
      memory.successfulPatterns.push(patternRecord);
      memory.effectiveResponses.push(pattern.response);
      if (memory.successfulPatterns.length > 10) {
        memory.successfulPatterns = memory.successfulPatterns.slice(-10);
      }
    } else {
      memory.failedPatterns.push(patternRecord);
      memory.ineffectiveResponses.push(pattern.response);
      if (memory.failedPatterns.length > 10) {
        memory.failedPatterns = memory.failedPatterns.slice(-10);
      }
    }
  }

  updateBehaviorProfile(memory, emotion);

  return memory;
}

function updateBehaviorProfile(memory: LongTermMemory, emotion: EmotionType): void {
  const recentEmotions = memory.emotionHistory.slice(-5);
  
  memory.behaviorProfile.aggressive = recentEmotions.filter(e => e === "angry").length >= 2;
  memory.behaviorProfile.hesitant = recentEmotions.filter(e => e === "hesitant" || e === "anxious").length >= 2;
  memory.behaviorProfile.cooperative = recentEmotions.filter(e => e === "cooperative").length >= 2;
  memory.behaviorProfile.resistant = recentEmotions.filter(e => e === "angry" || e === "hesitant").length >= 3;

  const emotionCounts: Record<EmotionType, number> = {} as any;
  for (const e of memory.emotionHistory) {
    emotionCounts[e] = (emotionCounts[e] || 0) + 1;
  }
  
  let maxCount = 0;
  let preferredEmotion: EmotionType = "neutral";
  for (const [emotion, count] of Object.entries(emotionCounts)) {
    if (count > maxCount && emotion !== "angry") {
      maxCount = count;
      preferredEmotion = emotion as EmotionType;
    }
  }
  
  if (preferredEmotion === "cooperative") {
    memory.tonePreference = "supportive";
  } else if (preferredEmotion === "anxious" || preferredEmotion === "hesitant") {
    memory.tonePreference = "reassuring";
  } else {
    memory.tonePreference = "neutral";
  }
}

// ==================== MAIN CONTROLLER ====================

export interface ProcessingResult {
  responseStyle: EmotionType;
  responseText: string;
  prosody: EmotionProsodyParams;
  customerEmotion: EmotionDetectionResult;
  sessionId: string;
  memoryUpdated: boolean;
}

export function processCustomerInput(
  customerId: string,
  sessionId: string | null,
  text: string
): ProcessingResult {
  let session = sessionId ? getSession(sessionId) : null;
  if (!session) {
    session = createSession(customerId);
  }

  const emotion = detectEmotion(text);

  session.lastUserText = text;
  session.lastEmotion = emotion.emotion;
  
  addToConversationHistory(session.sessionId, "user", text, emotion.emotion);

  const memory = getCustomerMemory(customerId);

  const responseStyle = selectResponseStyle(emotion.emotion, memory);
  session.responseStyle = responseStyle;

  const responseText = generateEmotionalResponse(responseStyle);

  addToConversationHistory(session.sessionId, "assistant", responseText, responseStyle);

  const prosody = getEmotionProsody(responseStyle);

  return {
    responseStyle,
    responseText,
    prosody,
    customerEmotion: emotion,
    sessionId: session.sessionId,
    memoryUpdated: false
  };
}

export function completeConversation(
  customerId: string,
  sessionId: string,
  success: boolean
): void {
  const session = getSession(sessionId);
  if (session) {
    const lastUserMessage = session.conversationHistory
      .filter(m => m.role === "user")
      .slice(-1)[0];
    
    const lastAssistantMessage = session.conversationHistory
      .filter(m => m.role === "assistant")
      .slice(-1)[0];
    
    if (lastUserMessage && lastAssistantMessage) {
      updateCustomerMemory(
        customerId,
        session.lastEmotion,
        success,
        {
          trigger: lastUserMessage.content.substring(0, 50),
          response: lastAssistantMessage.content.substring(0, 50)
        }
      );
    }
  }
}

// ==================== COACHING & FEEDBACK ====================

export interface ConversationScore {
  emotionScore: number;
  dialogueSuccess: "low" | "medium" | "high";
  patternsLearned: string[];
  recommendations: string[];
}

export function scoreConversation(sessionId: string): ConversationScore {
  const session = getSession(sessionId);
  if (!session) {
    return {
      emotionScore: 0,
      dialogueSuccess: "low",
      patternsLearned: [],
      recommendations: ["جلسه یافت نشد"]
    };
  }

  const customerEmotions = session.conversationHistory
    .filter(m => m.role === "user" && m.emotion)
    .map(m => m.emotion!);

  let positiveCount = customerEmotions.filter(e => 
    e === "cooperative" || e === "neutral"
  ).length;
  
  let negativeCount = customerEmotions.filter(e => 
    e === "angry" || e === "sad"
  ).length;

  const totalEmotions = customerEmotions.length || 1;
  const emotionScore = Math.round((positiveCount / totalEmotions) * 100);

  let dialogueSuccess: "low" | "medium" | "high" = "medium";
  if (emotionScore >= 70) dialogueSuccess = "high";
  else if (emotionScore < 40) dialogueSuccess = "low";

  const patternsLearned: string[] = [];
  if (positiveCount > negativeCount) {
    patternsLearned.push("empathy_first");
  }

  const recommendations: string[] = [];
  if (negativeCount > positiveCount) {
    recommendations.push("استفاده از لحن همدلانه‌تر");
  }
  if (session.conversationHistory.length < 4) {
    recommendations.push("گفتگوی بیشتر برای ایجاد ارتباط");
  }

  return {
    emotionScore,
    dialogueSuccess,
    patternsLearned,
    recommendations
  };
}

// ==================== EXPORTS ====================

export default {
  detectEmotion,
  getEmotionProsody,
  selectResponseStyle,
  generateEmotionalResponse,
  createSession,
  getSession,
  updateSession,
  addToConversationHistory,
  getCustomerMemory,
  updateCustomerMemory,
  processCustomerInput,
  completeConversation,
  scoreConversation
};
