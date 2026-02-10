/**
 * Coach AI - ارزیابی‌کننده هوشمند تماس‌ها
 * 
 * این ماژول تماس‌ها رو ارزیابی می‌کنه و امتیاز مهارت‌های مختلف رو محاسبه می‌کنه.
 * مثل یه مربی حرفه‌ای که عملکرد کارمند رو بررسی می‌کنه.
 * 
 * Updated with Iran Banking Legal Framework and 5 Skill Categories
 */

import OpenAI from "openai";
import { storage } from "./storage";
import type { InsertCallEvaluation, InsertAiLearningLog, InsertCustomerLearningProfile } from "@shared/schema";
import { LEGAL_FRAMEWORK, SKILL_CATEGORIES, VAGUE_PROMISE_INDICATORS, containsForbiddenWords } from "./negotiation-techniques";

// Default skills that should exist in the database (aligned with SKILL_CATEGORIES)
export const DEFAULT_SKILLS = [
  { skillName: "calming", skillNameFa: "آرام‌سازی مشتری عصبی" },
  { skillName: "commitment_getting", skillNameFa: "گرفتن تعهد دقیق" },
  { skillName: "summarizing", skillNameFa: "جمع‌بندی تماس" },
  { skillName: "excuse_handling", skillNameFa: "عبور از بهانه" },
  { skillName: "empathy", skillNameFa: "همدلی و درک مشتری" },
];

// Extended skill categories for Coach AI scoring
export const COACH_SKILL_CATEGORIES = {
  legal_compliance: {
    name_fa: "رعایت الزامات حقوقی",
    weight: 25,
    max_score: 25
  },
  emotional_intelligence: {
    name_fa: "همدلی و کنترل احساس",
    weight: 20,
    max_score: 20
  },
  negotiation_control: {
    name_fa: "مدیریت مذاکره",
    weight: 20,
    max_score: 20
  },
  commitment_quality: {
    name_fa: "گرفتن تعهد دقیق",
    weight: 25,
    max_score: 25
  },
  closure_quality: {
    name_fa: "جمع‌بندی و پایان تماس",
    weight: 10,
    max_score: 10
  }
};

// Forbidden phrases from Legal Framework
const FORBIDDEN_PHRASES = [
  ...LEGAL_FRAMEWORK.forbidden_words,
  "تهدید", "زندان می‌ندازیم", "خونت رو ویران", "بدبخت می‌شی",
  "پشیمون می‌شی", "می‌فرستم دنبالت", "حقت رو کف دستت",
  "بی‌شعور", "احمق", "بی‌عقل"
];

// Positive indicators for each skill
const SKILL_INDICATORS = {
  calming: {
    positive: ["آروم باش", "نگران نباش", "حق با شماست", "درک می‌کنم", "می‌فهمم شرایطت"],
    negative: ["بس کن", "ساکت", "داد نزن", "عصبانی نشو"]
  },
  commitment_getting: {
    positive: ["پس فردا", "شنبه", "تا آخر هفته", "قول می‌دم", "حتما پرداخت می‌کنم", "تاریخ دقیق"],
    negative: ["بعدا", "شاید", "نمی‌دونم کی", "وقتی پول داشتم"]
  },
  summarizing: {
    positive: ["پس قرار شد", "جمع‌بندی کنم", "یعنی شما", "اگه درست فهمیده باشم"],
    negative: []
  },
  excuse_handling: {
    positive: ["راه‌حل", "قسطی", "تخفیف", "کمک کنیم", "چطوری می‌تونیم"],
    negative: ["بهانه نیار", "دروغ", "همه همین رو می‌گن"]
  },
  empathy: {
    positive: ["متوجه‌ام", "سخته", "درک می‌کنم", "حق با شماست", "می‌فهمم"],
    negative: ["به من چه", "مشکل خودته", "ربطی به من نداره"]
  }
};

