
import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { 
  customers as customersTable,
  callLogs as callLogsTable,
  aiSkills as aiSkillsTable,
  callEvaluations as callEvaluationsTable,
  aiLearningLogs as aiLearningLogsTable,
  podcastLearnings as podcastLearningsTable,
  trainingSessions as trainingSessionsTable,
  trainingCorrections as trainingCorrectionsTable,
  conversationLearnings as conversationLearningsTable,
  trainingPresets as trainingPresetsTable,
} from "@shared/schema";
import { sql } from "drizzle-orm";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import Groq from "groq-sdk";
import { registerChatRoutes } from "./replit_integrations/chat/routes";
import { evaluateCall, updateCustomerLearningProfile } from "./coach-ai";
import { checkLegalViolation, filterLegalViolations, getLegalViolationStats, type LegalCheckResult } from "./legal-filter";
import { createDialogueContext, transitionTo, suggestNextState, getStateScript, updateCommitment, generateCallReport, extractAmount, extractDate, type DialogueContext, type DialogueState, type CallDirection } from "./dialogue-state-machine";
import { isCallAllowed, getCallWindowStatus, getRemainingCallTime, DEFAULT_CALL_WINDOW } from "./call-window";
import { checkKillSwitch, getKillSwitchStats, type CallState, type KillSwitchConfig, DEFAULT_KILL_SWITCH_CONFIG } from "./kill-switch";
import { performFullBehavioralAnalysis, generateBehavioralPromptEnhancement, type BehavioralAnalysisResult } from "./behavioral-analysis-engine";
import { 
  detectEmotion as detectHumanEmotion, 
  getEmotionPolicy as getHumanEmotionPolicy, 
  getHumanTiming, 
  analyzeEmotionTimeline, 
  generateEmotionAwarePrompt, 
  addHumanDelay, 
  getAllEmotionLabels, 
  type EmotionLabel as HumanEmotionLabel, 
  type EmotionDetection as HumanEmotionDetection 
} from "./human-conversation-engine";
import { generateLearnedPatternsPrompt, type EffectivePhrase, type ConversationTechnique, type CulturalElement, type ProsodyPattern } from "./podcast-learning-engine";
import { updateLearningCache } from "./tone-styler";
import { 
  detectEmotion, 
  getEmotionProsody, 
  selectResponseStyle, 
  generateEmotionalResponse,
  generateContextualResponse,
  createSession,
  getSession,
  updateSession,
  getCustomerMemory,
  updateCustomerMemory,
  processCustomerInput,
  completeConversation,
  scoreConversation,
  type EmotionType,
  type ProcessingResult
} from "./emotion-memory-engine";

// Lazy client initialization
let openaiClient: OpenAI | null = null;
let groqClient: Groq | null = null;

// Log AI provider availability at startup
console.log(`[AI] OpenAI key: ${(process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY) ? 'AVAILABLE' : 'MISSING'}`);
console.log(`[AI] Groq key: ${process.env.GROQ_API_KEY ? 'AVAILABLE' : 'MISSING'}`);

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OpenAI API key not configured");
    }
    openaiClient = new OpenAI({
      apiKey,
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
    });
  }
  return openaiClient;
}

function getGroq(): Groq | null {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return null; // Groq not configured, will fallback to OpenAI
    }
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

// AI completion using ChatGPT (primary) with Groq fallback
async function getFastCompletion(messages: Array<{role: "system" | "user" | "assistant", content: string}>, useJson: boolean = true, maxTokens: number = 200): Promise<string> {
  // Primary: ChatGPT (gpt-4o-mini) - best quality for Persian conversation
  try {
    const completion = await getOpenAI().chat.completions.create({
      model: "gpt-4o-mini",
      messages: messages,
      response_format: useJson ? { type: "json_object" } : undefined,
      temperature: 0.7,
      max_tokens: maxTokens,
    });
    return completion.choices[0]?.message?.content || "{}";
  } catch (err) {
    console.error("OpenAI error, falling back to Groq:", err);
  }
  
  // Fallback: Groq (if OpenAI fails)
  const groq = getGroq();
  if (groq) {
    try {
      const completion = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: messages,
        temperature: 0.7,
        max_tokens: maxTokens,
        response_format: useJson ? { type: "json_object" } : undefined,
      });
      return completion.choices[0]?.message?.content || "{}";
    } catch (err) {
      console.error("Groq fallback also failed:", err);
    }
  }
  
  return "{}";
}

// Keyword detection for psychological analysis
// Normalize Persian text: remove spaces, zero-width joiners, Arabic chars
function normalizePersian(text: string): string {
  return text
    .replace(/[\u200c\u200b\u200d\u00a0]/g, '') // Remove zero-width joiners/spaces
    .replace(/\s+/g, '') // Remove all spaces for matching
    .replace(/ي/g, 'ی') // Arabic yeh -> Persian
    .replace(/ك/g, 'ک') // Arabic kaf -> Persian
    .replace(/ة/g, 'ه') // Arabic teh marbuta
    .toLowerCase();
}

// ========== POST-GENERATION BANNED PHRASE FILTER ==========
// فیلتر نهایی برای حذف عبارات ممنوع از خروجی AI
// عبارات ممنوع: "کمکتون کنم", "چطور میتونم", "زنگ زدم بابت", "پرونده بدهی‌تون"
const BANNED_PHRASES_FILTER: Array<{pattern: RegExp; replacement: string}> = [
  // "چطور میتونم کمکتون کنم" - ALL VARIATIONS - MUST BE BLOCKED!
  { pattern: /چطور(ی)?[\s\u200c]*م(ی|ي)?[\s\u200c]?تونم[\s\u200c]*کمک[\s\u200c]*تون[\s\u200c]*کنم\??/gi, replacement: "بیاین با هم یه راهی پیدا کنیم" },
  { pattern: /چطور(ی)?[\s\u200c]*کمک[\s\u200c]*تون[\s\u200c]*کنم\??/gi, replacement: "بیاین با هم یه راهی پیدا کنیم" },
  // "کمکتون کنم" alone - CRITICAL
  { pattern: /کمک[\s\u200c]*(تون|تان)[\s\u200c]*کنم/gi, replacement: "با هم یه راهی پیدا کنیم" },
  // "می‌خوام کمکتون کنم" variations
  { pattern: /م(ی|ي)[\s\u200c]?خوا(م|ی|ید)[\s\u200c]*(که[\s\u200c]*)?(کمک[\s\u200c]*(تون|تان)[\s\u200c]*کنم|بهتون[\s\u200c]*کمک[\s\u200c]*کنم)/gi, replacement: "می‌خوام یه پیشنهاد خوب بدم" },
  // "بهتون کمک کنم"
  { pattern: /به(تون|شون|شما)[\s\u200c]*کمک[\s\u200c]*کنم/gi, replacement: "یه پیشنهاد خوب براتون دارم" },
  // "زنگ زدم بابت" patterns
  { pattern: /(زنگ[\s\u200c]*زدم|تماس[\s\u200c]*گرفتم)[\s\u200c]*(بابت|درباره|در[\s\u200c]*مورد)[\s\u200c]*(وضعیت[\s\u200c]*)?(پرونده|بدهی|حساب|پرداخت)/gi, replacement: "می‌خوام درباره حسابتون صحبت کنیم" },
  // "پرونده بدهی‌تون"
  { pattern: /پرونده[\s\u200c]*بدهی[\s\u200c]*(شما|تون)?/gi, replacement: "حسابتون" },
  // "بابت وضعیت حساب"
  { pattern: /بابت[\s\u200c]*وضعیت[\s\u200c]*(حساب|پرداخت)/gi, replacement: "درباره حسابتون" },
  // "خدمتگزار شما هستم" - formal but inappropriate
  { pattern: /خدمتگزار[\s\u200c]*(شما|تون)[\s\u200c]*(هستم|ام)/gi, replacement: "آماده‌ام" },
  // "سوالی دارید بپرسید" - robotic and wrong for debt collection
  { pattern: /(هر[\s\u200c]*)?(سوالی|سؤالی)[\s\u200c]*(دارید|دارین|داری)[\s\u200c]*(بپرسید|بپرس|بفرمایید)/gi, replacement: "بیاین با هم برنامه پرداخت رو مشخص کنیم" },
  // "من اینجام که کارها رو راحت‌تر کنم" - robotic
  { pattern: /من[\s\u200c]*اینجام[\s\u200c]*(که|تا)[\s\u200c]*کارها[\s\u200c]*رو[\s\u200c]*راحت/gi, replacement: "بیاین درباره پرداخت صحبت کنیم" },
  // "در خدمتم" - too formal
  { pattern: /در[\s\u200c]*خدمت[\s\u200c]*(شما[\s\u200c]*)?(هستم|ام)/gi, replacement: "آماده‌ام" }
];

function filterBannedPhrases(response: string): string {
  let filtered = response;
  for (const rule of BANNED_PHRASES_FILTER) {
    // Reset lastIndex to avoid regex state issues with global flag
    rule.pattern.lastIndex = 0;
    filtered = filtered.replace(rule.pattern, rule.replacement);
  }
  return filtered;
}

// Keywords stored without spaces/joiners for matching
const NEGATIVE_KEYWORDS = [
  { pattern: "پرداختنمیکنم", display: "پرداخت نمی‌کنم" },
  { pattern: "نمیتونم", display: "نمی‌تونم" },
  { pattern: "پولندارم", display: "پول ندارم" },
  { pattern: "نمیکنم", display: "نمی‌کنم" },
  { pattern: "امکاننداره", display: "امکان نداره" },
  { pattern: "نه", display: "نه" },
  { pattern: "نخیر", display: "نخیر" },
  { pattern: "نمیشه", display: "نمی‌شه" },
  { pattern: "اصلا", display: "اصلا" },
  { pattern: "هرگز", display: "هرگز" },
  { pattern: "ولمکن", display: "ولم کن" },
  { pattern: "مزاحمنشو", display: "مزاحم نشو" },
  { pattern: "زنگنزن", display: "زنگ نزن" },
  { pattern: "دستازسرمبردار", display: "دست از سرم بردار" },
  { pattern: "بذارراحتباشم", display: "بذار راحت باشم" },
  { pattern: "نمیخوام", display: "نمی‌خوام" },
  { pattern: "قبولندارم", display: "قبول ندارم" },
  { pattern: "اشتباهه", display: "اشتباهه" }
];
const POSITIVE_KEYWORDS = [
  { pattern: "باشه", display: "باشه" },
  { pattern: "قبوله", display: "قبوله" },
  { pattern: "میدم", display: "میدم" },
  { pattern: "پرداختمیکنم", display: "پرداخت می‌کنم" },
  { pattern: "میپردازم", display: "می‌پردازم" },
  { pattern: "تسویهمیکنم", display: "تسویه می‌کنم" },
  { pattern: "اوکی", display: "اوکی" },
  { pattern: "خوبه", display: "خوبه" },
  { pattern: "موافقم", display: "موافقم" },
  { pattern: "حتما", display: "حتما" },
  { pattern: "چشم", display: "چشم" },
  { pattern: "قولمیدم", display: "قول میدم" },
  { pattern: "واریزمیکنم", display: "واریز می‌کنم" },
  { pattern: "میریزم", display: "می‌ریزم" },
  { pattern: "امشب", display: "امشب" },
  { pattern: "الان", display: "الان" }
];
const EXCUSE_KEYWORDS = [
  { pattern: "فردا", display: "فردا" },
  { pattern: "هفتهدیگه", display: "هفته دیگه" },
  { pattern: "ماهدیگه", display: "ماه دیگه" },
  { pattern: "بعدا", display: "بعدا" },
  { pattern: "الاننمیشه", display: "الان نمیشه" },
  { pattern: "وقتندارم", display: "وقت ندارم" },
  { pattern: "مریضم", display: "مریضم" },
  { pattern: "کاردارم", display: "کار دارم" },
  { pattern: "مشکلدارم", display: "مشکل دارم" },
  { pattern: "شرایطمخوبنیست", display: "شرایطم خوب نیست" },
  { pattern: "بیکارم", display: "بیکارم" },
  { pattern: "حقوقنگرفتم", display: "حقوق نگرفتم" },
  { pattern: "پولمگیره", display: "پولم گیره" },
  { pattern: "منتظرم", display: "منتظرم" },
  { pattern: "صبرکن", display: "صبر کن" },
  { pattern: "آخرماه", display: "آخر ماه" },
  { pattern: "یکمصبرکن", display: "یکم صبر کن" }
];
const ANGRY_KEYWORDS = [
  { pattern: "عصبانیم", display: "عصبانیم" },
  { pattern: "دیگهزنگنزن", display: "دیگه زنگ نزن" },
  { pattern: "شکایتمیکنم", display: "شکایت می‌کنم" },
  { pattern: "ناراحتم", display: "ناراحتم" },
  { pattern: "خستهشدم", display: "خسته شدم" },
  { pattern: "اذیتمیکنی", display: "اذیت می‌کنی" },
  { pattern: "مزاحمی", display: "مزاحمی" },
  { pattern: "چراولنمیکنی", display: "چرا ول نمی‌کنی" },
  { pattern: "هرکاریمیخوایبکن", display: "هر کاری میخوای بکن" },
  { pattern: "ازدستتخستهشدم", display: "از دستت خسته شدم" },
  { pattern: "کلاهبردار", display: "کلاهبردار" },
  { pattern: "دزد", display: "دزد" }
];

function detectKeywords(transcript: string): {
  negativeCount: number;
  positiveCount: number;
  excuseCount: number;
  angryCount: number;
  detectedNegative: string[];
  detectedPositive: string[];
  detectedExcuses: string[];
  detectedAngry: string[];
} {
  const normalizedText = normalizePersian(transcript);
  
  const detectedNegative = NEGATIVE_KEYWORDS.filter(kw => normalizedText.includes(kw.pattern)).map(kw => kw.display);
  const detectedPositive = POSITIVE_KEYWORDS.filter(kw => normalizedText.includes(kw.pattern)).map(kw => kw.display);
  const detectedExcuses = EXCUSE_KEYWORDS.filter(kw => normalizedText.includes(kw.pattern)).map(kw => kw.display);
  const detectedAngry = ANGRY_KEYWORDS.filter(kw => normalizedText.includes(kw.pattern)).map(kw => kw.display);
  
  return {
    negativeCount: detectedNegative.length,
    positiveCount: detectedPositive.length,
    excuseCount: detectedExcuses.length,
    angryCount: detectedAngry.length,
    detectedNegative,
    detectedPositive,
    detectedExcuses,
    detectedAngry
  };
}

function calculatePaymentIntent(keywords: ReturnType<typeof detectKeywords>): number {
  // Base score
  let score = 50;
  
  // Positive signals increase score
  score += keywords.positiveCount * 15;
  
  // Negative signals decrease score
  score -= keywords.negativeCount * 20;
  
  // Excuses moderately decrease
  score -= keywords.excuseCount * 10;
  
  // Anger significantly decreases
  score -= keywords.angryCount * 25;
  
  // Clamp between 0-100
  return Math.max(0, Math.min(100, score));
}

function suggestNextCallTiming(keywords: ReturnType<typeof detectKeywords>, paymentIntent: number): {
  suggestedDays: number;
  suggestedTime: string;
  reasoning: string;
} {
  if (keywords.angryCount > 0) {
    return {
      suggestedDays: 7,
      suggestedTime: "صبح ساعت ۱۰",
      reasoning: "مشتری عصبانی است - فاصله بیشتر برای آرام شدن"
    };
  }
  
  if (paymentIntent < 20) {
    return {
      suggestedDays: 3,
      suggestedTime: "بعدازظهر ساعت ۴",
      reasoning: "قصد پرداخت پایین - پیگیری منظم با لحن جدی‌تر"
    };
  }
  
  if (keywords.excuseCount > 0) {
    return {
      suggestedDays: 2,
      suggestedTime: "صبح ساعت ۱۱",
      reasoning: "بهانه‌جویی - پیگیری سریع‌تر"
    };
  }
  
  if (paymentIntent > 70) {
    return {
      suggestedDays: 1,
      suggestedTime: "صبح ساعت ۱۰",
      reasoning: "قصد پرداخت بالا - پیگیری فوری برای تثبیت تعهد"
    };
  }
  
  return {
    suggestedDays: 2,
    suggestedTime: "بعدازظهر ساعت ۳",
    reasoning: "وضعیت متوسط - پیگیری منظم"
  };
}

function suggestConversationTone(keywords: ReturnType<typeof detectKeywords>, paymentIntent: number, currentTone: string): {
  suggestedTone: string;
  reasoning: string;
} {
  if (keywords.angryCount > 1 || keywords.negativeCount > 3) {
    if (currentTone === "legal_warning") {
      return { suggestedTone: "legal_warning", reasoning: "ادامه لحن قانونی - مقاومت شدید" };
    }
    return { suggestedTone: "firm", reasoning: "تغییر به لحن جدی بدلیل مقاومت مشتری" };
  }
  
  if (paymentIntent < 30 && currentTone !== "legal_warning") {
    return { suggestedTone: "firm", reasoning: "قصد پرداخت پایین - نیاز به جدیت بیشتر" };
  }
  
  if (paymentIntent > 60 && keywords.positiveCount > 0) {
    return { suggestedTone: "friendly", reasoning: "همکاری مشتری - حفظ رابطه مثبت" };
  }
  
  if (keywords.excuseCount > 2) {
    return { suggestedTone: "firm", reasoning: "بهانه‌جویی مکرر - جدی‌تر شدن" };
  }
  
  return { suggestedTone: currentTone || "friendly", reasoning: "ادامه رویه فعلی" };
}

// Persian conversation database for bank debt collection - direct and professional
const persianConversationPhrases = {
  greetings: [
    "سلام، روز بخیر",
    "سلام، وقت بخیر",
  ],
  confirmIdentity: [
    "آیا با {name} صحبت می‌کنم؟",
    "ببخشید، شما {name} هستید؟",
  ],
  introduceReason: [
    "از بخش وصول مطالبات بانک هستم.",
    "یه پیشنهاد خوب برای حساب‌تون دارم.",
  ],
  urgentPaymentRequest: [
    "لطفاً هرچه سریع‌تر اقساط معوقتان را پرداخت کنید.",
    "پرداخت فوری اقساط ضروری است.",
    "تأخیر بیشتر باعث افزایش جریمه می‌شود.",
    "لطفاً امروز اقدام به پرداخت کنید.",
  ],
  askForPayment: [
    "آیا می‌توانید همین الان پرداخت کنید؟",
    "امکان پرداخت امروز هست؟",
    "چه مبلغی می‌توانید الان پرداخت کنید؟",
  ],
  consequences: [
    "در صورت عدم پرداخت، پرونده به واحد حقوقی ارجاع می‌شود.",
    "تأخیر بیشتر باعث افزایش هزینه‌های شما می‌شود.",
    "عدم همکاری می‌تواند منجر به محدودیت خدمات بانکی شود.",
  ],
  offerInstallment: [
    "می‌توانیم برنامه پرداخت تنظیم کنیم.",
    "امکان قسط‌بندی مجدد وجود دارد.",
    "حداقل مبلغی پرداخت کنید تا حساب فعال بماند.",
  ],
  showUnderstanding: [
    "متوجهم، ولی پرداخت ضروری است.",
    "شرایط را درک می‌کنم، اما باید اقدام کنید.",
  ],
  askForCommitment: [
    "دقیقاً چه تاریخی پرداخت می‌کنید؟",
    "تا کی می‌توانید پرداخت کنید؟",
    "یک تاریخ مشخص بدهید.",
  ],
  thankYou: [
    "ممنون. منتظر پرداخت هستیم.",
    "متشکرم. حتماً پیگیری می‌کنم.",
  ],
  goodbye: [
    "خداحافظ.",
    "موفق باشید.",
  ],
  politePhrases: [
    "لطفاً",
    "با تشکر",
  ],
  encouragement: [
    "همکاری شما قدردانی می‌شود.",
    "با پرداخت، مشکل حل می‌شود.",
  ],
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register the blueprint chat routes (optional, but good for reference)
  registerChatRoutes(app);

  // === Customers ===
  app.get(api.customers.list.path, async (req, res) => {
    const customers = await storage.getCustomers();
    res.json(customers);
  });

  app.get(api.customers.get.path, async (req, res) => {
    const customer = await storage.getCustomer(Number(req.params.id));
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json(customer);
  });

  app.post(api.customers.create.path, async (req, res) => {
    try {
      const input = api.customers.create.input.parse(req.body);
      const customer = await storage.createCustomer(input);
      res.status(201).json(customer);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.patch(api.customers.updateTone.path, async (req, res) => {
    try {
      const { tone } = api.customers.updateTone.input.parse(req.body);
      const customer = await storage.updateCustomerTone(Number(req.params.id), tone);
      if (!customer) {
        return res.status(404).json({ message: 'Customer not found' });
      }
      res.json(customer);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // === Call Logs ===
  app.get(api.callLogs.list.path, async (req, res) => {
    const logs = await storage.getCallLogs(Number(req.params.id));
    res.json(logs);
  });

  app.post(api.callLogs.create.path, async (req, res) => {
    const input = api.callLogs.create.input.parse(req.body);
    const log = await storage.createCallLog(input);
    res.status(201).json(log);
  });

  // === AI Chat Interaction (Enhanced with Pseudo-code State Machine) ===
  app.post(api.chat.interact.path, async (req, res) => {
    try {
      const { customerId, message, context, tone: requestTone, interrupted, interruptionCount } = api.chat.interact.input.parse(req.body);
      
      if (!customerId) {
        return res.status(400).json({ message: "Customer ID is required for calls" });
      }
      
      const customer = await storage.getCustomer(customerId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      // Use tone from request body (set by conversation style selector) over customer's saved tone
      const activeTone = requestTone || (customer.conversationTone as "friendly" | "empathetic" | "firm" | "legal_warning") || "friendly";
      console.log(`[TONE] Active: ${activeTone}`);

      // Import new conversation state machine functions
      const { 
        buildNegotiationPrompt, 
        analyzeMood,
        detectEmotion,
        detectIntent,
        extractCommitment,
        getResponseStrategy,
        getHumanPauseMs,
        updateTrustLevel,
        initSession
      } = await import('./negotiation-engine');
      
      // Import smart response engine for anti-repetition & rudeness handling
      const {
        buildSmartContext,
        enhancePromptForSmartResponse,
        getSmartRedirectResponse,
        diversifyResponse,
        filterGreeting,
        fixVagueProposals,
        generateFirstMessage,
        generateIdentityResponse,
        validateFirstMessage,
        detectIdentityQuestion: detectIdentityQuestionSmart,
        applyLearnedCorrections,
        formatCorrectionsForApplication
      } = await import('./smart-response-engine');
      
      // Import advanced response humanizer for final-stage filtering
      const { applyFinalFilter } = await import('./response-humanizer');

      // === CONVERSATION STATE MACHINE (Based on Pseudo-code) ===
      
      // Detect emotion and intent from customer message
      const emotionState = detectEmotion(message);
      const intentState = detectIntent(message);
      const commitment = extractCommitment(message);
      
      // Calculate trust level from conversation history
      // Start with base trust of 0.5, adjust based on previous messages
      let trustLevel = 0.5;
      if (context && context.length > 0) {
        for (const msg of context) {
          if (msg.role === 'user') {
            const msgEmotion = detectEmotion(msg.content);
            trustLevel = updateTrustLevel(trustLevel, msg.content, msgEmotion);
          }
        }
      }
      // Update trust based on current message
      trustLevel = updateTrustLevel(trustLevel, message, emotionState);
      
      // Get response strategy based on emotion/intent
      const strategy = getResponseStrategy(emotionState, intentState, commitment, activeTone);
      
      // Get successful patterns for learning
      const messageCount = (context || []).length;
      const responseType = messageCount < 2 ? "greeting" 
        : messageCount < 4 ? "rapport"
        : "negotiation";
      const successfulPatterns = await storage.getSuccessfulPatterns(responseType);
      
      // Build enhanced system prompt with emotion/intent context
      // isFirstMessage: true when context only has the first user message (length <= 1)
      // Context includes: [userMsg1] for first call, [userMsg1, aiResp1, userMsg2] for second, etc.
      const isFirstMessage = messageCount <= 1;
      console.log(`[GREETING DEBUG] messageCount=${messageCount}, isFirstMessage=${isFirstMessage}`);
      
      // === TEMPLATE-BASED RESPONSE SYSTEM (NEW - BYPASSES AI FOR SPECIAL CASES) ===
      // Format debt amount for templates
      const formattedDebtAmount = customer.debtAmount || '0';
      const templateConfig = {
        customerName: customer.name,
        debtAmount: formattedDebtAmount,
        overdueInstallments: customer.overdueInstallments || 0,
        agentName: 'دنو',
        bankName: 'بانک شهر',
        customerGender: customer.gender || 'male'
      };
      
      // Check for identity question (کی هستی؟)
      const isIdentityQuestionDetected = detectIdentityQuestionSmart(message);
      
      // Check if AI has already introduced itself in previous messages
      const previousAiMessages = (context || []).filter(m => m.role === 'assistant').map(m => m.content);
      const hasIntroducedSelf = previousAiMessages.some(msg => 
        /دنو/.test(msg) && /بانک/.test(msg) && /معوقه|بدهی|حساب|اقساط|عقب/.test(msg)
      );
      
      // needsIntroduction: true if AI hasn't introduced itself yet (regardless of messageCount)
      const needsIntroduction = !hasIntroducedSelf;
      console.log(`[INTRO CHECK] hasIntroducedSelf=${hasIntroducedSelf}, needsIntroduction=${needsIntroduction}, previousAiMessages=${previousAiMessages.length}`);
      
      // Template-based response flag (will bypass AI but continue through metadata processing)
      let useTemplateResponse = false;
      let templateResponseText = '';
      
      // FIRST REAL MESSAGE (needs introduction): Use template
      if (needsIntroduction && !isIdentityQuestionDetected) {
        console.log(`[TEMPLATE RESPONSE] Using first message template for customer: ${customer.name}`);
        templateResponseText = generateFirstMessage(templateConfig);
        useTemplateResponse = true;
      }
      
      // IDENTITY QUESTION: Use template
      if (isIdentityQuestionDetected) {
        console.log(`[TEMPLATE RESPONSE] Using identity response template for: ${message}`);
        templateResponseText = generateIdentityResponse(templateConfig);
        useTemplateResponse = true;
      }
      
      // === CONTINUE WITH AI FOR OTHER MESSAGES ===
      let systemPrompt = await buildNegotiationPrompt(
        customer, 
        context || [],
        successfulPatterns.map(p => ({
          customerResponse: p.customerResponse,
          agentResponse: p.agentResponse,
          successRate: p.successRate || "0"
        })),
        isFirstMessage,
        activeTone
      );
      
      // === SMART RESPONSE ENGINE (rudeness detection only) ===
      const smartContext = buildSmartContext(message, context || []);
      const immediateResponse = getSmartRedirectResponse(smartContext);
      if (immediateResponse) {
        return res.json({
          response: immediateResponse,
          action: smartContext.rudenessAnalysis.shouldEscalate ? "escalate" : null,
          emotionState: emotionState,
          intentState: intentState,
          rudenessDetected: true,
          severity: smartContext.rudenessAnalysis.severity
        });
      }

      // Log the system prompt size for debugging
      console.log(`[PROMPT] System prompt length: ${systemPrompt.length} chars`);

      const messages = [
        { role: "system" as const, content: systemPrompt },
        ...(context || []),
        { role: "user" as const, content: message }
      ];

      // Use template response or AI response
      let result;
      
      if (useTemplateResponse) {
        // Use pre-generated template response (bypasses AI call)
        console.log(`[TEMPLATE RESPONSE] Using template: "${templateResponseText.substring(0, 50)}..."`);
        result = { response: templateResponseText, action: null, isTemplateResponse: true };
      } else {
        // Use ChatGPT for high-quality Persian responses (with Groq fallback)
        console.log(`[CHAT] Sending to AI: E:${emotionState} I:${intentState} msg:"${message.substring(0, 50)}"`);
        let responseContent = await getFastCompletion(messages, true, 120);
        console.log(`[CHAT] AI raw response: "${responseContent.substring(0, 150)}"`);
        
        try {
          result = JSON.parse(responseContent);
          if (!result.response || typeof result.response !== 'string' || result.response.trim().length < 3) {
            console.log(`[CHAT] AI response empty/invalid, using contextual fallback`);
            throw new Error("Empty or invalid response from AI");
          }
          console.log(`[CHAT] AI parsed OK: "${result.response.substring(0, 80)}"`);
        } catch {
          const cleanedResponse = responseContent.replace(/[{}"\n]/g, '').trim();
          if (cleanedResponse && cleanedResponse.length > 10) {
            result = { response: cleanedResponse, action: null };
            console.log(`[CHAT] Used cleaned response: "${cleanedResponse.substring(0, 80)}"`);
          } else {
            const { response, followUp } = generateContextualResponse(
              emotionState.toLowerCase() as EmotionType || "neutral",
              undefined,
              undefined,
              isFirstMessage
            );
            result = { response: response + " " + followUp, action: null };
            console.log(`[CHAT] Used contextual fallback: "${result.response.substring(0, 80)}"`);
          }
        }
      }
      
      // Remove internal sentence repetitions within the response
      if (result.response) {
        const original = result.response;
        // Split by sentence-ending punctuation but keep the delimiter
        const parts = original.split(/([\.\،\؟\!\۔\n]+)/);
        const seen = new Set<string>();
        const outputParts: string[] = [];
        for (let i = 0; i < parts.length; i += 2) {
          const sentence = (parts[i] || '').trim();
          const delimiter = parts[i + 1] || '';
          if (sentence.length <= 5) {
            if (sentence) outputParts.push(sentence + delimiter);
            continue;
          }
          const normalized = sentence.replace(/\s+/g, ' ');
          if (!seen.has(normalized)) {
            seen.add(normalized);
            outputParts.push(sentence + delimiter);
          } else {
            console.log(`[DEDUP] Removed repeated sentence: "${sentence.substring(0, 40)}"`);
          }
        }
        const dedupResult = outputParts.join('').trim();
        if (dedupResult.length > 5 && dedupResult !== original) {
          result.response = dedupResult;
        }
      }

      // Enforce short response: truncate to max 2 sentences
      if (result.response && !useTemplateResponse) {
        const resp = result.response.trim();
        // Split by Persian sentence endings (. ، ؟ ! ۔)
        const sentences = resp.split(/(?<=[\.؟!\۔])\s*/);
        if (sentences.length > 2) {
          const shortened = sentences.slice(0, 2).join(' ').trim();
          if (shortened.length > 15) {
            console.log(`[BREVITY] Truncated from ${sentences.length} sentences to 2`);
            result.response = shortened;
          }
        }
      }

      // Skip post-processing filters for template responses (they are pre-validated)
      if (!useTemplateResponse) {
        // Diversify response to avoid repetition
        // Pass customerId as sessionId for session-based fallback tracking
        if (result.response && context && context.length > 0) {
          result.response = diversifyResponse(result.response, context, String(customerId));
        }
        
        // Filter greeting from responses after first message
        // سلام فقط در اولین پیام مکالمه استفاده می‌شود
        if (result.response) {
          const beforeFilter = result.response;
          result.response = filterGreeting(result.response, isFirstMessage);
          console.log(`[GREETING FILTER] isFirstMessage=${isFirstMessage}, messageCount=${messageCount}`);
          console.log(`[GREETING FILTER] Before: "${beforeFilter.substring(0, 50)}..."`);
          console.log(`[GREETING FILTER] After: "${result.response.substring(0, 50)}..."`);
        }
        
        // ========== POST-GENERATION BANNED PHRASE FILTER ==========
        // فیلتر نهایی برای حذف عبارات ممنوع از خروجی AI
        if (result.response) {
          const beforeBannedFilter = result.response;
          result.response = filterBannedPhrases(result.response);
          if (beforeBannedFilter !== result.response) {
            console.log(`[BANNED PHRASE FILTER] Replaced banned phrase!`);
            console.log(`[BANNED PHRASE FILTER] Before: "${beforeBannedFilter.substring(0, 80)}..."`);
            console.log(`[BANNED PHRASE FILTER] After: "${result.response.substring(0, 80)}..."`);
          }
        }
        
        // ========== VAGUE PROPOSAL FIX FILTER ==========
        // اصلاح جملات مبهم مثل "یه پیشنهاد خوب دارم" به پیشنهادات مشخص
        if (result.response) {
          const beforeVagueFix = result.response;
          result.response = fixVagueProposals(result.response);
          if (beforeVagueFix !== result.response) {
            console.log(`[VAGUE FIX] Fixed vague proposal!`);
            console.log(`[VAGUE FIX] Before: "${beforeVagueFix.substring(0, 80)}..."`);
            console.log(`[VAGUE FIX] After: "${result.response.substring(0, 80)}..."`);
          }
        }
        
        // ========== LEARNED CORRECTIONS FROM TRAINING ==========
        // اعمال اصلاحات یادگرفته‌شده از آموزش اپراتور
        if (result.response) {
          try {
            const dbCorrections = await storage.getActiveCorrections();
            if (dbCorrections && dbCorrections.length > 0) {
              const mappedCorrections = dbCorrections.map(c => ({
                originalText: c.originalPhrase || c.originalWord || '',
                correctedText: c.correctedPhrase || c.correctedWord || '',
                category: c.category || c.correctionType,
                priority: c.priority ?? 50,
                applyToFuture: c.applyToFuture ?? true
              }));
              const formattedCorrections = formatCorrectionsForApplication(mappedCorrections);
              const beforeLearned = result.response;
              result.response = applyLearnedCorrections(result.response, formattedCorrections);
              if (beforeLearned !== result.response) {
                console.log(`[LEARNED FIX] Applied ${formattedCorrections.length} learned corrections!`);
              }
            }
          } catch (err) {
            console.error(`[LEARNED FIX] Error applying corrections:`, err);
          }
        }
      } else {
        console.log(`[TEMPLATE RESPONSE] Skipping post-processing filters for template response`);
      }
      
      // Add smart context metadata
      result.hasNegotiationControl = smartContext.negotiationControl.hasInitiative;
      result.rudenessDetected = smartContext.rudenessAnalysis.severity !== "none";
      
      // Add emotion/intent/commitment/trust metadata to response
      result.emotionState = emotionState;
      result.intentState = intentState;
      result.commitment = commitment.hasCommitment ? commitment : null;
      result.pauseMs = strategy.pauseMs;
      result.tone = strategy.tone;
      result.emotionTag = strategy.emotionTag || "neutral";
      result.trustLevel = Math.round(trustLevel * 100); // 0-100 scale for frontend
      
      // Dynamic tone recommendation based on customer emotion analysis
      const toneRecommendation = (() => {
        if (emotionState === 'ANGRY' && trustLevel < 0.3) return 'firm';
        if (emotionState === 'ANGRY' && smartContext.rudenessAnalysis.severity === 'severe') return 'legal_warning';
        if (emotionState === 'ANGRY') return 'empathetic';
        if (emotionState === 'ANXIOUS' || emotionState === 'DEFENSIVE') return 'empathetic';
        if (intentState === 'HARDSHIP') return 'empathetic';
        if (intentState === 'REFUSAL' && trustLevel < 0.3) return 'firm';
        if (intentState === 'REFUSAL' && messageCount > 6) return 'legal_warning';
        if (intentState === 'AVOIDANCE' && messageCount > 4) return 'firm';
        if (intentState === 'AVOIDANCE') return 'concerned';
        if (intentState === 'PROMISE_PAYMENT' || intentState === 'NEGOTIATION') return 'friendly';
        if (emotionState === 'COOPERATIVE') return 'friendly';
        if (trustLevel > 0.7) return 'friendly';
        return null;
      })();
      if (toneRecommendation) {
        result.recommendedTone = toneRecommendation;
        console.log(`[TONE RECOMMEND] ${activeTone} → ${toneRecommendation} (emotion:${emotionState}, intent:${intentState}, trust:${Math.round(trustLevel*100)}%)`);
      }
      
      console.log(`[ANALYSIS] E:${emotionState} I:${intentState} T:${Math.round(trustLevel * 100)}% Tone:${activeTone}`);
      
      // Compute emotion metadata (for response only, not injected into AI prompt)
      const humanEmotionAnalysis = detectHumanEmotion(message);
      const humanEmotionPolicy = getHumanEmotionPolicy(humanEmotionAnalysis.emotion);
      const humanTimingConfig = getHumanTiming(humanEmotionAnalysis.emotion);
      const customerMsgHistory = (context || []).filter(m => m.role === 'user').map(m => m.content);
      customerMsgHistory.push(message);
      const humanEmotionTimeline = analyzeEmotionTimeline(customerMsgHistory);
      
      result.humanEmotion = {
        label: humanEmotionAnalysis.emotion,
        persianLabel: humanEmotionAnalysis.persianLabel,
        confidence: humanEmotionAnalysis.confidence,
        intensity: humanEmotionAnalysis.intensity,
        policy: {
          agentTone: humanEmotionPolicy.agentTone,
          speechSpeed: humanEmotionPolicy.speechSpeed,
          responseType: humanEmotionPolicy.responseType
        },
        timing: {
          responseDelayMs: humanTimingConfig.responseDelayMs,
          speakingSpeed: humanTimingConfig.speakingSpeed
        },
        timeline: {
          dominantEmotion: humanEmotionTimeline.dominantEmotion,
          trend: humanEmotionTimeline.overallTrend,
          transitionCount: humanEmotionTimeline.emotionTransitions.length
        }
      };
      
      // Save learning pattern for improvement
      const customerMood = result.detected_mood || analyzeMood(message);
      
      // Determine more specific response type for learning
      const learningResponseType = intentState === 'REFUSAL' ? "objection"
        : intentState === 'PROMISE_PAYMENT' ? "commitment"
        : intentState === 'HARDSHIP' ? "empathy"
        : intentState === 'NEGOTIATION' ? "negotiation"
        : intentState === 'NO_TIME' ? "re-engagement"
        : intentState === 'AVOIDANCE' ? "re-engagement"
        : responseType;
      
      // Save learning and get ID for later success tracking
      const savedLearning = await storage.saveLearning({
        customerResponse: message,
        agentResponse: result.response,
        responseType: learningResponseType,
        customerMood,
        wasSuccessful: result.action === 'schedule_payment',
        conversionToPayment: result.action === 'schedule_payment'
      }).catch(err => {
        console.error("Learning save error:", err);
        return null;
      });
      
      // Update success metrics when payment is scheduled
      if (savedLearning && result.action === 'schedule_payment') {
        storage.updateLearningSuccess(savedLearning.id, true)
          .catch(err => console.error("Learning update error:", err));
      }
      
      // Save log if action is taken
      if (result.action) {
         await storage.createCallLog({
           customerId,
           transcript: `User: ${message}\nAI: ${result.response}`,
           summary: `Action taken: ${result.action} | Emotion: ${emotionState} | Intent: ${intentState}`,
           sentiment: customerMood
         });
         
         if (result.action === 'schedule_payment') {
           await storage.updateCustomerStatus(customerId, 'promised_to_pay');
         }
      }

      // === FINAL HUMANIZATION FILTER (Right before sending) ===
      // Apply comprehensive humanizer to ensure diverse, human-like responses
      if (result.response) {
        // Get previous agent responses for similarity check
        const previousAgentResponses = (context || [])
          .filter(m => m.role !== 'user')
          .slice(-5)
          .map(m => m.content);
        
        // Determine conversation stage for stage-appropriate responses
        const conversationStage = messageCount < 2 ? 'opening' 
          : messageCount < 4 ? 'rapport'
          : intentState === 'REFUSAL' ? 'objection'
          : intentState === 'PROMISE_PAYMENT' ? 'commitment'
          : intentState === 'HARDSHIP' ? 'empathy'
          : intentState === 'NO_TIME' ? 're-engagement'
          : intentState === 'NEGOTIATION' ? 'negotiation'
          : 'negotiation';
        
        // Apply final humanization filter
        result.response = applyFinalFilter(
          result.response, 
          isFirstMessage, 
          String(customerId),
          previousAgentResponses
        );
        
        console.log(`[HUMANIZER] Stage: ${conversationStage}, isFirst: ${isFirstMessage}, prevResponses: ${previousAgentResponses.length}`);
      }
      
      res.json(result);

    } catch (error) {
      console.error("AI Error:", error);
      // Return contextual fallback response - error fallback is never first message
      const { response, followUp } = generateContextualResponse("neutral", undefined, undefined, false);
      res.json({ 
        response: response + " " + followUp,
        action: null,
        emotionState: "NEUTRAL",
        intentState: "UNKNOWN"
      });
    }
  });

  // Emotional TTS configuration - more dramatic voice variations
  type SpeakerEmotion = 'friendly' | 'formal' | 'firm' | 'warning' | 'empathetic' | 'angry' | 'serious';
  
  interface EmotionVoiceConfig {
    rate: string;       // -50% to +50%
    pitch: string;      // -50Hz to +50Hz  
    volume: string;     // -50% to +50%
    contour?: string;   // Pitch contour pattern
    style?: string;     // Voice style (if supported)
  }
  
  const EMOTION_VOICE_CONFIGS: Record<SpeakerEmotion, EmotionVoiceConfig> = {
    friendly: {
      rate: '+5%',
      pitch: '+8Hz',
      volume: '+0%',
      contour: '(0%,+5Hz)(50%,+10Hz)(100%,+5Hz)',
    },
    empathetic: {
      rate: '-10%',
      pitch: '-3Hz',
      volume: '-5%',
      contour: '(0%,+0Hz)(25%,-5Hz)(50%,+5Hz)(100%,+0Hz)',
    },
    formal: {
      rate: '-5%',
      pitch: '+0Hz',
      volume: '+5%',
    },
    firm: {
      rate: '-15%',
      pitch: '-8Hz',
      volume: '+15%',
      contour: '(0%,+0Hz)(100%,-10Hz)',
    },
    warning: {
      rate: '-20%',
      pitch: '-12Hz',
      volume: '+20%',
      contour: '(0%,+5Hz)(25%,-5Hz)(75%,-10Hz)(100%,-15Hz)',
    },
    serious: {
      rate: '-15%',
      pitch: '-10Hz',
      volume: '+10%',
      contour: '(0%,+0Hz)(50%,-8Hz)(100%,-5Hz)',
    },
    angry: {
      rate: '-5%',
      pitch: '+5Hz',
      volume: '+25%',
      contour: '(0%,+10Hz)(30%,-5Hz)(60%,+15Hz)(100%,-10Hz)',
    },
  };

  // Post-process text for natural Persian prosody (pauses before/after key words)
  function addNaturalProsody(text: string, emotion?: SpeakerEmotion): string {
    let result = text;
    
    const fillerPauses: [RegExp, string][] = [
      [/^ببینید(?!\.)/m, 'ببینید،'],
      [/^راستش(?!\.)/m, 'راستش،'],
      [/^خب(?!\.)/m, 'خب،'],
      [/^اجازه بدید(?!\.)/m, 'اجازه بدید،'],
    ];
    
    for (const [pattern, replacement] of fillerPauses) {
      result = result.replace(pattern, replacement);
    }
    
    result = result.replace(/\.{3,}/g, '.');
    result = result.replace(/،{2,}/g, '،');
    
    return result;
  }
  
  async function generateTtsAudioSimple(text: string, voiceName: string, prosody: { rate: string; pitch: string; volume: string }): Promise<Buffer> {
    const { MsEdgeTTS, OUTPUT_FORMAT } = await import('msedge-tts');
    
    let audioBuffer: Buffer | null = null;
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const tts = new MsEdgeTTS();
        await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
        
        const { audioStream } = tts.toStream(text, {
          rate: prosody.rate,
          pitch: prosody.pitch,
          volume: prosody.volume,
        });
        const chunks: Buffer[] = [];
        for await (const chunk of audioStream) {
          chunks.push(chunk);
        }
        audioBuffer = Buffer.concat(chunks);
        if (audioBuffer.length > 0) break;
      } catch (err) {
        lastError = err as Error;
        console.log(`TTS attempt ${attempt + 1} failed:`, (err as Error).message);
        await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
    
    if (!audioBuffer || audioBuffer.length === 0) {
      throw lastError || new Error('TTS failed after retries');
    }
    
    return audioBuffer;
  }

  async function generateTtsAudioEmotional(text: string, voiceName: string, baseEmotion: string): Promise<{ audio: Buffer; segments: any[] }> {
    const { MsEdgeTTS, OUTPUT_FORMAT } = await import('msedge-tts');
    const { analyzeTextEmotion } = await import('./emotion-speech-analyzer');
    
    const segments = analyzeTextEmotion(text, baseEmotion);
    
    console.log(`[TTS-Emotional] ${segments.length} segments: ${segments.map(s => `${s.type}(${s.emotion})`).join(' → ')}`);
    
    if (segments.length <= 1) {
      const { getProsodyConfig } = await import('./ssml-generator');
      const prosody = getProsodyConfig(baseEmotion, true);
      const audio = await generateTtsAudioSimple(text, voiceName, prosody);
      return { audio, segments: segments.map(s => ({ type: s.type, emotion: s.emotion, text: s.text })) };
    }
    
    const segmentBuffers: Buffer[] = [];
    const silenceSample = Buffer.alloc(0);
    
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      
      try {
        const tts = new MsEdgeTTS();
        await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
        
        const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="fa-IR"><voice name="${voiceName}"><prosody rate="${seg.prosody.rate}" pitch="${seg.prosody.pitch}" volume="${seg.prosody.volume}">${seg.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</prosody></voice></speak>`;
        
        const result = tts.rawToStream(ssml);
        const stream = (result as any).audioStream || result;
        
        const audioChunk = await new Promise<Buffer>((resolve, reject) => {
          const chunks: Buffer[] = [];
          stream.on('data', (chunk: Buffer) => chunks.push(chunk));
          stream.on('end', () => resolve(Buffer.concat(chunks)));
          stream.on('error', (err: Error) => reject(err));
          setTimeout(() => reject(new Error('Segment TTS timeout')), 10000);
        });
        
        if (audioChunk.length > 0) {
          segmentBuffers.push(audioChunk);
        }
      } catch (err) {
        console.log(`[TTS-Emotional] Segment ${i} failed (${seg.type}):`, (err as Error).message);
      }
    }
    
    if (segmentBuffers.length === 0) {
      console.log(`[TTS-Emotional] All segments failed, falling back to simple TTS`);
      const { getProsodyConfig } = await import('./ssml-generator');
      const prosody = getProsodyConfig(baseEmotion, true);
      const audio = await generateTtsAudioSimple(text, voiceName, prosody);
      return { audio, segments: [{ type: 'neutral', emotion: baseEmotion, text }] };
    }
    
    const audioBuffer = Buffer.concat(segmentBuffers);
    console.log(`[TTS-Emotional] Generated ${segmentBuffers.length}/${segments.length} segments, total ${audioBuffer.length} bytes`);
    
    return { audio: audioBuffer, segments: segments.map(s => ({ type: s.type, emotion: s.emotion, text: s.text })) };
  }

  app.post("/api/tts", async (req, res) => {
    try {
      let { text, emotion, tone, voice, voiceId, customerMessage, conversationContext, conversationStage } = req.body;
      
      if (!text) {
        return res.status(400).json({ message: "Text is required" });
      }

      const { styleTone } = await import('./tone-styler');
      const { analyzeTextEmotion } = await import('./emotion-speech-analyzer');
      const { analyzeCustomerEmotionForTTS } = await import('./ai-emotion-tagger');
      const { generateExpressiveTTS, generateContextualTTS, ELEVENLABS_VOICES } = await import('./elevenlabs-client');

      const speakerEmotion: SpeakerEmotion = emotion || tone || 'formal';
      const voiceGender: 'female' | 'male' = voice || 'female';
      const selectedVoice: string = voiceId || voiceGender;

      const toneResult = styleTone(text, speakerEmotion, 'negotiation');
      text = toneResult.response;
      text = addNaturalProsody(text, speakerEmotion);

      const segments = analyzeTextEmotion(text, speakerEmotion);
      const segmentInfo = segments.map(s => ({ type: s.type, emotion: s.emotion, text: s.text.substring(0, 30) }));

      let audioBuffer: Buffer;
      let voiceName: string = ELEVENLABS_VOICES[voiceGender]?.name || 'ElevenLabs';
      let taggedText: string = '';
      let aiEmotionData: any = null;

      if (customerMessage) {
        const emotionAnalysis = await analyzeCustomerEmotionForTTS(
          customerMessage,
          text,
          conversationContext || [],
          conversationStage || 'negotiation'
        );
        aiEmotionData = emotionAnalysis;

        console.log(`[TTS] AI Emotion Analysis: customer=${emotionAnalysis.customerEmotion}(${emotionAnalysis.customerIntensity}), aiTone=${emotionAnalysis.recommendedAiTone}`);

        const result = await generateContextualTTS(
          text,
          emotionAnalysis.customerEmotion,
          conversationStage || 'negotiation',
          emotionAnalysis.recommendedAiTone,
          selectedVoice,
          emotionAnalysis.emotionTag
        );
        audioBuffer = result.audio;
        taggedText = result.taggedText;
      } else {
        console.log(`[TTS] ElevenLabs V3 expressive mode, emotion: ${speakerEmotion}, voice: ${selectedVoice}, segments: ${segments.length}`);
        const result = await generateExpressiveTTS(text, segments, speakerEmotion, selectedVoice);
        audioBuffer = result.audio;
        taggedText = result.taggedText;
      }

      if (voiceId) {
        voiceName = `ElevenLabs(${voiceId.substring(0, 8)})`;
      }

      console.log(`[TTS] ElevenLabs V3 Persian generated ${audioBuffer.length} bytes`);
      
      const { cacheAudio } = await import('./tts-learning-engine');
      cacheAudio(text, speakerEmotion, selectedVoice, taggedText, audioBuffer);

      res.json({ 
        audio: audioBuffer.toString('base64'),
        format: 'mp3',
        emotion: speakerEmotion,
        voice: voiceName,
        engine: 'elevenlabs',
        segments: segmentInfo,
        taggedText: taggedText.substring(0, 200),
        aiEmotionAnalysis: aiEmotionData ? {
          customerEmotion: aiEmotionData.customerEmotion,
          customerIntensity: aiEmotionData.customerIntensity,
          recommendedAiTone: aiEmotionData.recommendedAiTone,
          reasoning: aiEmotionData.reasoning
        } : null
      });
      
    } catch (error) {
      console.error("[TTS] Error:", error);
      const errMsg = (error as Error).message || '';

      try {
        const { getCachedAudio } = await import('./tts-learning-engine');
        const reqEmotion = req.body.emotion || 'formal';
        const reqVoiceId = req.body.voiceId || 'female';
        const reqText = req.body.text || '';
        const cachedBuffer = getCachedAudio(reqText, reqEmotion, reqVoiceId);
        if (cachedBuffer) {
          console.log(`[TTS] Offline mode: serving from learning cache (${cachedBuffer.length} bytes)`);
          return res.json({
            audio: cachedBuffer.toString('base64'),
            format: 'mp3',
            emotion: reqEmotion,
            voice: 'Offline Cache',
            engine: 'offline-cache',
            segments: [],
            taggedText: '',
            aiEmotionAnalysis: null
          });
        }
      } catch (cacheErr) {
        console.error('[TTS] Cache fallback error:', cacheErr);
      }

      if (errMsg.includes('کلید API') || errMsg.includes('No ElevenLabs')) {
        return res.status(400).json({ 
          message: "کلید API ایلون‌لبز تنظیم نشده. لطفاً از تنظیمات برنامه کلید ELEVENLABS_API_KEY را وارد کنید.",
          engine: 'elevenlabs',
          needsApiKey: true
        });
      }
      res.status(500).json({ message: "خطا در تولید صدا با ElevenLabs: " + errMsg.substring(0, 100) });
    }
  });

  app.post("/api/tts/ssml", async (req, res) => {
    try {
      const { scriptType, params, voice, emotion } = req.body;
      
      const { CALL_SCRIPTS_TEXT } = await import('./ssml-generator');
      const { injectSimpleAudioTag, generateElevenLabsTTS, ELEVENLABS_MODELS, ELEVENLABS_VOICES } = await import('./elevenlabs-client');
      
      const script = (CALL_SCRIPTS_TEXT as any)[scriptType];
      if (!script) {
        return res.status(400).json({ 
          message: "Invalid script type",
          available: Object.keys(CALL_SCRIPTS_TEXT)
        });
      }

      let text = typeof script.text === 'function' 
        ? script.text(...(params || []))
        : script.text;

      const voiceGender: 'female' | 'male' = voice || 'female';
      const scriptEmotion = emotion || script.emotion || 'formal';

      text = addNaturalProsody(text, scriptEmotion);

      const taggedText = injectSimpleAudioTag(text, scriptEmotion);
      const audioBuffer = await generateElevenLabsTTS(taggedText, voiceGender, ELEVENLABS_MODELS.expressive);
      const voiceName = ELEVENLABS_VOICES[voiceGender]?.name || 'ElevenLabs';
      
      res.json({ 
        audio: audioBuffer.toString('base64'),
        format: 'mp3',
        scriptType,
        voice: voiceName,
        emotion: scriptEmotion,
        engine: 'elevenlabs',
        taggedText: taggedText.substring(0, 200),
      });
      
    } catch (error) {
      console.error("[Script TTS] Error:", error);
      const errMsg = (error as Error).message || '';
      if (errMsg.includes('کلید API') || errMsg.includes('No ElevenLabs')) {
        return res.status(400).json({ 
          message: "کلید API ایلون‌لبز تنظیم نشده.",
          engine: 'elevenlabs',
          needsApiKey: true
        });
      }
      res.status(500).json({ message: "خطا در تولید صدای اسکریپت: " + errMsg.substring(0, 100) });
    }
  });

  // Get available TTS scripts and voices
  app.get("/api/tts/scripts", async (_req, res) => {
    try {
      const { CALL_SCRIPTS_TEXT, VOICES, EMOTION_PROSODY } = await import('./ssml-generator');
      
      const scriptsInfo = Object.entries(CALL_SCRIPTS_TEXT).map(([key, script]) => ({
        id: key,
        emotion: script.emotion,
        description: script.description
      }));
      
      res.json({
        scripts: scriptsInfo,
        voices: VOICES,
        emotions: Object.keys(EMOTION_PROSODY)
      });
    } catch (error) {
      console.error("Error fetching TTS scripts:", error);
      res.status(500).json({ message: "Failed to fetch TTS scripts" });
    }
  });

  app.get("/api/tts/voices", async (_req, res) => {
    const BUILTIN_VOICES = [
      { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice', category: 'premade', gender: 'female', age: 'middle_aged', accent: 'British', description: 'Clear, Engaging, Expressive', previewUrl: null, useCase: 'narration' },
      { id: 'pqHfZKP75CvOlQylNhV4', name: 'Bill', category: 'premade', gender: 'male', age: 'middle_aged', accent: 'American', description: 'Wise, Mature, Calm', previewUrl: null, useCase: 'narration' },
      { id: '9BWtsMINqrJLrRacOk9x', name: 'Aria', category: 'premade', gender: 'female', age: 'young', accent: 'American', description: 'Warm, Expressive, Confident', previewUrl: null, useCase: 'social_media' },
      { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', category: 'premade', gender: 'female', age: 'young', accent: 'American', description: 'Soft, Warm, Friendly', previewUrl: null, useCase: 'narration' },
      { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura', category: 'premade', gender: 'female', age: 'young', accent: 'American', description: 'Calm, Clear, Upbeat', previewUrl: null, useCase: 'social_media' },
      { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', category: 'premade', gender: 'male', age: 'middle_aged', accent: 'Australian', description: 'Natural, Conversational, Warm', previewUrl: null, useCase: 'conversational' },
      { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', category: 'premade', gender: 'male', age: 'middle_aged', accent: 'British', description: 'Warm, Narrating, Confident', previewUrl: null, useCase: 'narration' },
      { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', category: 'premade', gender: 'male', age: 'young', accent: 'American', description: 'Articulate, Confident, Versatile', previewUrl: null, useCase: 'narration' },
      { id: 'XB0fDUnXU5powFXDhCwa', name: 'Charlotte', category: 'premade', gender: 'female', age: 'young', accent: 'Swedish', description: 'Seductive, Calm, Gentle', previewUrl: null, useCase: 'characters' },
      { id: 'bIHbv24MWmeRgasZH58o', name: 'Will', category: 'premade', gender: 'male', age: 'young', accent: 'American', description: 'Friendly, Warm, Inviting', previewUrl: null, useCase: 'social_media' },
      { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', category: 'premade', gender: 'female', age: 'young', accent: 'American', description: 'Expressive, Melodic, Young', previewUrl: null, useCase: 'conversational' },
      { id: 'cjVigY5qzO86Huf0OWal', name: 'Eric', category: 'premade', gender: 'male', age: 'middle_aged', accent: 'American', description: 'Friendly, Professional, Warm', previewUrl: null, useCase: 'conversational' },
      { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian', category: 'premade', gender: 'male', age: 'middle_aged', accent: 'American', description: 'Deep, Narrating, Trustworthy', previewUrl: null, useCase: 'narration' },
      { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel', category: 'premade', gender: 'male', age: 'middle_aged', accent: 'British', description: 'Deep, Confident, Authoritative', previewUrl: null, useCase: 'news' },
      { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily', category: 'premade', gender: 'female', age: 'middle_aged', accent: 'British', description: 'Warm, Soothing, Nurturing', previewUrl: null, useCase: 'narration' },
      { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda', category: 'premade', gender: 'female', age: 'middle_aged', accent: 'American', description: 'Warm, Friendly, Versatile', previewUrl: null, useCase: 'narration' },
      { id: 'N2lVS1w4EtoT3dr4eOWO', name: 'Callum', category: 'premade', gender: 'male', age: 'middle_aged', accent: 'Transatlantic', description: 'Intense, Hoarse, Masculine', previewUrl: null, useCase: 'characters' },
      { id: 'SAz9YHcvj6GT2YYXdXww', name: 'River', category: 'premade', gender: 'female', age: 'young', accent: 'American', description: 'Confident, Smooth, Rich', previewUrl: null, useCase: 'narration' },
    ];
    
    try {
      const { getElevenLabsApiKey } = await import('./elevenlabs-client');
      const apiKey = await getElevenLabsApiKey();
      
      const response = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: {
          'xi-api-key': apiKey,
          'Accept': 'application/json',
        },
      });
      
      if (!response.ok) {
        console.log(`[TTS Voices] API returned ${response.status}, using built-in voice list`);
        return res.json({ voices: BUILTIN_VOICES, total: BUILTIN_VOICES.length, source: 'builtin' });
      }
      
      const data = await response.json();
      const voices = (data.voices || []).map((v: any) => ({
        id: v.voice_id,
        name: v.name,
        category: v.category || 'unknown',
        gender: v.labels?.gender || 'unknown',
        age: v.labels?.age || 'unknown',
        accent: v.labels?.accent || 'unknown',
        description: v.labels?.description || v.description || '',
        previewUrl: v.preview_url || null,
        useCase: v.labels?.use_case || 'general',
      }));
      
      res.json({ voices, total: voices.length, source: 'api' });
    } catch (error) {
      console.log("[TTS Voices] Using built-in voice list");
      res.json({ voices: BUILTIN_VOICES, total: BUILTIN_VOICES.length, source: 'builtin' });
    }
  });

  app.get("/api/tts/status", async (_req, res) => {
    try {
      const { getElevenLabsApiKey, ELEVENLABS_VOICES, ELEVENLABS_MODELS } = await import('./elevenlabs-client');
      
      let elevenLabsAvailable = false;
      let elevenLabsError: string | undefined;
      
      try {
        const apiKey = await getElevenLabsApiKey();
        if (apiKey && apiKey.length > 10) {
          elevenLabsAvailable = true;
        }
      } catch (err) {
        elevenLabsError = (err as Error).message.substring(0, 100);
      }

      const { getCacheStats, getOfflineStatus } = await import('./tts-learning-engine');
      const cacheStats = getCacheStats();
      const offlineStatus = getOfflineStatus();

      res.json({
        elevenlabs: { 
          available: elevenLabsAvailable, 
          ...(elevenLabsError && { error: elevenLabsError }),
          voices: ELEVENLABS_VOICES,
          models: ELEVENLABS_MODELS,
          language: 'fa',
          features: ['emotional_tags', 'persian_voice', 'v3_expressive', 'ai_emotion_analysis']
        },
        offlineEngine: {
          ...offlineStatus,
          stats: cacheStats,
        },
        primary: 'elevenlabs',
        ...(!elevenLabsAvailable && { hint: 'کلید ELEVENLABS_API_KEY تنظیم نشده. لطفاً از تنظیمات برنامه وارد کنید.' }),
      });
    } catch (error) {
      res.json({
        elevenlabs: { available: false },
        primary: 'elevenlabs',
        hint: 'کلید ELEVENLABS_API_KEY تنظیم نشده.',
      });
    }
  });

  // A/B Test voice selection
  app.post("/api/tts/ab-test", async (req, res) => {
    try {
      const { callCount } = req.body;
      const { selectVoiceForABTest, getVoiceConfig } = await import('./ssml-generator');
      
      const selectedVoice = selectVoiceForABTest(callCount || 1);
      const voiceConfig = getVoiceConfig(selectedVoice);
      
      res.json({
        callCount,
        selectedVoice,
        voiceConfig,
        nextCallVoice: selectVoiceForABTest((callCount || 1) + 1)
      });
    } catch (error) {
      console.error("A/B Test Error:", error);
      res.status(500).json({ message: "Failed to get A/B test voice" });
    }
  });

  // === Training Presets ===
  app.get(api.trainingPresets.list.path, async (req, res) => {
    const presets = await storage.getTrainingPresets();
    res.json(presets);
  });

  app.post(api.trainingPresets.create.path, async (req, res) => {
    try {
      const input = api.trainingPresets.create.input.parse(req.body);
      const preset = await storage.createTrainingPreset(input);
      res.status(201).json(preset);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.trainingPresets.delete.path, async (req, res) => {
    await storage.deleteTrainingPreset(Number(req.params.id));
    res.json({ success: true });
  });

  // === Training Chat (Practice Mode) ===
  app.post('/api/training/chat', async (req, res) => {
    try {
      const { message, context, dialectNotes, styleNotes, sampleCustomerName, sampleDebtAmount, corrections } = req.body;
      const { detectGoodbyeIntent, detectHangupIntent, conversationalRules } = await import('./negotiation-engine');
      
      // Detect goodbye/hangup in training mode too
      const isGoodbyeIntent = detectGoodbyeIntent(message || '');
      const isHangupIntent = detectHangupIntent(message || '');
      
      // Format the sample debt amount naturally (e.g., "5 میلیون تومان")
      const debtDisplay = sampleDebtAmount || '۵ میلیون تومان';
      
      // Build pronunciation corrections from current session
      let correctionsText = '';
      if (corrections && corrections.length > 0) {
        correctionsText = '\n\n[⚠️ تصحیحات تلفظ اپراتور - اجباری]\n';
        corrections.forEach((c: { wrong: string; correct: string }) => {
          correctionsText += `- ❌ هرگز نگو: "${c.wrong}" → ✅ فقط بگو: "${c.correct}"\n`;
        });
      }
      
      // Load ALL saved training corrections from database
      let savedCorrectionsText = '';
      try {
        const savedCorrections = await storage.getActiveCorrections();
        if (savedCorrections && savedCorrections.length > 0) {
          savedCorrectionsText = '\n\n[⚠️ اصلاحات یادگرفته‌شده از جلسات قبلی - اجباری]\n';
          const pronFixes = savedCorrections.filter(c => c.correctionType === "pronunciation");
          const structFixes = savedCorrections.filter(c => c.correctionType === "structure");
          if (pronFixes.length > 0) {
            savedCorrectionsText += 'تلفظ:\n';
            for (const fix of pronFixes) {
              savedCorrectionsText += `- ❌ "${fix.originalWord}" → ✅ "${fix.correctedWord}"\n`;
            }
          }
          if (structFixes.length > 0) {
            savedCorrectionsText += 'ساختار:\n';
            for (const fix of structFixes) {
              savedCorrectionsText += `- ❌ "${fix.originalPhrase}" → ✅ "${fix.correctedPhrase}"\n`;
            }
          }
          savedCorrectionsText += 'این اصلاحات اجباری هستند - فقط شکل صحیح رو استفاده کن.\n';
        }
      } catch (err) {
        console.error("Error loading saved corrections for training:", err);
      }
      
      // Build training-specific prompt with natural speech patterns
      const trainingPrompt = `دنو از بانک شهر. تمرین آموزشی. به هر پیام مشتری پاسخ بده.
مشتری: ${sampleCustomerName || 'آقای تست'} | بدهی: ${debtDisplay}
${dialectNotes ? `لهجه: ${dialectNotes}` : 'تهرانی محاوره‌ای'}
${styleNotes ? `سبک: ${styleNotes}` : 'صمیمی و حرفه‌ای'}
${correctionsText}${savedCorrectionsText}

[گفتار طبیعی]
${conversationalRules}
فیلر: گاهی "ببینید..." یا "راستش..." (نه همیشه)
نمونه: "ببینید... می‌خوام یه پیشنهاد خوب برای حساب‌تون بدم"

[قواعد مهم]
- کوتاه (۱-۲ جمله)، تهرانی (نه افغانی)
- حتماً به هر پیام مشتری واکنش نشون بده - هیچ پیامی بی‌جواب نمونه
- اگه مشتری "بله" یا "خب" یا "چی شده" گفت، ادامه بده و توضیح بده
- اگه مشتری سوال پرسید، جواب بده
- اصلاحات تلفظ و ساختار رو دقیقاً رعایت کن - هیچ‌وقت شکل غلط رو استفاده نکن${isGoodbyeIntent ? '\nمشتری خداحافظی می‌کنه. callEndType: goodbye' : ''}${isHangupIntent ? '\nمشتری قطع کرده. callEndType: hangup' : ''}
JSON: {"response":"...","callEndType":null|"goodbye"|"hangup"}`;

      const aiMessages = [
        { role: "system" as const, content: trainingPrompt },
        ...(context || []),
        { role: "user" as const, content: message }
      ];

      // Use ChatGPT for high-quality responses (with Groq fallback)
      const responseContent = await getFastCompletion(aiMessages, true, 300);
      
      let result;
      try {
        result = JSON.parse(responseContent);
      } catch {
        // If JSON parsing fails, extract text or generate contextual response
        const cleanedResponse = responseContent.replace(/[{}"\n]/g, '').trim();
        if (cleanedResponse && cleanedResponse.length > 10) {
          result = { response: cleanedResponse, callEndType: null };
        } else {
          // Fallback never first message in training mode
          const { response, followUp } = generateContextualResponse("neutral", undefined, undefined, false);
          result = { response: response + " " + followUp, callEndType: null };
        }
      }
      
      // Ensure response is never empty
      if (!result.response || result.response.trim() === '') {
        // Empty fallback is never first message
        const { response, followUp } = generateContextualResponse("neutral", undefined, undefined, false);
        result.response = response + " " + followUp;
      }
      
      res.json(result);

    } catch (error) {
      console.error("Training Chat Error:", error);
      // Return contextual fallback response - error fallback is never first message
      const { response, followUp } = generateContextualResponse("neutral", undefined, undefined, false);
      res.json({ 
        response: response + " " + followUp,
        callEndType: null 
      });
    }
  });

  // === STEP-BY-STEP TRAINING SYSTEM ===
  // سیستم آموزش گام به گام - هر جمله یکی یکی با اصلاح تلفظ و ساختار
  
  // مراحل مکالمه وصول بدهی
  const TRAINING_STAGES = [
    { stage: "opening", name: "شروع مکالمه", prompt: "سلام و معرفی خودت به عنوان دنو از بانک شهر" },
    { stage: "identity", name: "تایید هویت", prompt: "از مشتری بخواه هویتش رو تایید کنه" },
    { stage: "empathy", name: "همدلی", prompt: "با مشتری همدلی کن و نشون بده که شرایطش رو درک می‌کنی" },
    { stage: "debt_mention", name: "اعلام بدهی", prompt: "مبلغ بدهی رو به صورت مشخص اعلام کن" },
    { stage: "listen", name: "گوش دادن", prompt: "به توضیحات مشتری گوش بده و سوال بپرس" },
    { stage: "proposal", name: "پیشنهاد", prompt: "یه پیشنهاد مشخص بده - مثلاً قسط‌بندی یا تخفیف" },
    { stage: "negotiation", name: "مذاکره", prompt: "با مشتری مذاکره کن و به نگرانی‌هاش پاسخ بده" },
    { stage: "commitment", name: "تعهدگیری", prompt: "تاریخ و مبلغ مشخص پرداخت رو از مشتری بگیر" },
    { stage: "confirmation", name: "تایید نهایی", prompt: "تعهد رو خلاصه کن و تایید بگیر" },
    { stage: "closing", name: "خداحافظی", prompt: "با احترام خداحافظی کن و تشکر کن" },
  ];
  
  // دریافت لیست جلسات آموزشی
  app.get('/api/training-sessions', async (req, res) => {
    try {
      const sessions = await storage.getTrainingSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Get Training Sessions Error:", error);
      res.status(500).json({ message: "خطا در دریافت جلسات" });
    }
  });
  
  // ایجاد جلسه آموزشی جدید
  app.post('/api/training-sessions', async (req, res) => {
    try {
      const { customerName, debtAmount, dialect, scenario } = req.body;
      const session = await storage.createTrainingSession({
        customerName: customerName || "آقای احمدی",
        debtAmount: debtAmount || "۵ میلیون تومان",
        dialect: dialect || "tehrani",
        scenario: scenario || "debt_collection",
        totalSentences: TRAINING_STAGES.length,
      });
      res.status(201).json(session);
    } catch (error) {
      console.error("Create Training Session Error:", error);
      res.status(500).json({ message: "خطا در ایجاد جلسه" });
    }
  });
  
  // دریافت جلسه آموزشی
  app.get('/api/training-sessions/:id', async (req, res) => {
    try {
      const session = await storage.getTrainingSession(Number(req.params.id));
      if (!session) {
        return res.status(404).json({ message: "جلسه پیدا نشد" });
      }
      const turns = await storage.getTrainingTurns(session.id);
      res.json({ session, turns, stages: TRAINING_STAGES });
    } catch (error) {
      console.error("Get Training Session Error:", error);
      res.status(500).json({ message: "خطا در دریافت جلسه" });
    }
  });
  
  // دریافت جمله بعدی برای آموزش
  app.get('/api/training-sessions/:id/next', async (req, res) => {
    try {
      const session = await storage.getTrainingSession(Number(req.params.id));
      if (!session) {
        return res.status(404).json({ message: "جلسه پیدا نشد" });
      }
      
      const currentStage = session.currentStage || 0;
      if (currentStage >= TRAINING_STAGES.length) {
        return res.json({ 
          completed: true, 
          message: "آموزش تکمیل شد!",
          session 
        });
      }
      
      const stageInfo = TRAINING_STAGES[currentStage];
      
      // دریافت اصلاحات قبلی برای اعمال در تولید
      const corrections = await storage.getActiveCorrections();
      const pronunciationCorrections = corrections
        .filter(c => c.correctionType === "pronunciation")
        .map(c => ({ original: c.originalWord, corrected: c.correctedWord }));
      const structureCorrections = corrections
        .filter(c => c.correctionType === "structure")
        .map(c => ({ original: c.originalPhrase, corrected: c.correctedPhrase }));
      
      // ساخت پرامپت با در نظر گرفتن اصلاحات
      let correctionsPrompt = "";
      if (pronunciationCorrections.length > 0 || structureCorrections.length > 0) {
        correctionsPrompt += "\n\n[⚠️ اصلاحات اجباری اپراتور - حتماً رعایت کن]\n";
        if (pronunciationCorrections.length > 0) {
          correctionsPrompt += "تلفظ:\n";
          pronunciationCorrections.forEach(c => {
            correctionsPrompt += `- ❌ هرگز نگو: "${c.original}" → ✅ بگو: "${c.corrected}"\n`;
          });
        }
        if (structureCorrections.length > 0) {
          correctionsPrompt += "ساختار:\n";
          structureCorrections.forEach(c => {
            correctionsPrompt += `- ❌ نگو: "${c.original}" → ✅ بگو: "${c.corrected}"\n`;
          });
        }
        correctionsPrompt += "فقط شکل صحیح رو استفاده کن.\n";
      }
      
      const aiPrompt = `تو دنو هستی از بانک شهر. یه جمله بساز برای مرحله "${stageInfo.name}".
مشتری: ${session.customerName} | بدهی: ${session.debtAmount}
لهجه: تهرانی محاوره‌ای (نه افغانی)
${correctionsPrompt}

دستور: ${stageInfo.prompt}

قواعد:
- فقط یک جمله کوتاه بگو (۱ تا ۲ جمله)
- تهرانی و صمیمی باش
- مبلغ بدهی رو مشخص بگو
- از کلمات افغانی استفاده نکن
- اصلاحات تلفظ و ساختار رو دقیقاً رعایت کن

فقط متن جمله رو برگردون، بدون JSON یا توضیح اضافه.`;

      const aiMessages = [
        { role: "system" as const, content: aiPrompt },
        { role: "user" as const, content: `جمله مرحله ${stageInfo.name} رو بساز` }
      ];
      
      const aiSentence = await getFastCompletion(aiMessages, false, 150);
      const cleanSentence = aiSentence.replace(/["\n]/g, '').trim();
      
      // ذخیره نوبت
      const turn = await storage.createTrainingTurn({
        sessionId: session.id,
        turnIndex: currentStage,
        stage: stageInfo.stage,
        aiSentence: cleanSentence,
        aiSentenceOriginal: cleanSentence,
      });
      
      res.json({
        turn,
        stageInfo,
        currentStage,
        totalStages: TRAINING_STAGES.length,
        progress: Math.round((currentStage / TRAINING_STAGES.length) * 100),
      });
    } catch (error) {
      console.error("Get Next Training Sentence Error:", error);
      res.status(500).json({ message: "خطا در تولید جمله" });
    }
  });
  
  // ارسال بازخورد و اصلاح جمله
  app.post('/api/training-sessions/:id/feedback', async (req, res) => {
    try {
      const { turnId, feedback, correctedSentence, pronunciationCorrections, structureCorrections, approved, retry } = req.body;
      
      const session = await storage.getTrainingSession(Number(req.params.id));
      if (!session) {
        return res.status(404).json({ message: "جلسه پیدا نشد" });
      }
      
      const turn = await storage.getTrainingTurn(turnId);
      if (!turn) {
        return res.status(404).json({ message: "نوبت پیدا نشد" });
      }
      
      // ذخیره اصلاحات تلفظ
      if (pronunciationCorrections && pronunciationCorrections.length > 0) {
        for (const pc of pronunciationCorrections) {
          await storage.createTrainingCorrection({
            sessionId: session.id,
            turnId: turn.id,
            correctionType: "pronunciation",
            originalWord: pc.original,
            correctedWord: pc.corrected,
            phoneticHint: pc.hint,
            category: "dialect",
            priority: 70,
          });
        }
        await storage.updateTrainingSession(session.id, {
          pronunciationCorrections: (session.pronunciationCorrections || 0) + pronunciationCorrections.length,
        });
      }
      
      // ذخیره اصلاحات ساختار
      if (structureCorrections && structureCorrections.length > 0) {
        for (const sc of structureCorrections) {
          await storage.createTrainingCorrection({
            sessionId: session.id,
            turnId: turn.id,
            correctionType: "structure",
            originalPhrase: sc.original,
            correctedPhrase: sc.corrected,
            correctionReason: sc.reason,
            category: sc.category || "directness",
            priority: 60,
          });
        }
        await storage.updateTrainingSession(session.id, {
          structureCorrections: (session.structureCorrections || 0) + structureCorrections.length,
        });
      }
      
      // آپدیت نوبت
      await storage.updateTrainingTurn(turn.id, {
        operatorFeedback: feedback,
        correctedSentence: correctedSentence || turn.aiSentence,
        isApproved: approved || false,
        needsRetry: retry || false,
        retryCount: retry ? (turn.retryCount || 0) + 1 : turn.retryCount,
      });
      
      // اگه تایید شد، به مرحله بعد برو
      if (approved) {
        const newStage = (session.currentStage || 0) + 1;
        const newCompleted = (session.completedSentences || 0) + 1;
        const progress = Math.round((newCompleted / (session.totalSentences || 10)) * 100);
        
        await storage.updateTrainingSession(session.id, {
          currentStage: newStage,
          completedSentences: newCompleted,
          learningProgress: progress,
          status: newStage >= TRAINING_STAGES.length ? "completed" : "active",
        });
        
        res.json({ 
          success: true, 
          nextStage: newStage,
          progress,
          message: newStage >= TRAINING_STAGES.length ? "آموزش تکمیل شد!" : "به مرحله بعد رفت" 
        });
      } else if (retry) {
        res.json({ 
          success: true, 
          retry: true,
          message: "جمله دوباره تولید می‌شود..." 
        });
      } else {
        res.json({ 
          success: true, 
          message: "بازخورد ذخیره شد" 
        });
      }
    } catch (error) {
      console.error("Training Feedback Error:", error);
      res.status(500).json({ message: "خطا در ذخیره بازخورد" });
    }
  });
  
  // تولید مجدد جمله با اعمال اصلاحات
  app.post('/api/training-sessions/:id/regenerate', async (req, res) => {
    try {
      const { turnId } = req.body;
      
      const session = await storage.getTrainingSession(Number(req.params.id));
      if (!session) {
        return res.status(404).json({ message: "جلسه پیدا نشد" });
      }
      
      const turn = await storage.getTrainingTurn(turnId);
      if (!turn) {
        return res.status(404).json({ message: "نوبت پیدا نشد" });
      }
      
      const currentStage = turn.turnIndex;
      const stageInfo = TRAINING_STAGES[currentStage];
      
      // دریافت همه اصلاحات (از این جلسه و قبلی‌ها)
      const allCorrections = await storage.getActiveCorrections();
      const sessionCorrections = await storage.getTrainingCorrections(session.id);
      const corrections = [...allCorrections, ...sessionCorrections];
      
      let correctionsPrompt = "\n\n[⚠️ اصلاحات اجباری - دقیقاً رعایت کن]\n";
      corrections.forEach(c => {
        if (c.correctionType === "pronunciation") {
          correctionsPrompt += `- ❌ هرگز نگو: "${c.originalWord}" → ✅ بگو: "${c.correctedWord}"\n`;
        } else if (c.correctionType === "structure") {
          correctionsPrompt += `- ❌ نگو: "${c.originalPhrase}" → ✅ بگو: "${c.correctedPhrase}"\n`;
        }
      });
      correctionsPrompt += `این اصلاحات اجباری هستند. فقط شکل صحیح رو استفاده کن.\n`;
      
      const aiPrompt = `تو دنو هستی از بانک شهر. جمله قبلی اصلاح شد. یه جمله جدید بساز که اصلاحات اپراتور رو دقیقاً رعایت کنه.
مشتری: ${session.customerName} | بدهی: ${session.debtAmount}
لهجه: تهرانی محاوره‌ای
${correctionsPrompt}

دستور: ${stageInfo.prompt}

جمله قبلی که اشکال داشت: "${turn.aiSentence}"
${turn.operatorFeedback ? `بازخورد اپراتور: ${turn.operatorFeedback}` : ""}
${turn.correctedSentence ? `نسخه اصلاح شده: ${turn.correctedSentence}` : ""}

قواعد:
- از اصلاحات یاد بگیر و جمله بهتری بساز
- فقط یک جمله کوتاه
- تهرانی و صمیمی

فقط متن جمله رو برگردون.`;

      const aiMessages = [
        { role: "system" as const, content: aiPrompt },
        { role: "user" as const, content: `جمله اصلاح شده برای مرحله ${stageInfo.name}` }
      ];
      
      const newSentence = await getFastCompletion(aiMessages, false, 150);
      const cleanSentence = newSentence.replace(/["\n]/g, '').trim();
      
      // آپدیت نوبت با جمله جدید
      await storage.updateTrainingTurn(turn.id, {
        aiSentence: cleanSentence,
        needsRetry: false,
        retryCount: (turn.retryCount || 0) + 1,
      });
      
      res.json({
        turn: { ...turn, aiSentence: cleanSentence },
        stageInfo,
        message: "جمله با اعمال اصلاحات تولید شد",
      });
    } catch (error) {
      console.error("Regenerate Training Sentence Error:", error);
      res.status(500).json({ message: "خطا در تولید مجدد جمله" });
    }
  });
  
  // دریافت اصلاحات یادگرفته شده
  app.get('/api/training-corrections', async (req, res) => {
    try {
      const sessionId = req.query.sessionId ? Number(req.query.sessionId) : undefined;
      const corrections = await storage.getTrainingCorrections(sessionId);
      res.json(corrections);
    } catch (error) {
      console.error("Get Training Corrections Error:", error);
      res.status(500).json({ message: "خطا در دریافت اصلاحات" });
    }
  });

  // Save teaching corrections from operator teaching mode (pronunciation training)
  app.post('/api/training-corrections/teach', async (req, res) => {
    try {
      const { aiVersion, operatorVersion, corrections } = req.body;
      
      let savedCount = 0;
      const existingCorrections = await storage.getActiveCorrections();
      
      // Save individual word/phrase corrections if provided
      if (corrections && Array.isArray(corrections)) {
        for (const correction of corrections) {
          if (!correction.original || !correction.corrected) continue;
          if (correction.original === correction.corrected) continue;
          
          const alreadyExists = existingCorrections.some(
            c => c.originalWord === correction.original || c.originalPhrase === correction.original
          );
          
          if (alreadyExists) continue;
          
          const corrType = correction.type || "pronunciation";
          await storage.createTrainingCorrection({
            correctionType: corrType,
            originalWord: corrType === "pronunciation" ? correction.original : null,
            correctedWord: corrType === "pronunciation" ? correction.corrected : null,
            originalPhrase: corrType !== "pronunciation" ? correction.original : null,
            correctedPhrase: corrType !== "pronunciation" ? correction.corrected : null,
            phoneticHint: correction.hint || null,
            correctionReason: correction.reason || "آموزش اپراتور",
            category: "operator_teaching",
            priority: 90,
            applyToFuture: true,
          });
          savedCount++;
        }
      }
      
      // Always save the full sentence pair as a structure correction if both versions differ
      if (aiVersion && operatorVersion && aiVersion.trim() !== operatorVersion.trim()) {
        const sentenceExists = existingCorrections.some(
          c => c.originalPhrase === aiVersion
        );
        
        if (!sentenceExists) {
          await storage.createTrainingCorrection({
            correctionType: "structure",
            originalPhrase: aiVersion,
            correctedPhrase: operatorVersion,
            correctionReason: "آموزش جمله کامل توسط اپراتور",
            category: "operator_teaching",
            priority: 85,
            applyToFuture: true,
          });
          savedCount++;
        }
      }
      
      console.log(`[TEACH] Saved ${savedCount} corrections from operator teaching`);
      res.json({ 
        success: true, 
        savedCount,
        message: savedCount > 0 ? `${savedCount} اصلاح ذخیره و اعمال شد` : "آموزش ثبت شد"
      });
    } catch (error) {
      console.error("Save Teaching Corrections Error:", error);
      res.status(500).json({ message: "خطا در ذخیره آموزش" });
    }
  });

  // === Payment Promises ===
  app.get(api.paymentPromises.list.path, async (req, res) => {
    const promises = await storage.getPaymentPromises(Number(req.params.id));
    res.json(promises);
  });

  app.post(api.paymentPromises.create.path, async (req, res) => {
    try {
      const input = api.paymentPromises.create.input.parse(req.body);
      const promise = await storage.createPaymentPromise(input);
      res.status(201).json(promise);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.patch(api.paymentPromises.updateStatus.path, async (req, res) => {
    try {
      const { status, actualAmount, actualPaymentDate } = api.paymentPromises.updateStatus.input.parse(req.body);
      const promise = await storage.updatePaymentPromiseStatus(
        Number(req.params.id),
        status,
        actualAmount,
        actualPaymentDate ? new Date(actualPaymentDate) : undefined
      );
      res.json(promise);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // === Conversation Analyses ===
  app.get(api.conversationAnalyses.list.path, async (req, res) => {
    const analyses = await storage.getConversationAnalyses(Number(req.params.id));
    res.json(analyses);
  });

  // === Customer Profile Update ===
  app.patch(api.customerProfile.update.path, async (req, res) => {
    try {
      const input = api.customerProfile.update.input.parse(req.body);
      const updates: any = { ...input };
      
      // Convert date strings to Date objects
      if (input.loanDueDate) updates.loanDueDate = new Date(input.loanDueDate);
      if (input.nextInstallmentDate) updates.nextInstallmentDate = new Date(input.nextInstallmentDate);
      
      const customer = await storage.updateCustomerProfile(Number(req.params.id), updates);
      if (!customer) {
        return res.status(404).json({ message: 'Customer not found' });
      }
      res.json(customer);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // === Customer Suggestion based on Banking Regulations ===
  app.get("/api/customers/:id/suggestion", async (req, res) => {
    try {
      const customer = await storage.getCustomer(Number(req.params.id));
      if (!customer) {
        return res.status(404).json({ message: 'Customer not found' });
      }
      
      const { getCustomerSuggestion, bankingRegulations } = await import('./negotiation-engine');
      
      const debtAmountNum = parseFloat(customer.debtAmount?.replace(/[^\d.]/g, '') || '0');
      const overdueInstallments = customer.overdueInstallments || 0;
      
      // Calculate delay days: prefer actual dates, fallback to overdue installments
      let delayDays = 0;
      if (customer.loanDueDate) {
        const dueDate = new Date(customer.loanDueDate);
        const today = new Date();
        delayDays = Math.max(0, Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
      } else if (customer.nextInstallmentDate) {
        const nextDate = new Date(customer.nextInstallmentDate);
        const today = new Date();
        if (today > nextDate) {
          delayDays = Math.floor((today.getTime() - nextDate.getTime()) / (1000 * 60 * 60 * 24));
        }
      } else {
        delayDays = overdueInstallments * 30; // Fallback estimate
      }
      
      const suggestion = getCustomerSuggestion(
        debtAmountNum,
        delayDays,
        customer.riskScore || 0,
        customer.cooperationLevel || 50
      );
      
      res.json({
        customer: {
          id: customer.id,
          name: customer.name,
          debtAmount: customer.debtAmount,
          overdueInstallments,
          riskScore: customer.riskScore,
          cooperationLevel: customer.cooperationLevel,
          currentTone: customer.conversationTone
        },
        analysis: {
          debtClassification: suggestion.classification,
          urgencyLevel: suggestion.urgency,
          suggestedTone: suggestion.suggestedTone,
          negotiationScript: suggestion.negotiationScript
        },
        restrictions: suggestion.restrictions,
        solutions: suggestion.solutions,
        legalPoints: bankingRegulations.negotiationLegalPoints
      });
    } catch (err) {
      console.error('Error getting customer suggestion:', err);
      res.status(500).json({ message: 'Failed to get customer suggestion' });
    }
  });

  // === AI Conversation Analysis ===
  app.post(api.aiAnalysis.analyzeConversation.path, async (req, res) => {
    try {
      const { callLogId } = api.aiAnalysis.analyzeConversation.input.parse(req.body);
      const customerId = Number(req.params.id);
      
      const customer = await storage.getCustomer(customerId);
      if (!customer) {
        return res.status(404).json({ message: 'Customer not found' });
      }
      
      const callLogs = await storage.getCallLogs(customerId);
      const targetLog = callLogs.find(l => l.id === callLogId);
      if (!targetLog) {
        return res.status(404).json({ message: 'Call log not found' });
      }

      const transcript = targetLog.transcript || '';
      
      // Step 1: Keyword-based analysis (fast, reliable)
      const keywords = detectKeywords(transcript);
      const calculatedPaymentIntent = calculatePaymentIntent(keywords);
      const nextCallTiming = suggestNextCallTiming(keywords, calculatedPaymentIntent);
      const toneRecommendation = suggestConversationTone(keywords, calculatedPaymentIntent, customer.conversationTone || "friendly");
      
      // Step 2: Determine sentiment from keywords
      let overallSentiment = "neutral";
      let sentimentScore = 0;
      if (keywords.angryCount > 0) {
        overallSentiment = "hostile";
        sentimentScore = -50 - (keywords.angryCount * 10);
      } else if (keywords.negativeCount > keywords.positiveCount) {
        overallSentiment = "negative";
        sentimentScore = -20 - (keywords.negativeCount * 5);
      } else if (keywords.positiveCount > keywords.negativeCount) {
        overallSentiment = "positive";
        sentimentScore = 20 + (keywords.positiveCount * 5);
      }
      sentimentScore = Math.max(-100, Math.min(100, sentimentScore));
      
      // Step 3: Determine personality type from behavior
      let personalityType = "negotiator";
      let emotionalState = "calm";
      let communicationStyle = "direct";
      
      if (keywords.angryCount > 0) {
        personalityType = "angry";
        emotionalState = "angry";
      } else if (keywords.excuseCount > 2) {
        personalityType = "avoider";
        emotionalState = "defensive";
      } else if (keywords.excuseCount > 0 && keywords.positiveCount > 0) {
        personalityType = "hardship";
        emotionalState = "stressed";
      } else if (keywords.negativeCount > 2) {
        personalityType = "disputer";
        emotionalState = "defensive";
        communicationStyle = "emotional";
      } else if (keywords.positiveCount > 0) {
        personalityType = "forgetful";
        emotionalState = "cooperative";
      }
      
      // Step 4: Simple AI for summary (smaller prompt, more tokens)
      let aiSummary = "";
      let suggestedNextAction = "";
      let riskAssessment = "";
      
      try {
        const shortPrompt = `مکالمه وصول: "${transcript.substring(0, 500)}"
کلمات منفی: ${keywords.detectedNegative.join(', ')}
کلمات مثبت: ${keywords.detectedPositive.join(', ')}
بهانه‌ها: ${keywords.detectedExcuses.join(', ')}
JSON: {"summary":"خلاصه ۲ جمله","action":"اقدام بعدی","risk":"بالا/متوسط/پایین"}`;

        const messages = [
          { role: "system" as const, content: "تحلیلگر فارسی. فقط JSON برگردان." },
          { role: "user" as const, content: shortPrompt }
        ];

        const responseContent = await getFastCompletion(messages, true, 150);
        const parsed = JSON.parse(responseContent);
        aiSummary = parsed.summary || "";
        suggestedNextAction = parsed.action || "";
        riskAssessment = parsed.risk || "";
      } catch (aiErr) {
        console.error("AI summary failed, using keyword-based:", aiErr);
        // Fallback to keyword-based summary
        if (keywords.angryCount > 0) {
          aiSummary = "مشتری عصبانی و ناراضی. همکاری نمی‌کند.";
          suggestedNextAction = "تماس با فاصله بیشتر و لحن قانونی";
          riskAssessment = "بالا";
        } else if (keywords.negativeCount > keywords.positiveCount) {
          aiSummary = "مشتری مقاومت نشان می‌دهد. نیاز به پیگیری جدی‌تر.";
          suggestedNextAction = "افزایش فشار و یادآوری عواقب";
          riskAssessment = "متوسط";
        } else if (keywords.positiveCount > 0) {
          aiSummary = "مشتری نسبتاً همکار. امکان توافق وجود دارد.";
          suggestedNextAction = "پیگیری سریع برای تثبیت تعهد";
          riskAssessment = "پایین";
        } else {
          aiSummary = "وضعیت نامشخص. نیاز به پیگیری بیشتر.";
          suggestedNextAction = "تماس مجدد با سوالات بیشتر";
          riskAssessment = "متوسط";
        }
      }

      // Calculate next call date
      const nextCallDate = new Date();
      nextCallDate.setDate(nextCallDate.getDate() + nextCallTiming.suggestedDays);

      // Step 5: Behavioral Analysis (DISC, Pain Points, Intent, Sentiment Timeline)
      let behavioralAnalysis: BehavioralAnalysisResult | null = null;
      try {
        // Parse transcript into conversation format
        const conversationMessages: { role: string; content: string }[] = [];
        const lines = transcript.split('\n').filter(l => l.trim());
        for (const line of lines) {
          if (line.includes(':')) {
            const [speaker, ...contentParts] = line.split(':');
            const content = contentParts.join(':').trim();
            const role = speaker.toLowerCase().includes('مشتری') || speaker.toLowerCase().includes('user') ? 'user' : 'assistant';
            if (content) {
              conversationMessages.push({ role, content });
            }
          } else {
            conversationMessages.push({ role: 'user', content: line.trim() });
          }
        }
        
        if (conversationMessages.length > 0) {
          behavioralAnalysis = performFullBehavioralAnalysis(conversationMessages);
          console.log("Behavioral analysis completed:", behavioralAnalysis.disc.type, behavioralAnalysis.painPoints.mainPoint);
        }
      } catch (behavioralErr) {
        console.error("Behavioral analysis failed:", behavioralErr);
      }

      // Save conversation analysis
      const analysis = await storage.createConversationAnalysis({
        customerId,
        callLogId,
        overallSentiment,
        sentimentScore,
        paymentIntentScore: calculatedPaymentIntent,
        intentIndicators: keywords.positiveCount > 0 ? keywords.detectedPositive : [],
        detectedPatterns: [personalityType, emotionalState],
        excusesUsed: keywords.detectedExcuses,
        cooperationIndicators: keywords.detectedPositive,
        positiveKeywords: keywords.detectedPositive,
        negativeKeywords: keywords.detectedNegative,
        commitmentPhrases: keywords.detectedPositive.filter(k => k.includes("قول") || k.includes("حتما")),
        aiSummary,
        suggestedNextAction,
        riskAssessment,
      });

      // Update customer profile with analysis results
      const cooperationLevel = Math.max(0, Math.min(100, 50 + (keywords.positiveCount * 10) - (keywords.negativeCount * 15) - (keywords.angryCount * 20)));
      
      // Merge behavioral analysis into customer profile update
      const behavioralUpdate = behavioralAnalysis ? {
        discPersonality: behavioralAnalysis.disc.type,
        discTraits: behavioralAnalysis.disc.detectedTraits,
        discDescription: behavioralAnalysis.disc.profile.description,
        intentSignals: behavioralAnalysis.intent.signals.map(s => s.signal),
        intentConfidence: behavioralAnalysis.intent.confidence,
        intentRationale: behavioralAnalysis.intent.rationale,
        painPoints: behavioralAnalysis.painPoints.points,
        mainPainPoint: behavioralAnalysis.painPoints.mainPoint,
        painPointSeverity: behavioralAnalysis.painPoints.severity,
        psychNextAction: behavioralAnalysis.psychNextAction,
        persuasionTechnique: behavioralAnalysis.disc.profile.persuasionTechnique,
        negotiationApproach: behavioralAnalysis.disc.profile.negotiationApproach,
      } : {};
      
      const updatedCustomer = await storage.updateCustomerProfile(customerId, {
        personalityType,
        emotionalState,
        communicationStyle,
        paymentIntentScore: behavioralAnalysis ? behavioralAnalysis.intent.score : calculatedPaymentIntent,
        cooperationLevel,
        lastAnalysisSummary: aiSummary,
        suggestedStrategy: behavioralAnalysis ? behavioralAnalysis.psychNextAction : suggestedNextAction,
        keyPhrases: [...keywords.detectedNegative, ...keywords.detectedPositive, ...keywords.detectedExcuses],
        behaviorPatterns: [personalityType, emotionalState, communicationStyle],
        suggestedNextCallDate: nextCallDate,
        suggestedNextCallTime: nextCallTiming.suggestedTime,
        nextCallReasoning: nextCallTiming.reasoning,
        suggestedNextTone: toneRecommendation.suggestedTone,
        toneChangeReason: toneRecommendation.reasoning,
        ...behavioralUpdate,
      });

      res.json({ 
        analysis, 
        updatedCustomer,
        keywordAnalysis: {
          detectedNegative: keywords.detectedNegative,
          detectedPositive: keywords.detectedPositive,
          detectedExcuses: keywords.detectedExcuses,
          detectedAngry: keywords.detectedAngry,
          paymentIntent: calculatedPaymentIntent,
          nextCallTiming,
          toneRecommendation
        },
        behavioralAnalysis: behavioralAnalysis ? {
          disc: {
            type: behavioralAnalysis.disc.type,
            persianName: behavioralAnalysis.disc.profile.persianName,
            traits: behavioralAnalysis.disc.detectedTraits,
            confidence: behavioralAnalysis.disc.confidence,
            communicationTips: behavioralAnalysis.disc.profile.communicationTips
          },
          painPoints: behavioralAnalysis.painPoints,
          intent: behavioralAnalysis.intent,
          sentiment: {
            journey: behavioralAnalysis.sentiment.journey,
            start: behavioralAnalysis.sentiment.start.sentiment,
            end: behavioralAnalysis.sentiment.end.sentiment,
            turningPoints: behavioralAnalysis.sentiment.turningPoints
          },
          agentEval: behavioralAnalysis.agentEval,
          psychNextAction: behavioralAnalysis.psychNextAction
        } : null
      });

    } catch (error) {
      console.error("AI Analysis Error:", error);
      res.status(500).json({ message: "Failed to analyze conversation" });
    }
  });

  // === LEARNING AI SYSTEM ROUTES ===
  
  // Import Coach AI
  const { evaluateCall, updateCustomerLearningProfile, createLearningLog, DEFAULT_SKILLS } = await import('./coach-ai');
  
  // Initialize default AI skills if they don't exist
  const existingSkills = await storage.getAiSkills();
  if (existingSkills.length === 0) {
    for (const skill of DEFAULT_SKILLS) {
      await storage.createAiSkill(skill);
    }
    console.log("Initialized default AI skills");
  }
  
  // GET /api/learning/skills - Get all AI skills with scores
  app.get("/api/learning/skills", async (_req, res) => {
    try {
      const skills = await storage.getAiSkills();
      res.json(skills);
    } catch (error) {
      console.error("Error fetching skills:", error);
      res.status(500).json({ message: "Failed to fetch AI skills" });
    }
  });
  
  // GET /api/learning/stats - Get AI learning dashboard stats
  app.get("/api/learning/stats", async (_req, res) => {
    try {
      const stats = await storage.getAiLearningStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching learning stats:", error);
      res.status(500).json({ message: "Failed to fetch learning stats" });
    }
  });
  
  // GET /api/learning/logs - Get AI learning history
  app.get("/api/learning/logs", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const logs = await storage.getAiLearningLogs(limit);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching learning logs:", error);
      res.status(500).json({ message: "Failed to fetch learning logs" });
    }
  });
  
  // POST /api/learning/evaluate/:callLogId - Evaluate a call using Coach AI
  app.post("/api/learning/evaluate/:callLogId", async (req, res) => {
    try {
      const callLogId = parseInt(req.params.callLogId);
      
      // Get call log by ID
      const callLog = await storage.getCallLogById(callLogId);
      if (!callLog) {
        return res.status(404).json({ message: "Call log not found" });
      }
      
      // Evaluate the call
      const evaluation = await evaluateCall(
        callLogId,
        callLog.customerId,
        callLog.transcript || "",
        callLog.sentiment || "neutral"
      );
      
      // Save evaluation
      const saved = await storage.createCallEvaluation(evaluation);
      
      // Update AI skills based on evaluation
      const avgScore = Math.round(
        ((evaluation.calmingScore || 50) + 
         (evaluation.commitmentScore || 50) + 
         (evaluation.summarizingScore || 50) + 
         (evaluation.excuseHandlingScore || 50) + 
         (evaluation.empathyScore || 50)) / 5
      );
      const successful = avgScore >= 60;
      
      // Update each skill
      if (evaluation.calmingScore) {
        await storage.updateAiSkillScore("calming", evaluation.calmingScore, successful);
      }
      if (evaluation.commitmentScore) {
        await storage.updateAiSkillScore("commitment_getting", evaluation.commitmentScore, successful);
      }
      if (evaluation.summarizingScore) {
        await storage.updateAiSkillScore("summarizing", evaluation.summarizingScore, successful);
      }
      if (evaluation.excuseHandlingScore) {
        await storage.updateAiSkillScore("excuse_handling", evaluation.excuseHandlingScore, successful);
      }
      if (evaluation.empathyScore) {
        await storage.updateAiSkillScore("empathy", evaluation.empathyScore, successful);
      }
      
      // Log the learning
      await storage.createAiLearningLog({
        learningType: "skill_update",
        skillAffected: "all",
        previousValue: "N/A",
        newValue: `Avg: ${avgScore}`,
        changeReason: `تماس شماره ${callLogId} ارزیابی شد`,
        sourceCallId: callLogId,
        sourceType: "coach_evaluation",
        expectedImprovement: successful ? "بهبود عملکرد" : "نیاز به تمرین"
      });
      
      // Update customer learning profile
      const profileUpdate = await updateCustomerLearningProfile(
        callLog.customerId,
        callLog.transcript || "",
        evaluation.callOutcome || "neutral",
        "neutral"
      );
      await storage.upsertCustomerLearningProfile(profileUpdate as any);
      
      res.json({ 
        evaluation: saved, 
        message: "تماس با موفقیت ارزیابی شد" 
      });
    } catch (error) {
      console.error("Error evaluating call:", error);
      res.status(500).json({ message: "Failed to evaluate call" });
    }
  });
  
  // GET /api/learning/evaluations - Get all call evaluations
  app.get("/api/learning/evaluations", async (req, res) => {
    try {
      const customerId = req.query.customerId ? parseInt(req.query.customerId as string) : undefined;
      const evaluations = await storage.getCallEvaluations(customerId);
      res.json(evaluations);
    } catch (error) {
      console.error("Error fetching evaluations:", error);
      res.status(500).json({ message: "Failed to fetch evaluations" });
    }
  });
  
  // GET /api/learning/pending-reviews - Get calls pending human review
  app.get("/api/learning/pending-reviews", async (_req, res) => {
    try {
      const pendingCalls = await storage.getPendingReviewCalls();
      res.json(pendingCalls);
    } catch (error) {
      console.error("Error fetching pending reviews:", error);
      res.status(500).json({ message: "Failed to fetch pending reviews" });
    }
  });
  
  // POST /api/learning/human-review - Submit human review for a call
  app.post("/api/learning/human-review", async (req, res) => {
    try {
      const reviewSchema = z.object({
        callLogId: z.number(),
        overallScore: z.number().min(1).max(5),
        empathyScore: z.number().min(1).max(5).optional(),
        professionalismScore: z.number().min(1).max(5).optional(),
        effectivenessScore: z.number().min(1).max(5).optional(),
        positiveNotes: z.string().optional(),
        improvementNotes: z.string().optional(),
      });
      
      const data = reviewSchema.parse(req.body);
      
      // Get coach evaluation if exists
      const coachEval = await storage.getCallEvaluation(data.callLogId);
      const coachScore = coachEval ? Math.round(
        ((coachEval.calmingScore || 50) + 
         (coachEval.commitmentScore || 50) + 
         (coachEval.summarizingScore || 50) + 
         (coachEval.excuseHandlingScore || 50) + 
         (coachEval.empathyScore || 50)) / 5
      ) : undefined;
      
      // Create human review
      const review = await storage.createHumanReview({
        callLogId: data.callLogId,
        overallScore: data.overallScore,
        empathyScore: data.empathyScore,
        professionalismScore: data.professionalismScore,
        effectivenessScore: data.effectivenessScore,
        coachScoreAtTime: coachScore,
        disagreementNotes: coachScore && Math.abs(coachScore / 20 - data.overallScore) > 1 
          ? `اختلاف نمره: انسان ${data.overallScore}, هوش مصنوعی ${Math.round(coachScore / 20)}` 
          : null,
        positiveNotes: data.positiveNotes,
        improvementNotes: data.improvementNotes,
      });
      
      // Log the learning
      await storage.createAiLearningLog({
        learningType: "human_review",
        skillAffected: "all",
        previousValue: coachScore ? `Coach: ${coachScore}` : "N/A",
        newValue: `Human: ${data.overallScore * 20}`,
        changeReason: `نمره‌دهی انسانی تماس ${data.callLogId}`,
        sourceCallId: data.callLogId,
        sourceType: "human_review",
        expectedImprovement: "تنظیم مدل بر اساس نظر انسان"
      });
      
      res.json({ review, message: "نظر شما ثبت شد" });
    } catch (error) {
      console.error("Error submitting human review:", error);
      res.status(500).json({ message: "Failed to submit review" });
    }
  });
  
  // GET /api/learning/customer-profile/:customerId - Get customer learning profile
  app.get("/api/learning/customer-profile/:customerId", async (req, res) => {
    try {
      const customerId = parseInt(req.params.customerId);
      const profile = await storage.getCustomerLearningProfile(customerId);
      
      if (!profile) {
        return res.status(404).json({ message: "پروفایل یادگیری یافت نشد" });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching customer learning profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // ==================== PERSONA ROUTES ====================
  
  // GET /api/persona - Get current active persona
  app.get("/api/persona", async (_req, res) => {
    const { activePersona, getActivePersona, ANNE_SHIRLEY_PHRASES } = await import('./humanization-config');
    const personaConfig = getActivePersona();
    res.json({ 
      active: activePersona, 
      config: personaConfig,
      available: ["default", "anne_shirley"],
      anneShirleyPhrases: activePersona === "anne_shirley" ? ANNE_SHIRLEY_PHRASES : null
    });
  });
  
  // PUT /api/persona - Switch active persona
  app.put("/api/persona", async (req, res) => {
    const { setActivePersona, getActivePersona } = await import('./humanization-config');
    const schema = z.object({
      persona: z.enum(["default", "anne_shirley"])
    });
    
    try {
      const { persona } = schema.parse(req.body);
      setActivePersona(persona);
      const config = getActivePersona();
      res.json({ 
        active: persona, 
        config,
        message: persona === "anne_shirley" 
          ? "پرسونای آنشرلی فعال شد - سبک گفتار نرم و شاعرانه" 
          : "پرسونای پیش‌فرض (کارشناس بانک) فعال شد"
      });
    } catch (error) {
      console.error("Error switching persona:", error);
      res.status(400).json({ message: "Invalid persona. Available: default, anne_shirley" });
    }
  });

  // ==================== VOICE CONTROL ROUTES ====================
  
  // GET /api/voice/settings - Get current voice control settings
  app.get("/api/voice/settings", async (_req, res) => {
    try {
      let settings = await storage.getVoiceControlSettings();
      
      // Create default settings if none exist
      if (!settings) {
        settings = await storage.upsertVoiceControlSettings({
          speechRate: "1.0",
          pitch: "1.0",
          volume: "1.0",
          angryCustomerRate: "0.85",
          anxiousCustomerRate: "0.9",
          cooperativeCustomerRate: "1.05",
          shortPause: 300,
          mediumPause: 600,
          longPause: 900,
          useFillers: true,
          fillerFrequency: "0.15",
          isActive: true
        });
      }
      
      res.json(settings);
    } catch (error) {
      console.error("Error fetching voice settings:", error);
      res.status(500).json({ message: "Failed to fetch voice settings" });
    }
  });
  
  // PUT /api/voice/settings - Update voice control settings
  app.put("/api/voice/settings", async (req, res) => {
    try {
      const settingsSchema = z.object({
        speechRate: z.string().optional(),
        pitch: z.string().optional(),
        volume: z.string().optional(),
        angryCustomerRate: z.string().optional(),
        anxiousCustomerRate: z.string().optional(),
        cooperativeCustomerRate: z.string().optional(),
        shortPause: z.number().optional(),
        mediumPause: z.number().optional(),
        longPause: z.number().optional(),
        useFillers: z.boolean().optional(),
        fillerFrequency: z.string().optional(),
      });
      
      const data = settingsSchema.parse(req.body);
      const updated = await storage.upsertVoiceControlSettings(data as any);
      
      res.json({ settings: updated, message: "تنظیمات صوتی به‌روز شد" });
    } catch (error) {
      console.error("Error updating voice settings:", error);
      res.status(500).json({ message: "Failed to update voice settings" });
    }
  });

  // ==================== NATURAL SPEECH ROUTES ====================
  
  // POST /api/speech/process - Process text for natural Persian speech
  app.post("/api/speech/process", async (req, res) => {
    try {
      const { processForNaturalSpeech, TEHRANI_CONVERSIONS, DEBT_COLLECTION_SCRIPTS, EMPATHY_PHRASES } = await import("./persian-natural-speech");
      
      const schema = z.object({
        text: z.string(),
        addFillers: z.boolean().optional(),
        convertToColloquial: z.boolean().optional(),
        customerEmotion: z.string().optional(),
      });
      
      const data = schema.parse(req.body);
      const result = processForNaturalSpeech(data.text, data);
      
      res.json(result);
    } catch (error) {
      console.error("Error processing speech:", error);
      res.status(500).json({ message: "خطا در پردازش متن" });
    }
  });
  
  // GET /api/speech/scripts - Get conversation scripts
  app.get("/api/speech/scripts", async (_req, res) => {
    try {
      const { DEBT_COLLECTION_SCRIPTS, EMPATHY_PHRASES, CONVERSATION_FILLERS } = await import("./persian-natural-speech");
      
      res.json({
        scripts: DEBT_COLLECTION_SCRIPTS,
        empathy: EMPATHY_PHRASES,
        fillers: CONVERSATION_FILLERS,
      });
    } catch (error) {
      console.error("Error fetching scripts:", error);
      res.status(500).json({ message: "خطا در دریافت اسکریپت‌ها" });
    }
  });
  
  // GET /api/speech/tehrani-rules - Get Tehrani pronunciation rules
  app.get("/api/speech/tehrani-rules", async (_req, res) => {
    try {
      const { TEHRANI_CONVERSIONS, NATURAL_SPEECH_PATTERNS, PRONUNCIATION_CORRECTIONS } = await import("./persian-natural-speech");
      
      res.json({
        conversions: TEHRANI_CONVERSIONS,
        patterns: NATURAL_SPEECH_PATTERNS,
        pronunciations: PRONUNCIATION_CORRECTIONS,
      });
    } catch (error) {
      console.error("Error fetching Tehrani rules:", error);
      res.status(500).json({ message: "خطا در دریافت قوانین تلفظ" });
    }
  });

  // ==================== HUMANIZATION ROUTES ====================
  
  // POST /api/humanize/response - Humanize AI response for natural conversation
  app.post("/api/humanize/response", async (req, res) => {
    try {
      const { 
        processResponseForHumanization, 
        VOICE_PRESET, 
        HUMAN_IMPERFECTIONS,
        BACKCHANNELING,
        RESPONSE_DELAY 
      } = await import("./negotiation-engine");
      
      const schema = z.object({
        response: z.string(),
        customerEmotion: z.string().optional(),
        correctionsThisCall: z.number().optional()
      });
      
      const data = schema.parse(req.body);
      const result = processResponseForHumanization(
        data.response, 
        data.customerEmotion || 'neutral',
        data.correctionsThisCall || 0
      );
      
      res.json({
        ...result,
        voicePreset: VOICE_PRESET,
        imperfections: HUMAN_IMPERFECTIONS,
        backchanneling: BACKCHANNELING,
        responseDelay: RESPONSE_DELAY
      });
    } catch (error) {
      console.error("Error humanizing response:", error);
      res.status(500).json({ message: "خطا در انسان‌سازی پاسخ" });
    }
  });
  
  // GET /api/humanize/scripts - Get TTS-ready call scripts
  app.get("/api/humanize/scripts", async (_req, res) => {
    try {
      const { CALL_SCRIPTS_TTS, TTS_TAGS, MASTER_PROMPT } = await import("./negotiation-engine");
      
      res.json({
        scripts: CALL_SCRIPTS_TTS,
        ttsTags: TTS_TAGS,
        masterPrompt: MASTER_PROMPT
      });
    } catch (error) {
      console.error("Error fetching humanization scripts:", error);
      res.status(500).json({ message: "خطا در دریافت اسکریپت‌ها" });
    }
  });
  
  // GET /api/humanize/config - Get full humanization configuration
  app.get("/api/humanize/config", async (_req, res) => {
    try {
      const { 
        VOICE_PRESET, 
        HUMAN_IMPERFECTIONS, 
        EMOTION_ADAPTATION,
        LANGUAGE_RULES,
        BACKCHANNELING,
        RESPONSE_DELAY,
        LEGAL_COMPLIANCE
      } = await import("./negotiation-engine");
      
      res.json({
        voicePreset: VOICE_PRESET,
        imperfections: HUMAN_IMPERFECTIONS,
        emotionAdaptation: EMOTION_ADAPTATION,
        languageRules: LANGUAGE_RULES,
        backchanneling: BACKCHANNELING,
        responseDelay: RESPONSE_DELAY,
        legalCompliance: LEGAL_COMPLIANCE
      });
    } catch (error) {
      console.error("Error fetching humanization config:", error);
      res.status(500).json({ message: "خطا در دریافت پیکربندی" });
    }
  });
  
  // POST /api/humanize/check-legal - Check text for legal compliance
  app.post("/api/humanize/check-legal", async (req, res) => {
    try {
      const { checkLegalCompliance } = await import("./negotiation-engine");
      
      const schema = z.object({
        text: z.string()
      });
      
      const { text } = schema.parse(req.body);
      const result = checkLegalCompliance(text);
      
      res.json(result);
    } catch (error) {
      console.error("Error checking legal compliance:", error);
      res.status(500).json({ message: "خطا در بررسی تطابق قانونی" });
    }
  });

  // ==================== TIMING ENGINE ROUTES ====================

  // GET /api/timing/customer/:id - Get full timing analysis for a customer
  app.get("/api/timing/customer/:id", async (req, res) => {
    try {
      const { getFullTimingAnalysis } = await import("./timing-engine");
      const customerId = parseInt(req.params.id);
      
      if (isNaN(customerId)) {
        return res.status(400).json({ message: "شناسه مشتری نامعتبر است" });
      }
      
      const analysis = await getFullTimingAnalysis(customerId);
      res.json(analysis);
    } catch (error) {
      console.error("Error fetching timing analysis:", error);
      res.status(500).json({ message: "خطا در تحلیل زمانی" });
    }
  });

  // GET /api/timing/overdue - Get list of overdue customers
  app.get("/api/timing/overdue", async (_req, res) => {
    try {
      const { getOverdueCustomers } = await import("./timing-engine");
      const overdueList = await getOverdueCustomers();
      res.json(overdueList);
    } catch (error) {
      console.error("Error fetching overdue customers:", error);
      res.status(500).json({ message: "خطا در دریافت لیست مشتریان معوق" });
    }
  });

  // GET /api/timing/todays-calls - Get recommended call list for today
  app.get("/api/timing/todays-calls", async (_req, res) => {
    try {
      const { getTodaysCallList } = await import("./timing-engine");
      const callList = await getTodaysCallList();
      res.json(callList);
    } catch (error) {
      console.error("Error fetching today's call list:", error);
      res.status(500).json({ message: "خطا در دریافت لیست تماس امروز" });
    }
  });

  // POST /api/timing/record-payment - Record a new payment and update patterns
  app.post("/api/timing/record-payment", async (req, res) => {
    try {
      const { recordPayment } = await import("./timing-engine");
      
      const schema = z.object({
        customerId: z.number(),
        amount: z.number(),
        paymentDate: z.string().transform(s => new Date(s)),
        promiseId: z.number().optional(),
        installmentNumber: z.number().optional()
      });
      
      const data = schema.parse(req.body);
      await recordPayment(
        data.customerId,
        data.amount,
        data.paymentDate,
        data.promiseId,
        data.installmentNumber
      );
      
      res.json({ success: true, message: "پرداخت ثبت شد و الگوی مشتری به‌روزرسانی گردید" });
    } catch (error) {
      console.error("Error recording payment:", error);
      res.status(500).json({ message: "خطا در ثبت پرداخت" });
    }
  });

  // POST /api/timing/recommend-call-time - Get recommended call time for customer
  app.post("/api/timing/recommend-call-time", async (req, res) => {
    try {
      const { analyzePaymentPattern, recommendCallTime, PERSIAN_DAYS } = await import("./timing-engine");
      
      const schema = z.object({
        customerId: z.number(),
        nextInstallmentDate: z.string().transform(s => new Date(s)).optional()
      });
      
      const data = schema.parse(req.body);
      const pattern = await analyzePaymentPattern(data.customerId);
      const recommendation = recommendCallTime(pattern, data.nextInstallmentDate);
      
      res.json({
        ...recommendation,
        pattern,
        recommendedDayName: PERSIAN_DAYS[recommendation.recommendedDate.getDay()]
      });
    } catch (error) {
      console.error("Error recommending call time:", error);
      res.status(500).json({ message: "خطا در پیشنهاد زمان تماس" });
    }
  });

  // GET /api/timing/pattern/:id - Get payment pattern for a customer
  app.get("/api/timing/pattern/:id", async (req, res) => {
    try {
      const { analyzePaymentPattern, PERSIAN_DAYS } = await import("./timing-engine");
      const customerId = parseInt(req.params.id);
      
      if (isNaN(customerId)) {
        return res.status(400).json({ message: "شناسه مشتری نامعتبر است" });
      }
      
      const pattern = await analyzePaymentPattern(customerId);
      
      res.json({
        ...pattern,
        preferredDayOfWeekName: pattern.preferredDayOfWeek !== null 
          ? PERSIAN_DAYS[pattern.preferredDayOfWeek] 
          : null
      });
    } catch (error) {
      console.error("Error fetching payment pattern:", error);
      res.status(500).json({ message: "خطا در دریافت الگوی پرداخت" });
    }
  });

  // POST /api/timing/update-customer-pattern - Force update customer's timing pattern
  app.post("/api/timing/update-customer-pattern/:id", async (req, res) => {
    try {
      const { updateCustomerPattern } = await import("./timing-engine");
      const customerId = parseInt(req.params.id);
      
      if (isNaN(customerId)) {
        return res.status(400).json({ message: "شناسه مشتری نامعتبر است" });
      }
      
      await updateCustomerPattern(customerId);
      res.json({ success: true, message: "الگوی زمانی مشتری به‌روزرسانی شد" });
    } catch (error) {
      console.error("Error updating customer pattern:", error);
      res.status(500).json({ message: "خطا در به‌روزرسانی الگو" });
    }
  });

  // ==================== NEGOTIATION TECHNIQUES ROUTES ====================
  
  // GET /api/techniques - Get all negotiation techniques
  app.get("/api/techniques", async (_req, res) => {
    try {
      const { NEGOTIATION_DATABASE, TECHNIQUES, getTechniquesByCategory } = await import("./negotiation-techniques");
      res.json({
        database: NEGOTIATION_DATABASE,
        techniques: TECHNIQUES,
        categories: {
          legal: getTechniquesByCategory("legal"),
          incentive: getTechniquesByCategory("incentive"),
          emotional: getTechniquesByCategory("emotional"),
          negotiation: getTechniquesByCategory("negotiation"),
          closing: getTechniquesByCategory("closing")
        }
      });
    } catch (error) {
      console.error("Error fetching techniques:", error);
      res.status(500).json({ message: "خطا در دریافت تکنیک‌ها" });
    }
  });
  
  // GET /api/techniques/legal-framework - Get Iran banking legal framework
  // NOTE: Must be before /:id route to avoid matching
  app.get("/api/techniques/legal-framework", async (_req, res) => {
    try {
      const { LEGAL_FRAMEWORK, NEGOTIATION_PHILOSOPHY } = await import("./negotiation-techniques");
      res.json({
        framework: LEGAL_FRAMEWORK,
        philosophy: NEGOTIATION_PHILOSOPHY
      });
    } catch (error) {
      console.error("Error fetching legal framework:", error);
      res.status(500).json({ message: "خطا در دریافت چارچوب حقوقی" });
    }
  });
  
  // GET /api/techniques/:id - Get specific technique
  app.get("/api/techniques/:id", async (req, res) => {
    try {
      const { getTechnique, getRandomScript } = await import("./negotiation-techniques");
      const technique = getTechnique(req.params.id);
      
      if (!technique) {
        return res.status(404).json({ message: "تکنیک پیدا نشد" });
      }
      
      res.json({
        technique,
        sampleScript: getRandomScript(technique.id)
      });
    } catch (error) {
      console.error("Error fetching technique:", error);
      res.status(500).json({ message: "خطا در دریافت تکنیک" });
    }
  });
  
  // POST /api/techniques/recommend - Get recommended technique based on state
  app.post("/api/techniques/recommend", async (req, res) => {
    try {
      const { emotion, intent, stage, failedAttempts, context } = req.body;
      const { getRecommendedTechnique } = await import("./policy-engine");
      
      const recommendation = getRecommendedTechnique(
        emotion || "neutral",
        intent || "unknown",
        stage || "discovery",
        failedAttempts || 0,
        context
      );
      
      if (!recommendation) {
        return res.json({ 
          recommendation: null,
          message: "تکنیک مناسبی یافت نشد"
        });
      }
      
      res.json({ recommendation });
    } catch (error) {
      console.error("Error getting recommendation:", error);
      res.status(500).json({ message: "خطا در پیشنهاد تکنیک" });
    }
  });
  
  // POST /api/techniques/validate - Validate response against legal framework
  app.post("/api/techniques/validate", async (req, res) => {
    try {
      const { response } = req.body;
      const { validateResponse } = await import("./policy-engine");
      
      if (!response) {
        return res.status(400).json({ message: "متن پاسخ الزامی است" });
      }
      
      const validation = validateResponse(response);
      res.json(validation);
    } catch (error) {
      console.error("Error validating response:", error);
      res.status(500).json({ message: "خطا در اعتبارسنجی" });
    }
  });
  
  // POST /api/coach/evaluate - Professional grade Coach AI evaluation
  app.post("/api/coach/evaluate", async (req, res) => {
    try {
      const { transcript } = req.body;
      const { evaluateCallProfessional, COACH_SKILL_CATEGORIES } = await import("./coach-ai");
      
      if (!transcript) {
        return res.status(400).json({ message: "متن مکالمه الزامی است" });
      }
      
      const evaluation = evaluateCallProfessional(transcript);
      res.json({
        evaluation,
        skillCategories: COACH_SKILL_CATEGORIES
      });
    } catch (error) {
      console.error("Error evaluating call:", error);
      res.status(500).json({ message: "خطا در ارزیابی تماس" });
    }
  });

  // ==================== KPI ROUTES ====================
  
  // GET /api/kpis/latest - Get latest KPIs
  app.get("/api/kpis/latest", async (req, res) => {
    try {
      const periodType = (req.query.period as string) || "daily";
      const storedKpi = await storage.getLatestKpis(periodType);
      
      if (!storedKpi) {
        // Calculate real KPIs from database
        const kpis = await storage.calculateRealKpis();
        return res.json(kpis);
      }
      
      res.json(storedKpi);
    } catch (error) {
      console.error("Error fetching KPIs:", error);
      res.status(500).json({ message: "Failed to fetch KPIs" });
    }
  });
  
  // GET /api/kpis/history - Get KPI history
  app.get("/api/kpis/history", async (req, res) => {
    try {
      const periodType = (req.query.period as string) || "daily";
      const limit = parseInt(req.query.limit as string) || 30;
      const history = await storage.getKpiHistory(periodType, limit);
      res.json(history);
    } catch (error) {
      console.error("Error fetching KPI history:", error);
      res.status(500).json({ message: "Failed to fetch KPI history" });
    }
  });
  
  // POST /api/kpis/snapshot - Create KPI snapshot (for scheduled jobs)
  app.post("/api/kpis/snapshot", async (req, res) => {
    try {
      const stats = await storage.getCallStats();
      const commitmentRate = stats.totalCalls > 0 
        ? (stats.callsWithCommitment / stats.totalCalls) * 100 
        : 0;
      
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);
      
      const kpi = await storage.createKpiSnapshot({
        commitmentRate: commitmentRate.toFixed(1),
        fulfillmentRate: "0",
        repeatCallReduction: "0",
        emotionImprovement: "0",
        averageCallDuration: stats.averageDuration,
        firstCallResolution: "0",
        periodType: "daily",
        periodStart: startOfDay,
        periodEnd: endOfDay,
        totalCallsAnalyzed: stats.totalCalls
      });
      
      res.json({ kpi, message: "KPI snapshot created" });
    } catch (error) {
      console.error("Error creating KPI snapshot:", error);
      res.status(500).json({ message: "Failed to create KPI snapshot" });
    }
  });

  // ==================== UNDERSTANDING ENGINE ROUTES ====================
  
  // POST /api/analyze/message - Analyze a message using Understanding Engine
  app.post("/api/analyze/message", async (req, res) => {
    try {
      const { analyzeMessage } = await import("./understanding-engine");
      
      const messageSchema = z.object({
        text: z.string(),
        previousMessages: z.array(z.string()).optional()
      });
      
      const { text, previousMessages } = messageSchema.parse(req.body);
      const analysis = analyzeMessage(text, previousMessages || []);
      
      res.json(analysis);
    } catch (error) {
      console.error("Error analyzing message:", error);
      res.status(500).json({ message: "Failed to analyze message" });
    }
  });

  // POST /api/policy/decide - Get policy decision for current state
  app.post("/api/policy/decide", async (req, res) => {
    try {
      const { createPolicyEngine } = await import("./policy-engine");
      
      const decisionSchema = z.object({
        customerMessage: z.string(),
        previousMessages: z.array(z.string()).optional()
      });
      
      const { customerMessage, previousMessages } = decisionSchema.parse(req.body);
      
      const engine = createPolicyEngine();
      const skills = await storage.getAiSkills();
      engine.setSkills(skills);
      
      // Process previous messages first
      if (previousMessages) {
        for (const msg of previousMessages) {
          engine.processMessage(msg);
        }
      }
      
      const decision = engine.processMessage(customerMessage);
      const state = engine.getState();
      
      res.json({ decision, state });
    } catch (error) {
      console.error("Error getting policy decision:", error);
      res.status(500).json({ message: "Failed to get policy decision" });
    }
  });

  // ==================== AUTO-LEARNING CYCLE ====================
  
  // POST /api/learning/auto-evaluate/:callLogId - Auto-evaluate call (runs after call ends)
  app.post("/api/learning/auto-evaluate/:callLogId", async (req, res) => {
    try {
      const callLogId = parseInt(req.params.callLogId);
      const callLog = await storage.getCallLogById(callLogId);
      
      if (!callLog) {
        return res.status(404).json({ message: "Call log not found" });
      }
      
      // Run evaluation
      const evaluation = await evaluateCall(
        callLogId,
        callLog.customerId,
        callLog.transcript || "",
        callLog.sentiment || "neutral"
      );
      
      const saved = await storage.createCallEvaluation(evaluation);
      
      // Update skills automatically
      const skillUpdates = [
        { name: "calming", score: evaluation.calmingScore },
        { name: "commitment_getting", score: evaluation.commitmentScore },
        { name: "summarizing", score: evaluation.summarizingScore },
        { name: "excuse_handling", score: evaluation.excuseHandlingScore },
        { name: "empathy", score: evaluation.empathyScore }
      ];
      
      const updatedSkills: string[] = [];
      for (const skill of skillUpdates) {
        if (skill.score !== undefined && skill.score !== null) {
          await storage.updateAiSkillScore(skill.name, skill.score, skill.score >= 60);
          updatedSkills.push(skill.name);
        }
      }
      
      // Create learning log
      await storage.createAiLearningLog({
        learningType: "auto_learning_cycle",
        skillAffected: updatedSkills.join(", "),
        previousValue: "N/A",
        newValue: `Skills updated: ${updatedSkills.length}`,
        changeReason: `چرخه یادگیری خودکار پس از تماس ${callLogId}`,
        sourceCallId: callLogId,
        sourceType: "auto_learning_cycle",
        expectedImprovement: "بهبود مستمر"
      });
      
      res.json({
        evaluation: saved,
        skillsUpdated: updatedSkills,
        message: "چرخه یادگیری خودکار اجرا شد"
      });
    } catch (error) {
      console.error("Error in auto-learning cycle:", error);
      res.status(500).json({ message: "Failed to run auto-learning cycle" });
    }
  });

  // ============================================
  // فیلتر حقوقی - Legal Filter API
  // ============================================
  
  // بررسی متن برای نقض‌های حقوقی
  app.post("/api/legal/check", async (req, res) => {
    try {
      const { text, callId, customerId } = req.body;
      if (!text) {
        return res.status(400).json({ message: "متن الزامی است" });
      }
      
      const result = checkLegalViolation(text);
      
      // Log violation if detected
      if (result.isViolation) {
        const { logLegalViolation } = await import("./legal-filter");
        logLegalViolation(callId, customerId, text, result, "logged");
      }
      
      res.json(result);
    } catch (error) {
      console.error("Error checking legal violation:", error);
      res.status(500).json({ message: "خطا در بررسی حقوقی" });
    }
  });
  
  // فیلتر خودکار متن
  app.post("/api/legal/filter", async (req, res) => {
    try {
      const { text, callId, customerId } = req.body;
      if (!text) {
        return res.status(400).json({ message: "متن الزامی است" });
      }
      
      const result = checkLegalViolation(text);
      const filtered = filterLegalViolations(text);
      
      // Log violation if detected
      if (result.isViolation) {
        const { logLegalViolation } = await import("./legal-filter");
        logLegalViolation(callId, customerId, text, result, "filtered");
      }
      
      res.json({ original: text, filtered, violation: result });
    } catch (error) {
      console.error("Error filtering text:", error);
      res.status(500).json({ message: "خطا در فیلتر متن" });
    }
  });
  
  // آمار نقض‌های حقوقی
  app.get("/api/legal/stats", async (_req, res) => {
    try {
      const stats = getLegalViolationStats();
      res.json(stats);
    } catch (error) {
      console.error("Error getting legal stats:", error);
      res.status(500).json({ message: "خطا در دریافت آمار" });
    }
  });
  
  // ============================================
  // State Machine مکالمه - Dialogue State Machine API
  // ============================================
  
  // ایجاد Context جدید برای مکالمه
  app.post("/api/dialogue/create", async (req, res) => {
    try {
      const { direction } = req.body as { direction: CallDirection };
      if (!direction || !["INBOUND", "OUTBOUND"].includes(direction)) {
        return res.status(400).json({ message: "نوع تماس (INBOUND/OUTBOUND) الزامی است" });
      }
      
      const context = createDialogueContext(direction);
      res.json(context);
    } catch (error) {
      console.error("Error creating dialogue context:", error);
      res.status(500).json({ message: "خطا در ایجاد Context" });
    }
  });
  
  // انتقال به حالت جدید
  app.post("/api/dialogue/transition", async (req, res) => {
    try {
      const { context, newState, config } = req.body as {
        context: DialogueContext;
        newState: DialogueState;
        config?: { requireEmpathyBeforeLegal?: boolean; requireAmountAndDateForCommitment?: boolean };
      };
      
      if (!context || !newState) {
        return res.status(400).json({ message: "context و newState الزامی است" });
      }
      
      const result = transitionTo(context, newState, config as any);
      res.json(result);
    } catch (error) {
      console.error("Error transitioning state:", error);
      res.status(500).json({ message: "خطا در انتقال حالت" });
    }
  });
  
  // پیشنهاد حالت بعدی
  app.post("/api/dialogue/suggest", async (req, res) => {
    try {
      const { context, customerInput, customerEmotion } = req.body;
      
      if (!context || !customerInput) {
        return res.status(400).json({ message: "context و customerInput الزامی است" });
      }
      
      const suggestedState = suggestNextState(context, customerInput, customerEmotion || "neutral");
      const script = getStateScript({ ...context, state: suggestedState });
      
      res.json({
        suggestedState,
        script,
        extractedAmount: extractAmount(customerInput),
        extractedDate: extractDate(customerInput),
      });
    } catch (error) {
      console.error("Error suggesting next state:", error);
      res.status(500).json({ message: "خطا در پیشنهاد حالت" });
    }
  });
  
  // بروزرسانی تعهد
  app.post("/api/dialogue/commitment", async (req, res) => {
    try {
      const { context, customerInput } = req.body;
      
      if (!context || !customerInput) {
        return res.status(400).json({ message: "context و customerInput الزامی است" });
      }
      
      const updated = updateCommitment(context, customerInput);
      res.json(updated);
    } catch (error) {
      console.error("Error updating commitment:", error);
      res.status(500).json({ message: "خطا در بروزرسانی تعهد" });
    }
  });
  
  // گزارش مکالمه
  app.post("/api/dialogue/report", async (req, res) => {
    try {
      const { context } = req.body;
      
      if (!context) {
        return res.status(400).json({ message: "context الزامی است" });
      }
      
      const report = generateCallReport(context);
      res.json(report);
    } catch (error) {
      console.error("Error generating report:", error);
      res.status(500).json({ message: "خطا در تولید گزارش" });
    }
  });
  
  // ============================================
  // ساعات تماس مجاز - Call Window API
  // ============================================
  
  // بررسی آیا الان زمان مجاز تماس است
  app.get("/api/call-window/check", async (_req, res) => {
    try {
      const result = isCallAllowed();
      res.json(result);
    } catch (error) {
      console.error("Error checking call window:", error);
      res.status(500).json({ message: "خطا در بررسی ساعت کاری" });
    }
  });
  
  // وضعیت ساعت کاری
  app.get("/api/call-window/status", async (_req, res) => {
    try {
      const status = getCallWindowStatus();
      res.json(status);
    } catch (error) {
      console.error("Error getting call window status:", error);
      res.status(500).json({ message: "خطا در دریافت وضعیت" });
    }
  });
  
  // زمان باقی‌مانده
  app.get("/api/call-window/remaining", async (_req, res) => {
    try {
      const remaining = getRemainingCallTime();
      res.json({ remaining, isOpen: remaining !== null });
    } catch (error) {
      console.error("Error getting remaining time:", error);
      res.status(500).json({ message: "خطا در محاسبه زمان" });
    }
  });
  
  // ============================================
  // Kill-Switch API
  // ============================================
  
  // بررسی Kill-Switch
  app.post("/api/kill-switch/check", async (req, res) => {
    try {
      const { callState, customerInput, aiResponse, config } = req.body as {
        callState: CallState;
        customerInput?: string;
        aiResponse?: string;
        config?: KillSwitchConfig;
      };
      
      if (!callState) {
        return res.status(400).json({ message: "callState الزامی است" });
      }
      
      // Convert date strings back to Date objects
      const state: CallState = {
        ...callState,
        startTime: new Date(callState.startTime),
        lastAudioTime: new Date(callState.lastAudioTime),
        silenceStartTime: callState.silenceStartTime ? new Date(callState.silenceStartTime) : undefined,
      };
      
      const result = checkKillSwitch(state, customerInput, aiResponse, config);
      res.json(result);
    } catch (error) {
      console.error("Error checking kill-switch:", error);
      res.status(500).json({ message: "خطا در بررسی Kill-Switch" });
    }
  });
  
  // آمار Kill-Switch
  app.get("/api/kill-switch/stats", async (_req, res) => {
    try {
      const stats = getKillSwitchStats();
      res.json(stats);
    } catch (error) {
      console.error("Error getting kill-switch stats:", error);
      res.status(500).json({ message: "خطا در دریافت آمار" });
    }
  });

  // ============================================
  // تحلیل مشتریان - Customer Analytics API
  // ============================================
  
  const {
    generateDemographicReport,
    generateCustomerProfile,
    analyzePaymentBehavior,
    analyzeCollectionDifficulty,
    compareGroups,
    getAgeGroup,
    getIncomeGroup,
    AGE_GROUP_LABELS,
    INCOME_GROUP_LABELS,
    OCCUPATION_CATEGORIES,
  } = await import("./customer-analytics");

  // گزارش جامع جمعیت‌شناختی
  app.get("/api/analytics/demographic-report", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      const report = generateDemographicReport(customers);
      res.json(report);
    } catch (error) {
      console.error("Error generating demographic report:", error);
      res.status(500).json({ message: "خطا در تولید گزارش جمعیت‌شناختی" });
    }
  });

  // پروفایل کامل مشتری
  app.get("/api/analytics/customer-profile/:id", async (req, res) => {
    try {
      const customerId = parseInt(req.params.id);
      const customer = await storage.getCustomer(customerId);
      
      if (!customer) {
        return res.status(404).json({ message: "مشتری یافت نشد" });
      }
      
      const profile = generateCustomerProfile(customer);
      res.json(profile);
    } catch (error) {
      console.error("Error generating customer profile:", error);
      res.status(500).json({ message: "خطا در تولید پروفایل مشتری" });
    }
  });

  // تحلیل رفتار پرداخت مشتری
  app.get("/api/analytics/payment-behavior/:id", async (req, res) => {
    try {
      const customerId = parseInt(req.params.id);
      const customer = await storage.getCustomer(customerId);
      
      if (!customer) {
        return res.status(404).json({ message: "مشتری یافت نشد" });
      }
      
      const analysis = analyzePaymentBehavior(customer);
      res.json(analysis);
    } catch (error) {
      console.error("Error analyzing payment behavior:", error);
      res.status(500).json({ message: "خطا در تحلیل رفتار پرداخت" });
    }
  });

  // تحلیل سختی وصول مشتری
  app.get("/api/analytics/collection-difficulty/:id", async (req, res) => {
    try {
      const customerId = parseInt(req.params.id);
      const customer = await storage.getCustomer(customerId);
      
      if (!customer) {
        return res.status(404).json({ message: "مشتری یافت نشد" });
      }
      
      const analysis = analyzeCollectionDifficulty(customer);
      res.json(analysis);
    } catch (error) {
      console.error("Error analyzing collection difficulty:", error);
      res.status(500).json({ message: "خطا در تحلیل سختی وصول" });
    }
  });

  // مقایسه گروه‌ها
  const ALLOWED_COMPARE_FIELDS = [
    "age", "gender", "occupation", "occupationCategory", "incomeLevel",
    "maritalStatus", "currentCity", "currentRegion", "educationLevel",
    "personalityType", "status", "addressType"
  ];
  
  app.post("/api/analytics/compare-groups", async (req, res) => {
    try {
      const { groupAField, groupAValue, groupBField, groupBValue, groupAName, groupBName } = req.body;
      
      // Validate fields
      if (!ALLOWED_COMPARE_FIELDS.includes(groupAField)) {
        return res.status(400).json({ 
          message: `فیلد ${groupAField} مجاز نیست`,
          allowedFields: ALLOWED_COMPARE_FIELDS
        });
      }
      if (!ALLOWED_COMPARE_FIELDS.includes(groupBField)) {
        return res.status(400).json({ 
          message: `فیلد ${groupBField} مجاز نیست`,
          allowedFields: ALLOWED_COMPARE_FIELDS
        });
      }
      
      const customers = await storage.getCustomers();
      
      const filterA = (c: any) => c[groupAField] === groupAValue;
      const filterB = (c: any) => c[groupBField] === groupBValue;
      
      const comparison = compareGroups(customers, filterA, filterB, groupAName || groupAValue, groupBName || groupBValue);
      res.json(comparison);
    } catch (error) {
      console.error("Error comparing groups:", error);
      res.status(500).json({ message: "خطا در مقایسه گروه‌ها" });
    }
  });

  // گزارش براساس سن
  app.get("/api/analytics/by-age", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      const byAge: Record<string, { customers: any[]; stats: any }> = {};
      
      for (const customer of customers) {
        const ageGroup = getAgeGroup(customer.age ?? null);
        if (!byAge[ageGroup]) {
          byAge[ageGroup] = { customers: [], stats: { count: 0, totalDebt: 0, avgPaymentScore: 0 } };
        }
        byAge[ageGroup].customers.push({
          id: customer.id,
          name: customer.name,
          age: customer.age,
          debtAmount: customer.debtAmount,
          paymentIntentScore: customer.paymentIntentScore,
        });
        byAge[ageGroup].stats.count++;
        byAge[ageGroup].stats.totalDebt += parseFloat(customer.debtAmount?.toString() || "0");
      }
      
      // Calculate averages
      for (const group of Object.keys(byAge)) {
        const customers = byAge[group].customers;
        if (customers.length > 0) {
          byAge[group].stats.avgPaymentScore = customers.reduce((sum: number, c: any) => sum + (c.paymentIntentScore ?? 50), 0) / customers.length;
        }
      }
      
      res.json({ byAge, labels: AGE_GROUP_LABELS });
    } catch (error) {
      console.error("Error getting age analytics:", error);
      res.status(500).json({ message: "خطا در تحلیل سنی" });
    }
  });

  // گزارش براساس شغل
  app.get("/api/analytics/by-occupation", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      const byOccupation: Record<string, { count: number; totalDebt: number; customers: any[] }> = {};
      
      for (const customer of customers) {
        const occupation = customer.occupationCategory || customer.occupation || "unknown";
        if (!byOccupation[occupation]) {
          byOccupation[occupation] = { count: 0, totalDebt: 0, customers: [] };
        }
        byOccupation[occupation].count++;
        byOccupation[occupation].totalDebt += parseFloat(customer.debtAmount?.toString() || "0");
        byOccupation[occupation].customers.push({
          id: customer.id,
          name: customer.name,
          occupation: customer.occupation,
          debtAmount: customer.debtAmount,
        });
      }
      
      res.json({ byOccupation, labels: OCCUPATION_CATEGORIES });
    } catch (error) {
      console.error("Error getting occupation analytics:", error);
      res.status(500).json({ message: "خطا در تحلیل شغلی" });
    }
  });

  // گزارش براساس منطقه
  app.get("/api/analytics/by-region", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      const byRegion: Record<string, { count: number; totalDebt: number; avgDebt: number }> = {};
      
      for (const customer of customers) {
        const region = customer.currentRegion || customer.currentCity || "unknown";
        if (!byRegion[region]) {
          byRegion[region] = { count: 0, totalDebt: 0, avgDebt: 0 };
        }
        byRegion[region].count++;
        byRegion[region].totalDebt += parseFloat(customer.debtAmount?.toString() || "0");
      }
      
      // Calculate averages
      for (const region of Object.keys(byRegion)) {
        if (byRegion[region].count > 0) {
          byRegion[region].avgDebt = byRegion[region].totalDebt / byRegion[region].count;
        }
      }
      
      res.json(byRegion);
    } catch (error) {
      console.error("Error getting region analytics:", error);
      res.status(500).json({ message: "خطا در تحلیل منطقه‌ای" });
    }
  });

  // گزارش براساس درآمد
  app.get("/api/analytics/by-income", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      const byIncome: Record<string, { count: number; totalDebt: number; avgPaymentRate: number }> = {};
      
      for (const customer of customers) {
        const incomeGroup = getIncomeGroup(customer.monthlyIncome ?? null);
        if (!byIncome[incomeGroup]) {
          byIncome[incomeGroup] = { count: 0, totalDebt: 0, avgPaymentRate: 0 };
        }
        byIncome[incomeGroup].count++;
        byIncome[incomeGroup].totalDebt += parseFloat(customer.debtAmount?.toString() || "0");
      }
      
      res.json({ byIncome, labels: INCOME_GROUP_LABELS });
    } catch (error) {
      console.error("Error getting income analytics:", error);
      res.status(500).json({ message: "خطا در تحلیل درآمدی" });
    }
  });

  // گزارش براساس نوع تسهیلات
  app.get("/api/analytics/by-facility-type", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      const byFacility: Record<string, { count: number; totalDebt: number; avgDebt: number }> = {};
      
      for (const customer of customers) {
        if (customer.facilityTypes) {
          for (const facilityType of customer.facilityTypes) {
            if (!byFacility[facilityType]) {
              byFacility[facilityType] = { count: 0, totalDebt: 0, avgDebt: 0 };
            }
            byFacility[facilityType].count++;
            byFacility[facilityType].totalDebt += parseFloat(customer.debtAmount?.toString() || "0");
          }
        }
      }
      
      // Calculate averages
      for (const facility of Object.keys(byFacility)) {
        if (byFacility[facility].count > 0) {
          byFacility[facility].avgDebt = byFacility[facility].totalDebt / byFacility[facility].count;
        }
      }
      
      const facilityLabels: Record<string, string> = {
        personal_loan: "وام شخصی",
        mortgage: "وام مسکن",
        car_loan: "وام خودرو",
        business_loan: "وام کسب‌وکار",
        credit_card: "کارت اعتباری",
        overdraft: "اضافه برداشت",
      };
      
      res.json({ byFacility, labels: facilityLabels });
    } catch (error) {
      console.error("Error getting facility analytics:", error);
      res.status(500).json({ message: "خطا در تحلیل نوع تسهیلات" });
    }
  });

  // === PODCAST LEARNING ROUTES ===
  
  // List all podcast learnings
  app.get(api.podcastLearnings.list.path, async (req, res) => {
    try {
      const learnings = await storage.getPodcastLearnings();
      res.json(learnings);
    } catch (error) {
      console.error("Error fetching podcast learnings:", error);
      res.status(500).json({ message: "خطا در دریافت یادگیری‌ها" });
    }
  });
  
  // Get single podcast learning
  app.get(api.podcastLearnings.get.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const learning = await storage.getPodcastLearning(id);
      if (!learning) {
        return res.status(404).json({ message: "یادگیری یافت نشد" });
      }
      res.json(learning);
    } catch (error) {
      console.error("Error fetching podcast learning:", error);
      res.status(500).json({ message: "خطا در دریافت یادگیری" });
    }
  });
  
  // Analyze podcast from URL
  app.post(api.podcastLearnings.analyze.path, async (req, res) => {
    try {
      const { url, title, description } = api.podcastLearnings.analyze.input.parse(req.body);
      
      // Import podcast learning engine
      const { analyzeAudioFromUrl, toInsertPodcastLearning } = await import('./podcast-learning-engine');
      
      // Analyze the audio
      const analysisResult = await analyzeAudioFromUrl(url, title, description);
      
      // Convert to database format and save
      const insertData = toInsertPodcastLearning(url, analysisResult);
      const saved = await storage.createPodcastLearning(insertData);
      
      res.status(201).json(saved);
    } catch (error) {
      console.error("Error analyzing podcast:", error);
      res.status(400).json({ message: `خطا در تحلیل پادکست: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  });
  
  // Analyze uploaded audio (base64)
  app.post(api.podcastLearnings.analyzeUpload.path, async (req, res) => {
    try {
      const { audioBase64, mimeType, title, description } = api.podcastLearnings.analyzeUpload.input.parse(req.body);
      
      // Import podcast learning engine
      const { analyzeAudioFromBase64, toInsertPodcastLearning } = await import('./podcast-learning-engine');
      
      // Analyze the audio
      const analysisResult = await analyzeAudioFromBase64(audioBase64, mimeType, title, description);
      
      // Convert to database format and save
      const insertData = toInsertPodcastLearning(`upload://${title}`, analysisResult);
      const saved = await storage.createPodcastLearning(insertData);
      
      res.status(201).json(saved);
    } catch (error) {
      console.error("Error analyzing uploaded audio:", error);
      res.status(400).json({ message: `خطا در تحلیل فایل صوتی: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  });
  
  // Delete podcast learning
  app.delete(api.podcastLearnings.delete.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const learning = await storage.getPodcastLearning(id);
      if (!learning) {
        return res.status(404).json({ message: "یادگیری یافت نشد" });
      }
      await storage.deletePodcastLearning(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting podcast learning:", error);
      res.status(500).json({ message: "خطا در حذف یادگیری" });
    }
  });
  
  // Get learned patterns for AI prompt enhancement
  app.get('/api/podcast-learnings/patterns', async (req, res) => {
    try {
      const learnings = await storage.getPodcastLearnings();
      
      // Import the prompt generator
      const { generateLearnedPatternsPrompt } = await import('./podcast-learning-engine');
      
      // Convert null values to undefined for type compatibility
      const convertedLearnings = learnings.map(l => ({
        effectivePhrases: l.effectivePhrases || undefined,
        conversationTechniques: l.conversationTechniques || undefined,
        culturalElements: l.culturalElements || undefined,
        prosodyPatterns: l.prosodyPatterns || undefined,
      }));
      
      // Generate the prompt enhancement from all learnings
      const promptEnhancement = generateLearnedPatternsPrompt(convertedLearnings);
      
      res.json({ 
        count: learnings.length,
        promptEnhancement 
      });
    } catch (error) {
      console.error("Error getting learned patterns:", error);
      res.status(500).json({ message: "خطا در دریافت الگوها" });
    }
  });

  // ==================== EMOTION & MEMORY ENGINE ====================

  // Detect emotion from customer text
  app.post("/api/emotion/detect", async (req, res) => {
    try {
      const { text } = req.body;
      if (!text) {
        return res.status(400).json({ message: "متن مورد نیاز است" });
      }
      
      const result = detectEmotion(text);
      res.json(result);
    } catch (error) {
      console.error("Error detecting emotion:", error);
      res.status(500).json({ message: "خطا در تشخیص احساس" });
    }
  });

  // Get prosody params for emotion
  app.get("/api/emotion/prosody/:emotion", async (req, res) => {
    try {
      const emotion = req.params.emotion as EmotionType;
      const prosody = getEmotionProsody(emotion);
      res.json(prosody);
    } catch (error) {
      console.error("Error getting prosody:", error);
      res.status(500).json({ message: "خطا در دریافت پارامترهای صوتی" });
    }
  });

  // Create a new conversation session
  app.post("/api/emotion/session/create", async (req, res) => {
    try {
      const { customerId } = req.body;
      if (!customerId) {
        return res.status(400).json({ message: "شناسه مشتری مورد نیاز است" });
      }
      
      const session = createSession(customerId);
      res.json(session);
    } catch (error) {
      console.error("Error creating session:", error);
      res.status(500).json({ message: "خطا در ایجاد جلسه" });
    }
  });

  // Get session by ID
  app.get("/api/emotion/session/:sessionId", async (req, res) => {
    try {
      const session = getSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ message: "جلسه یافت نشد" });
      }
      res.json(session);
    } catch (error) {
      console.error("Error getting session:", error);
      res.status(500).json({ message: "خطا در دریافت جلسه" });
    }
  });

  // Process customer input with emotion + memory
  app.post("/api/emotion/process", async (req, res) => {
    try {
      const { customerId, sessionId, text } = req.body;
      if (!customerId || !text) {
        return res.status(400).json({ message: "شناسه مشتری و متن مورد نیاز است" });
      }
      
      const result = processCustomerInput(customerId, sessionId, text);
      res.json(result);
    } catch (error) {
      console.error("Error processing input:", error);
      res.status(500).json({ message: "خطا در پردازش ورودی" });
    }
  });

  // Complete conversation and update memory
  app.post("/api/emotion/complete", async (req, res) => {
    try {
      const { customerId, sessionId, success } = req.body;
      if (!customerId || !sessionId) {
        return res.status(400).json({ message: "شناسه مشتری و جلسه مورد نیاز است" });
      }
      
      // Validate session exists
      const session = getSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "جلسه یافت نشد" });
      }
      
      // Validate session belongs to customer
      if (session.customerId !== customerId) {
        return res.status(403).json({ message: "جلسه متعلق به این مشتری نیست" });
      }
      
      completeConversation(customerId, sessionId, success === true);
      res.json({ message: "مکالمه ثبت شد", success: true });
    } catch (error) {
      console.error("Error completing conversation:", error);
      res.status(500).json({ message: "خطا در ثبت مکالمه" });
    }
  });

  // Get conversation score
  app.get("/api/emotion/score/:sessionId", async (req, res) => {
    try {
      const session = getSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ message: "جلسه یافت نشد" });
      }
      
      const score = scoreConversation(req.params.sessionId);
      res.json(score);
    } catch (error) {
      console.error("Error scoring conversation:", error);
      res.status(500).json({ message: "خطا در امتیازدهی" });
    }
  });

  // Get customer long-term memory
  app.get("/api/emotion/memory/:customerId", async (req, res) => {
    try {
      const memory = getCustomerMemory(req.params.customerId);
      res.json(memory);
    } catch (error) {
      console.error("Error getting memory:", error);
      res.status(500).json({ message: "خطا در دریافت حافظه" });
    }
  });

  // Generate emotional response with context
  app.post("/api/emotion/response", async (req, res) => {
    try {
      const { customerEmotion, customerId, sessionId, includeHumor } = req.body;
      if (!customerEmotion) {
        return res.status(400).json({ message: "احساس مشتری مورد نیاز است" });
      }
      
      const memory = customerId ? getCustomerMemory(customerId) : undefined;
      const session = sessionId ? getSession(sessionId) : undefined;
      
      // Determine if first message based on session history
      const sessionIsFirstMessage = !session || session.conversationHistory.length === 0;
      
      // Generate contextual response with follow-up
      const { response, responseStyle, followUp } = generateContextualResponse(
        customerEmotion,
        session,
        memory,
        sessionIsFirstMessage
      );
      
      const prosody = getEmotionProsody(responseStyle);
      
      res.json({
        responseStyle,
        response,
        followUp,
        prosody
      });
    } catch (error) {
      console.error("Error generating response:", error);
      res.status(500).json({ message: "خطا در تولید پاسخ" });
    }
  });

  // ==================== BACKUP / EXPORT / IMPORT SYSTEM ====================
  
  app.get("/api/backup/export", async (_req, res) => {
    try {
      const [
        allCustomers,
        allCallLogs,
        allAiSkills,
        allCallEvaluations,
        allLearningLogs,
        allPodcastLearnings,
        allTrainingSessions,
        allTrainingCorrections,
        allConversationLearnings,
        allTrainingPresets,
      ] = await Promise.all([
        db.select().from(customersTable),
        db.select().from(callLogsTable),
        db.select().from(aiSkillsTable),
        db.select().from(callEvaluationsTable),
        db.select().from(aiLearningLogsTable),
        db.select().from(podcastLearningsTable),
        db.select().from(trainingSessionsTable),
        db.select().from(trainingCorrectionsTable),
        db.select().from(conversationLearningsTable),
        db.select().from(trainingPresetsTable),
      ]);

      const backup = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        system: "DebtAI-BankShahr",
        agent: "دنو",
        data: {
          customers: allCustomers,
          callLogs: allCallLogs,
          aiSkills: allAiSkills,
          callEvaluations: allCallEvaluations,
          learningLogs: allLearningLogs,
          podcastLearnings: allPodcastLearnings,
          trainingSessions: allTrainingSessions,
          trainingCorrections: allTrainingCorrections,
          conversationLearnings: allConversationLearnings,
          trainingPresets: allTrainingPresets,
        },
        stats: {
          customers: allCustomers.length,
          callLogs: allCallLogs.length,
          aiSkills: allAiSkills.length,
          callEvaluations: allCallEvaluations.length,
          learningLogs: allLearningLogs.length,
          podcastLearnings: allPodcastLearnings.length,
          trainingSessions: allTrainingSessions.length,
          trainingCorrections: allTrainingCorrections.length,
          conversationLearnings: allConversationLearnings.length,
          trainingPresets: allTrainingPresets.length,
        }
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="debtai-backup-${new Date().toISOString().split('T')[0]}.json"`);
      res.json(backup);
    } catch (error) {
      console.error("Export error:", error);
      res.status(500).json({ message: "خطا در خروجی گرفتن از داده‌ها" });
    }
  });

  app.get("/api/backup/stats", async (_req, res) => {
    try {
      const [
        customerCount,
        callLogCount,
        aiSkillCount,
        evaluationCount,
        learningLogCount,
        podcastCount,
        sessionCount,
        correctionCount,
        conversationLearningCount,
        presetCount,
      ] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(customersTable),
        db.select({ count: sql<number>`count(*)` }).from(callLogsTable),
        db.select({ count: sql<number>`count(*)` }).from(aiSkillsTable),
        db.select({ count: sql<number>`count(*)` }).from(callEvaluationsTable),
        db.select({ count: sql<number>`count(*)` }).from(aiLearningLogsTable),
        db.select({ count: sql<number>`count(*)` }).from(podcastLearningsTable),
        db.select({ count: sql<number>`count(*)` }).from(trainingSessionsTable),
        db.select({ count: sql<number>`count(*)` }).from(trainingCorrectionsTable),
        db.select({ count: sql<number>`count(*)` }).from(conversationLearningsTable),
        db.select({ count: sql<number>`count(*)` }).from(trainingPresetsTable),
      ]);

      res.json({
        customers: Number(customerCount[0]?.count || 0),
        callLogs: Number(callLogCount[0]?.count || 0),
        aiSkills: Number(aiSkillCount[0]?.count || 0),
        callEvaluations: Number(evaluationCount[0]?.count || 0),
        learningLogs: Number(learningLogCount[0]?.count || 0),
        podcastLearnings: Number(podcastCount[0]?.count || 0),
        trainingSessions: Number(sessionCount[0]?.count || 0),
        trainingCorrections: Number(correctionCount[0]?.count || 0),
        conversationLearnings: Number(conversationLearningCount[0]?.count || 0),
        trainingPresets: Number(presetCount[0]?.count || 0),
      });
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ message: "خطا در دریافت آمار" });
    }
  });

  app.post("/api/backup/import", async (req, res) => {
    try {
      const backup = req.body;
      
      if (!backup || !backup.data || !backup.version) {
        return res.status(400).json({ message: "فایل پشتیبان نامعتبر است" });
      }

      const imported: Record<string, number> = {};

      if (backup.data.aiSkills && Array.isArray(backup.data.aiSkills)) {
        for (const skill of backup.data.aiSkills) {
          try {
            const { id, ...skillData } = skill;
            await storage.createAiSkill(skillData);
          } catch (e) { }
        }
        imported.aiSkills = backup.data.aiSkills.length;
      }

      if (backup.data.conversationLearnings && Array.isArray(backup.data.conversationLearnings)) {
        for (const learning of backup.data.conversationLearnings) {
          try {
            const { id, ...data } = learning;
            await storage.saveLearning(data);
          } catch (e) { }
        }
        imported.conversationLearnings = backup.data.conversationLearnings.length;
      }

      if (backup.data.trainingPresets && Array.isArray(backup.data.trainingPresets)) {
        for (const preset of backup.data.trainingPresets) {
          try {
            const { id, ...data } = preset;
            await storage.createTrainingPreset(data);
          } catch (e) { }
        }
        imported.trainingPresets = backup.data.trainingPresets.length;
      }

      if (backup.data.trainingCorrections && Array.isArray(backup.data.trainingCorrections)) {
        for (const correction of backup.data.trainingCorrections) {
          try {
            const { id, ...data } = correction;
            await db.insert(trainingCorrectionsTable).values(data);
          } catch (e) { }
        }
        imported.trainingCorrections = backup.data.trainingCorrections.length;
      }

      if (backup.data.podcastLearnings && Array.isArray(backup.data.podcastLearnings)) {
        for (const learning of backup.data.podcastLearnings) {
          try {
            const { id, ...data } = learning;
            await storage.createPodcastLearning(data);
          } catch (e) { }
        }
        imported.podcastLearnings = backup.data.podcastLearnings.length;
      }

      res.json({ 
        message: "داده‌ها با موفقیت وارد شدند",
        imported 
      });
    } catch (error) {
      console.error("Import error:", error);
      res.status(500).json({ message: "خطا در وارد کردن داده‌ها" });
    }
  });

  app.get("/api/backup/export/learning", async (_req, res) => {
    try {
      const [
        allAiSkills,
        allLearningLogs,
        allPodcastLearnings,
        allTrainingCorrections,
        allConversationLearnings,
        allTrainingPresets,
      ] = await Promise.all([
        db.select().from(aiSkillsTable),
        db.select().from(aiLearningLogsTable),
        db.select().from(podcastLearningsTable),
        db.select().from(trainingCorrectionsTable),
        db.select().from(conversationLearningsTable),
        db.select().from(trainingPresetsTable),
      ]);

      const backup = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        type: "learning-only",
        system: "DebtAI-BankShahr",
        data: {
          aiSkills: allAiSkills,
          learningLogs: allLearningLogs,
          podcastLearnings: allPodcastLearnings,
          trainingCorrections: allTrainingCorrections,
          conversationLearnings: allConversationLearnings,
          trainingPresets: allTrainingPresets,
        }
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="debtai-learning-${new Date().toISOString().split('T')[0]}.json"`);
      res.json(backup);
    } catch (error) {
      console.error("Learning export error:", error);
      res.status(500).json({ message: "خطا در خروجی گرفتن از داده‌های یادگیری" });
    }
  });

  // Seed Data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const customers = await storage.getCustomers();
  if (customers.length === 0) {
    await storage.createCustomer({
      name: "Ali Rezaei",
      phoneNumber: "+989123456789",
      debtAmount: "5000000",
      currency: "IRR",
      status: "pending",
      riskScore: 20,
      notes: "First notice sent via SMS."
    });
    await storage.createCustomer({
      name: "Sara Ahmadi",
      phoneNumber: "+989187654321",
      debtAmount: "12000000",
      currency: "IRR",
      status: "unreachable",
      riskScore: 85,
      notes: "Has not answered last 3 calls."
    });
    await storage.createCustomer({
      name: "Mohammad Karimi",
      phoneNumber: "+989350001122",
      debtAmount: "850000",
      currency: "IRR",
      status: "promised_to_pay",
      riskScore: 10,
      notes: "Promised to pay by next Monday."
    });
  }
}