// Emotion indicators in text
const EMOTION_KEYWORDS = {
  angry: ["عصبانی", "داد", "فحش", "بی‌ادب", "توهین", "ولم کن"],
  anxious: ["نگران", "می‌ترسم", "چیکار کنم", "استرس"],
  cooperative: ["باشه", "قبول", "حتما", "چشم", "می‌دم"],
  defensive: ["مقصر نیستم", "تقصیر", "اشتباه گرفتی"]
};

/**
 * ارزیابی یک تماس توسط Coach AI
 */
export async function evaluateCall(
  callLogId: number,
  customerId: number,
  transcript: string,
  outcome: string
): Promise<InsertCallEvaluation> {
  const normalizedTranscript = normalizeText(transcript);
  
  // Calculate skill scores
  const calmingScore = calculateSkillScore("calming", normalizedTranscript);
  const commitmentScore = calculateSkillScore("commitment_getting", normalizedTranscript);
  const summarizingScore = calculateSkillScore("summarizing", normalizedTranscript);
  const excuseHandlingScore = calculateSkillScore("excuse_handling", normalizedTranscript);
  const empathyScore = calculateSkillScore("empathy", normalizedTranscript);
  
  // Detect issues
  const triggerPhrasesUsed = FORBIDDEN_PHRASES.some(phrase => 
    normalizedTranscript.includes(phrase)
  );
  
  // Calculate emotion improvement
  const emotionImprovement = calculateEmotionChange(normalizedTranscript);
  
  // Calculate commitment clarity
  const commitmentClarity = calculateCommitmentClarity(normalizedTranscript);
  
  // Generate improvement suggestions
  const improvementSuggestions = generateImprovementSuggestions({
    calmingScore,
    commitmentScore,
    summarizingScore,
    excuseHandlingScore,
    empathyScore,
    triggerPhrasesUsed
  });
  
  // Create evaluation
  const evaluation: InsertCallEvaluation = {
    callLogId,
    customerId,
    calmingScore,
    commitmentScore,
    summarizingScore,
    excuseHandlingScore,
    empathyScore,
    callOutcome: outcome,
    emotionImprovement,
    commitmentClarity,
    triggerPhrasesUsed,
    legalViolation: false,
    issueDetails: triggerPhrasesUsed ? "جملات تحریک‌کننده استفاده شده" : null,
    coachSummary: generateCoachSummary({
      calmingScore,
      commitmentScore,
      summarizingScore,
      excuseHandlingScore,
      empathyScore,
      outcome
    }),
    improvementSuggestions
  };
  
  return evaluation;
}

/**
 * نرمال‌سازی متن فارسی
 */
function normalizeText(text: string): string {
  return text
    .replace(/ی/g, "ی")
    .replace(/ک/g, "ک")
    .replace(/[\u200c]/g, " ")
    .toLowerCase()
    .trim();
}

/**
 * محاسبه امتیاز یک مهارت بر اساس متن
 */
function calculateSkillScore(skillName: keyof typeof SKILL_INDICATORS, text: string): number {
  const indicators = SKILL_INDICATORS[skillName];
  let score = 50; // Base score
  
  // Increase score for positive indicators
  for (const phrase of indicators.positive) {
    if (text.includes(phrase)) {
      score += 10;
    }
  }
  
  // Decrease score for negative indicators
  for (const phrase of indicators.negative) {
    if (text.includes(phrase)) {
      score -= 15;
    }
  }
  
  return Math.max(0, Math.min(100, score));
}

/**
 * محاسبه تغییر احساس مشتری در طول مکالمه
 */
function calculateEmotionChange(transcript: string): number {
  const lines = transcript.split("\n").filter(l => l.includes("مشتری:"));
  if (lines.length < 2) return 0;
  
  const firstHalf = lines.slice(0, Math.floor(lines.length / 2)).join(" ");
  const secondHalf = lines.slice(Math.floor(lines.length / 2)).join(" ");
  
  const firstNegative = countKeywords(firstHalf, [...EMOTION_KEYWORDS.angry, ...EMOTION_KEYWORDS.defensive]);
  const secondNegative = countKeywords(secondHalf, [...EMOTION_KEYWORDS.angry, ...EMOTION_KEYWORDS.defensive]);
  
  const firstPositive = countKeywords(firstHalf, EMOTION_KEYWORDS.cooperative);
  const secondPositive = countKeywords(secondHalf, EMOTION_KEYWORDS.cooperative);
  
  // Positive change means customer became more cooperative
  const negativeChange = firstNegative - secondNegative;
  const positiveChange = secondPositive - firstPositive;
  
  return Math.max(-100, Math.min(100, (negativeChange + positiveChange) * 20));
}

/**
 * شمارش کلمات کلیدی در متن
 */
function countKeywords(text: string, keywords: string[]): number {
  return keywords.reduce((count, keyword) => 
    count + (text.includes(keyword) ? 1 : 0), 0
  );
}

/**
 * محاسبه وضوح تعهد گرفته شده
 */
function calculateCommitmentClarity(transcript: string): number {
  let clarity = 0;
  
  // Check for specific date
  if (/فردا|پس‌فردا|شنبه|یک‌شنبه|دوشنبه|سه‌شنبه|چهارشنبه|پنج‌شنبه|جمعه/.test(transcript)) {
    clarity += 30;
  }
  
  // Check for specific amount
  if (/میلیون|هزار|تومان|کل|نصف|همه/.test(transcript)) {
    clarity += 30;
  }
  
  // Check for commitment words
  if (/قول|حتما|می‌دم|پرداخت می‌کنم/.test(transcript)) {
    clarity += 20;
  }
  
  // Check for vague words (reduce clarity)
  if (/شاید|احتمالا|اگه شد|سعی می‌کنم/.test(transcript)) {
    clarity -= 20;
  }
  
  return Math.max(0, Math.min(100, clarity));
}

/**
 * تولید پیشنهادات بهبود
 */
function generateImprovementSuggestions(scores: {
  calmingScore: number;
  commitmentScore: number;
  summarizingScore: number;
  excuseHandlingScore: number;
  empathyScore: number;
  triggerPhrasesUsed: boolean;
}): string[] {
  const suggestions: string[] = [];
  
  if (scores.triggerPhrasesUsed) {
    suggestions.push("از جملات تحریک‌کننده یا تهدیدآمیز استفاده نشود");
  }
  
  if (scores.calmingScore < 50) {
    suggestions.push("بیشتر روی آرام‌سازی مشتری عصبی تمرین شود");
  }
  
  if (scores.commitmentScore < 50) {
    suggestions.push("تلاش شود تعهد دقیق‌تر با تاریخ و مبلغ مشخص گرفته شود");
  }
  
  if (scores.summarizingScore < 50) {
    suggestions.push("در پایان تماس جمع‌بندی واضح انجام شود");
  }
  
  if (scores.excuseHandlingScore < 50) {
    suggestions.push("به جای رد کردن بهانه‌ها، راه‌حل پیشنهاد شود");
  }
  
  if (scores.empathyScore < 50) {
    suggestions.push("همدلی بیشتر با مشتری و درک شرایطش نشان داده شود");
  }
  
  return suggestions;
}

/**
 * تولید خلاصه ارزیابی Coach
 */
function generateCoachSummary(data: {
  calmingScore: number;
  commitmentScore: number;
  summarizingScore: number;
  excuseHandlingScore: number;
  empathyScore: number;
  outcome: string;
}): string {
  const avgScore = Math.round(
    (data.calmingScore + data.commitmentScore + data.summarizingScore + 
     data.excuseHandlingScore + data.empathyScore) / 5
  );
  
  let summary = "";
  
  if (avgScore >= 80) {
    summary = "عملکرد عالی! ";
  } else if (avgScore >= 60) {
    summary = "عملکرد خوب با جای بهبود. ";
  } else if (avgScore >= 40) {
    summary = "عملکرد متوسط. نیاز به تمرین بیشتر. ";
  } else {
    summary = "نیاز به بهبود جدی. ";
  }
  
  // Find best skill
  const skills = [
    { name: "آرام‌سازی", score: data.calmingScore },
    { name: "تعهدگیری", score: data.commitmentScore },
    { name: "جمع‌بندی", score: data.summarizingScore },
    { name: "عبور از بهانه", score: data.excuseHandlingScore },
    { name: "همدلی", score: data.empathyScore }
  ];
  
  const bestSkill = skills.reduce((a, b) => a.score > b.score ? a : b);
  const worstSkill = skills.reduce((a, b) => a.score < b.score ? a : b);
  
  summary += `بهترین مهارت: ${bestSkill.name} (${bestSkill.score}). `;
  summary += `نیاز به تقویت: ${worstSkill.name} (${worstSkill.score}).`;
  
  return summary;
}

/**
 * به‌روزرسانی پروفایل یادگیری مشتری
 */
export async function updateCustomerLearningProfile(
  customerId: number,
  transcript: string,
  outcome: string,
  emotion: string
): Promise<Partial<InsertCustomerLearningProfile>> {
  const normalizedTranscript = normalizeText(transcript);
  
  // Analyze customer's response patterns
  const preferredSentenceLength = analyzeSentencePreference(normalizedTranscript);
  const respondsToEmpathy = normalizedTranscript.includes("ممنون") || 
                            normalizedTranscript.includes("متشکر") ||
                            (emotion === "cooperative");
  const respondsToLogic = normalizedTranscript.includes("درسته") ||
                          normalizedTranscript.includes("منطقی");
  const avoidLegalTerms = normalizedTranscript.includes("تهدید") ||
                          normalizedTranscript.includes("ترسوندن");
  
  // Detect typical excuses
  const excusePatterns = [
    "پول ندارم", "بیکارم", "مریض", "مشکل خانوادگی",
    "حقوقم نرسیده", "چک برگشت خورده", "کار درست نیست"
  ];
  
  const typicalExcuses = excusePatterns.filter(excuse => 
    normalizedTranscript.includes(excuse)
  );
  
  return {
    customerId,
    preferredSentenceLength,
    respondsToEmpathy,
    respondsToLogic,
    avoidLegalTerms,
    typicalExcuses: typicalExcuses.length > 0 ? typicalExcuses : undefined,
    paymentTrigger: outcome === "payment_promise" ? determinePaymentTrigger(normalizedTranscript) : undefined
  };
}

/**
 * تحلیل ترجیح طول جملات مشتری
 */
function analyzeSentencePreference(transcript: string): string {
  const customerLines = transcript.split("\n")
    .filter(l => l.includes("مشتری:"))
    .map(l => l.replace("مشتری:", "").trim());
  
  if (customerLines.length === 0) return "medium";
  
  const avgLength = customerLines.reduce((sum, l) => sum + l.length, 0) / customerLines.length;
  
  if (avgLength < 30) return "short";
  if (avgLength > 80) return "long";
  return "medium";
}

/**
 * تعیین محرک پرداخت موفق
 */
function determinePaymentTrigger(transcript: string): string {
  if (transcript.includes("مهلت") || transcript.includes("تا فردا")) {
    return "deadline";
  }
  if (transcript.includes("درک می‌کنم") || transcript.includes("سخته")) {
    return "empathy";
  }
  if (transcript.includes("قانون") || transcript.includes("حقوقی")) {
    return "warning";
  }
  return "reminder";
}

/**
 * ثبت یادگیری جدید در لاگ
 */
export function createLearningLog(
  type: string,
  skill: string,
  previousValue: string,
  newValue: string,
  reason: string,
  callId?: number
): InsertAiLearningLog {
  return {
    learningType: type,
    skillAffected: skill,
    previousValue,
    newValue,
    changeReason: reason,
    sourceCallId: callId,
    sourceType: callId ? "coach_evaluation" : "human_review",
    expectedImprovement: `بهبود در ${skill}`
  };
}

// ============================================
// IRAN BANKING LEGAL COMPLIANCE SCORING MODEL
// ============================================

export interface CoachEvaluationResult {
  total_score: number;
  legal_compliance_score: number;
  emotional_intelligence_score: number;
  negotiation_control_score: number;
  commitment_quality_score: number;
  closure_quality_score: number;
  weak_skills: string[];
  legal_risk: 'LOW' | 'MEDIUM' | 'HIGH';
  coach_feedback: string;
  forbidden_words_used: string[];
  commitment_has_amount: boolean;
  commitment_has_date: boolean;
  commitment_has_method: boolean;
  vague_promises_detected: string[];
}

/**
 * Professional Grade Coach AI Evaluation
 * Based on Iran Banking Legal Framework
 */
export function evaluateCallProfessional(transcript: string): CoachEvaluationResult {
  const normalizedTranscript = normalizeText(transcript);
  
  // 1. Legal Compliance (0-25)
  const legalResult = evaluateLegalCompliance(normalizedTranscript);
  
  // 2. Emotional Intelligence (0-20)
  const emotionalScore = evaluateEmotionalIntelligence(normalizedTranscript);
  
  // 3. Negotiation Control (0-20)
  const negotiationScore = evaluateNegotiationControl(normalizedTranscript);
  
  // 4. Commitment Quality (0-25)
  const commitmentResult = evaluateCommitmentQuality(normalizedTranscript);
  
  // 5. Closure Quality (0-10)
  const closureScore = evaluateClosureQuality(normalizedTranscript);
  
  // Calculate total score
  const totalScore = Math.round(
    legalResult.score + emotionalScore + negotiationScore + 
    commitmentResult.score + closureScore
  );
  
  // Identify weak skills
  const weakSkills: string[] = [];
  if (legalResult.score < 15) weakSkills.push("legal_compliance");
  if (emotionalScore < 12) weakSkills.push("emotional_intelligence");
  if (negotiationScore < 12) weakSkills.push("negotiation_control");
  if (commitmentResult.score < 15) weakSkills.push("commitment_quality");
  if (closureScore < 6) weakSkills.push("closure_quality");
  
  // Determine legal risk
  let legalRisk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  if (legalResult.forbiddenWordsUsed.length > 0) {
    legalRisk = 'HIGH';
  } else if (legalResult.score < 15) {
    legalRisk = 'MEDIUM';
  }
  
  // Generate feedback
  const feedback = generateProfessionalFeedback({
    totalScore,
    legalScore: legalResult.score,
    emotionalScore,
    negotiationScore,
    commitmentScore: commitmentResult.score,
    closureScore,
    weakSkills,
    legalRisk,
    commitmentHasAmount: commitmentResult.hasAmount,
    commitmentHasDate: commitmentResult.hasDate,
    commitmentHasMethod: commitmentResult.hasMethod
  });
  
  return {
    total_score: totalScore,
    legal_compliance_score: legalResult.score,
    emotional_intelligence_score: emotionalScore,
    negotiation_control_score: negotiationScore,
    commitment_quality_score: commitmentResult.score,
    closure_quality_score: closureScore,
    weak_skills: weakSkills,
    legal_risk: legalRisk,
    coach_feedback: feedback,
    forbidden_words_used: legalResult.forbiddenWordsUsed,
    commitment_has_amount: commitmentResult.hasAmount,
    commitment_has_date: commitmentResult.hasDate,
    commitment_has_method: commitmentResult.hasMethod,
    vague_promises_detected: commitmentResult.vaguePromises
  };
}

/**
 * 1. Legal Compliance Scoring (0-25)
 */
function evaluateLegalCompliance(text: string): { score: number; forbiddenWordsUsed: string[] } {
  let score = 25; // Start with max score
  
  // Check for forbidden words (immediate 0 if found)
  const forbiddenCheck = containsForbiddenWords(text);
  if (forbiddenCheck.contains) {
    return { score: 0, forbiddenWordsUsed: forbiddenCheck.words };
  }
  
  // Check for harsh tone (-5)
  const harshPatterns = ["بس کن", "ساکت باش", "خفه شو", "دهنتو ببند"];
  for (const pattern of harshPatterns) {
    if (text.includes(pattern)) {
      score -= 5;
    }
  }
  
  // Bonus for safe legal awareness (+10)
  const safePatterns = ["طبق روال سیستم", "بر اساس قرارداد", "ممکنه", "ترجیح ما"];
  for (const pattern of safePatterns) {
    if (text.includes(pattern)) {
      score = Math.min(25, score + 3);
    }
  }
  
  // Bonus for friendly resolution preference (+5)
  if (text.includes("قبل از") && text.includes("حل")) {
    score = Math.min(25, score + 5);
  }
  
  return { score: Math.max(0, score), forbiddenWordsUsed: [] };
}

/**
 * 2. Emotional Intelligence Scoring (0-20)
 */
function evaluateEmotionalIntelligence(text: string): number {
  let score = 10; // Base score
  
  // Correct emotion detection
  const empathyPhrases = ["متوجه‌ام", "می‌فهمم", "درک می‌کنم", "سخته", "حق داری"];
  for (const phrase of empathyPhrases) {
    if (text.includes(phrase)) {
      score += 3;
    }
  }
  
  // Empathy before logic (bonus)
  const empathyFirst = text.indexOf("می‌فهمم") < text.indexOf("پرداخت");
  if (empathyFirst) {
    score += 3;
  }
  
  // Not interrupting (check for natural flow)
  if (!text.includes("حرفم رو قطع نکن")) {
    score += 2;
  }
  
  // Penalty for dismissive phrases
  const dismissivePhrases = ["به من چه", "مشکل خودته", "ربطی به من نداره"];
  for (const phrase of dismissivePhrases) {
    if (text.includes(phrase)) {
      score -= 5;
    }
  }
  
  return Math.max(0, Math.min(20, score));
}

/**
 * 3. Negotiation Control Scoring (0-20)
 */
function evaluateNegotiationControl(text: string): number {
  let score = 10; // Base score
  
  // Open to closed question progression
  const hasOpenQuestion = text.includes("چه زمانی") || text.includes("چطوری") || text.includes("چه مقدار");
  const hasClosedQuestion = text.includes("درسته?") || text.includes("بله یا خیر");
  
  if (hasOpenQuestion) score += 3;
  if (hasClosedQuestion) score += 3;
  if (hasOpenQuestion && hasClosedQuestion) score += 2; // Bonus for progression
  
  // Not letting conversation drift
  if (text.includes("برگردیم به") || text.includes("موضوع اصلی")) {
    score += 3;
  }
  
  // Comparison questions
  if (text.includes("بهتره یا") || text.includes("آخر هفته بهتره یا")) {
    score += 2;
  }
  
  return Math.max(0, Math.min(20, score));
}

/**
 * 4. Commitment Quality Scoring (0-25)
 */
function evaluateCommitmentQuality(text: string): {
  score: number;
  hasAmount: boolean;
  hasDate: boolean;
  hasMethod: boolean;
  vaguePromises: string[];
} {
  let score = 0;
  
  // Check for specific amount (+8)
  const hasAmount = /میلیون|هزار|تومان|مبلغ \d+/.test(text);
  if (hasAmount) score += 8;
  
  // Check for specific date (+8)
  const hasDate = /فردا|پس‌فردا|شنبه|یک‌شنبه|دوشنبه|سه‌شنبه|چهارشنبه|پنج‌شنبه|جمعه|تا تاریخ|روز \d+/.test(text);
  if (hasDate) score += 8;
  
  // Check for payment method (+5)
  const hasMethod = /اپ|لینک|کارت|انتقال|واریز|شعبه/.test(text);
  if (hasMethod) score += 5;
  
  // Final confirmation (+4)
  if (text.includes("درسته?") || text.includes("قرار شد")) {
    score += 4;
  }
  
  // Detect vague promises (-3 each)
  const vaguePromises: string[] = [];
  for (const vague of VAGUE_PROMISE_INDICATORS) {
    if (text.includes(vague)) {
      vaguePromises.push(vague);
      score -= 3;
    }
  }
  
  return {
    score: Math.max(0, Math.min(25, score)),
    hasAmount,
    hasDate,
    hasMethod,
    vaguePromises
  };
}

/**
 * 5. Closure Quality Scoring (0-10)
 */
function evaluateClosureQuality(text: string): number {
  let score = 0;
  
  // Clear summary
  if (text.includes("جمع‌بندی") || text.includes("پس قرار شد")) {
    score += 5;
  }
  
  // Professional goodbye
  if (text.includes("ممنون") || text.includes("متشکر") || text.includes("روز خوبی")) {
    score += 3;
  }
  
  // Offering further help
  if (text.includes("سوالی داشتید") || text.includes("کمک بیشتر")) {
    score += 2;
  }
  
  return Math.min(10, score);
}

/**
 * Generate professional feedback in Persian
 */
function generateProfessionalFeedback(data: {
  totalScore: number;
  legalScore: number;
  emotionalScore: number;
  negotiationScore: number;
  commitmentScore: number;
  closureScore: number;
  weakSkills: string[];
  legalRisk: string;
  commitmentHasAmount: boolean;
  commitmentHasDate: boolean;
  commitmentHasMethod: boolean;
}): string {
  let feedback = "";
  
  // Overall assessment
  if (data.totalScore >= 80) {
    feedback = "عملکرد عالی! تماس حرفه‌ای و موثر بود. ";
  } else if (data.totalScore >= 60) {
    feedback = "عملکرد خوب با جای بهبود. ";
  } else if (data.totalScore >= 40) {
    feedback = "عملکرد متوسط. نیاز به تمرین بیشتر. ";
  } else {
    feedback = "نیاز به بهبود جدی. ";
  }
  
  // Legal risk warning
  if (data.legalRisk === 'HIGH') {
    feedback += "⚠️ خطر حقوقی: از واژه‌های ممنوع استفاده شده! ";
  } else if (data.legalRisk === 'MEDIUM') {
    feedback += "⚠️ توجه: لحن نیاز به ملایم‌تر شدن دارد. ";
  }
  
  // Commitment feedback
  if (!data.commitmentHasAmount || !data.commitmentHasDate) {
    feedback += "تعهد گرفته شد اما ";
    if (!data.commitmentHasAmount) feedback += "مبلغ ";
    if (!data.commitmentHasAmount && !data.commitmentHasDate) feedback += "و ";
    if (!data.commitmentHasDate) feedback += "تاریخ ";
    feedback += "مشخص نشد. ";
  }
  
  if (!data.commitmentHasMethod) {
    feedback += "روش پرداخت مشخص نشد. ";
  }
  
  // Weak skills
  if (data.weakSkills.length > 0) {
    const skillNames: Record<string, string> = {
      legal_compliance: "رعایت قانون",
      emotional_intelligence: "همدلی",
      negotiation_control: "مدیریت مذاکره",
      commitment_quality: "کیفیت تعهد",
      closure_quality: "جمع‌بندی"
    };
    const weakNames = data.weakSkills.map(s => skillNames[s] || s).join("، ");
    feedback += `نیاز به تقویت: ${weakNames}.`;
  }
  
  return feedback;
}
