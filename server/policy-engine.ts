/**
 * Policy Engine - موتور تصمیم‌گیری هوشمند
 * 
 * تصمیم‌گیری براساس Skill نه اسکریپت ثابت
 * این موتور براساس وضعیت مشتری و مهارت‌های AI تصمیم می‌گیره
 * 
 * Updated with Negotiation Techniques Database Integration
 */

import type { Customer, AiSkill, CustomerLearningProfile } from "@shared/schema";
import type { EmotionAnalysis, IntentAnalysis, CooperationAnalysis } from "./understanding-engine";
import { analyzeMessage } from "./understanding-engine";
import { 
  TECHNIQUES, 
  getAppropriateTechniques, 
  getRandomScript,
  LEGAL_FRAMEWORK,
  SITUATION_TECHNIQUES,
  type NegotiationTechnique 
} from "./negotiation-techniques";

// ==================== DECISION TYPES ====================

export type DecisionAction = 
  | "empathize" 
  | "ask_question" 
  | "present_solution" 
  | "get_commitment" 
  | "summarize" 
  | "legal_warning" 
  | "pause_and_listen"
  | "acknowledge"
  | "redirect"
  | "end_call";

export interface PolicyDecision {
  action: DecisionAction;
  priority: number; // 1-10
  reasoning: string;
  suggestedResponse: string;
  tone: "friendly" | "formal" | "firm" | "legal_warning";
  skillToUse: string;
  pauseDuration: number; // milliseconds
  useBackchannel: boolean;
  backchannelPhrase?: string;
}

export interface ConversationState {
  currentEmotion: EmotionAnalysis;
  currentIntent: IntentAnalysis;
  cooperation: CooperationAnalysis;
  conversationStage: "opening" | "discovery" | "negotiation" | "commitment" | "closing";
  turnsInStage: number;
  totalTurns: number;
  commitmentMade: boolean;
  objectionCount: number;
}

// ==================== SKILL-BASED RULES ====================

interface SkillRule {
  skillName: string;
  condition: (state: ConversationState, skills: Map<string, number>) => boolean;
  action: DecisionAction;
  priority: number;
  responseTemplate: string;
}

const SKILL_RULES: SkillRule[] = [
  {
    skillName: "calming",
    condition: (state) => state.currentEmotion.primaryEmotion === "angry",
    action: "empathize",
    priority: 10,
    responseTemplate: "می‌فهمم که ناراحتی. حق داری. بذار ببینم چطور می‌تونم کمکت کنم."
  },
  {
    skillName: "calming",
    condition: (state) => state.currentEmotion.primaryEmotion === "anxious",
    action: "empathize",
    priority: 9,
    responseTemplate: "نگران نباش، راه‌حل داریم. قراره با هم یه راهی پیدا کنیم."
  },
  {
    skillName: "empathy",
    condition: (state) => state.currentIntent.primaryIntent === "excuse",
    action: "acknowledge",
    priority: 8,
    responseTemplate: "درکت می‌کنم، شرایط سختی داری. ولی یه راه‌حل هست که فشار کمتری بهت وارد کنه."
  },
  {
    skillName: "commitment_getting",
    condition: (state) => 
      state.cooperation.level >= 60 && 
      state.conversationStage === "negotiation" &&
      !state.commitmentMade,
    action: "get_commitment",
    priority: 9,
    responseTemplate: "خب، کی می‌تونی پرداخت کنی؟ بگو دقیق که یادداشت کنم."
  },
  {
    skillName: "commitment_getting",
    condition: (state) => state.currentIntent.primaryIntent === "promise_payment",
    action: "get_commitment",
    priority: 10,
    responseTemplate: "عالیه! پس {date} {amount}. می‌تونم روت حساب کنم؟"
  },
  {
    skillName: "excuse_handling",
    condition: (state) => state.currentIntent.primaryIntent === "excuse" && state.objectionCount >= 2,
    action: "present_solution",
    priority: 8,
    responseTemplate: "ببین، چند تا راه داریم. می‌تونی قسطی بدی، یا درخواست امهال بدی که اقساطت سبک‌تر بشه."
  },
  {
    skillName: "excuse_handling",
    condition: (state) => state.currentIntent.primaryIntent === "refusal",
    action: "redirect",
    priority: 7,
    responseTemplate: "می‌فهمم که الان سخته. ولی حتی یه مبلغ کوچیک هم کمک می‌کنه که وضعت بدتر نشه."
  },
  {
    skillName: "summarizing",
    condition: (state) => state.conversationStage === "closing",
    action: "summarize",
    priority: 9,
    responseTemplate: "پس جمع‌بندی کنم: قرار شد {date} مبلغ {amount} رو واریز کنی. درسته؟"
  },
  {
    skillName: "empathy",
    condition: (state) => state.currentEmotion.primaryEmotion === "resigned",
    action: "empathize",
    priority: 8,
    responseTemplate: "می‌دونم که خسته شدی. ولی یه قدم کوچیک می‌تونه همه چیز رو عوض کنه."
  }
];

// ==================== POLICY ENGINE ====================

export class PolicyEngine {
  private skills: Map<string, number> = new Map();
  private customerProfile: CustomerLearningProfile | null = null;
  private conversationHistory: string[] = [];
  private currentState: ConversationState;

  constructor() {
    this.currentState = this.initializeState();
  }

  private initializeState(): ConversationState {
    return {
      currentEmotion: {
        primaryEmotion: "neutral",
        emotionIntensity: 50,
        emotionConfidence: 50,
        emotionTriggers: [],
        suggestedApproach: ""
      },
      currentIntent: {
        primaryIntent: "unknown",
        intentConfidence: 50,
        extractedDetails: {},
        suggestedResponse: ""
      },
      cooperation: {
        level: 50,
        trend: "stable",
        factors: { positiveSignals: [], negativeSignals: [] },
        prediction: ""
      },
      conversationStage: "opening",
      turnsInStage: 0,
      totalTurns: 0,
      commitmentMade: false,
      objectionCount: 0
    };
  }

  /**
   * تنظیم مهارت‌های AI
   */
  setSkills(skills: AiSkill[]): void {
    this.skills.clear();
    for (const skill of skills) {
      this.skills.set(skill.skillName, skill.currentScore ?? 50);
    }
  }

  /**
   * تنظیم پروفایل مشتری
   */
  setCustomerProfile(profile: CustomerLearningProfile | null): void {
    this.customerProfile = profile;
  }

  /**
   * پردازش پیام جدید و تصمیم‌گیری
   */
  processMessage(customerMessage: string): PolicyDecision {
    this.conversationHistory.push(customerMessage);
    this.currentState.totalTurns++;
    this.currentState.turnsInStage++;

    const analysis = analyzeMessage(customerMessage, this.conversationHistory.slice(0, -1));
    
    this.currentState.currentEmotion = analysis.emotion;
    this.currentState.currentIntent = analysis.intent;
    this.currentState.cooperation = analysis.cooperation;

    if (analysis.intent.primaryIntent === "excuse" || analysis.intent.primaryIntent === "refusal") {
      this.currentState.objectionCount++;
    }

    if (analysis.intent.primaryIntent === "promise_payment" || 
        (analysis.intent.extractedDetails.amount && analysis.intent.extractedDetails.date)) {
      this.currentState.commitmentMade = true;
    }

    this.updateConversationStage();

    return this.makeDecision();
  }

  /**
   * به‌روزرسانی مرحله مکالمه
   */
  private updateConversationStage(): void {
    const { totalTurns, commitmentMade, objectionCount, currentIntent, cooperation } = this.currentState;

    if (currentIntent.primaryIntent === "goodbye" || 
        (commitmentMade && this.currentState.turnsInStage >= 2)) {
      this.currentState.conversationStage = "closing";
      this.currentState.turnsInStage = 0;
    } else if (commitmentMade) {
      this.currentState.conversationStage = "commitment";
      this.currentState.turnsInStage = 0;
    } else if (totalTurns >= 3 || objectionCount >= 1 || cooperation.level >= 50) {
      if (this.currentState.conversationStage === "opening") {
        this.currentState.conversationStage = "discovery";
        this.currentState.turnsInStage = 0;
      } else if (totalTurns >= 5 || objectionCount >= 2) {
        this.currentState.conversationStage = "negotiation";
      }
    }
  }

  /**
   * تصمیم‌گیری براساس قوانین Skill
   */
  private makeDecision(): PolicyDecision {
    const applicableRules = SKILL_RULES
      .filter(rule => rule.condition(this.currentState, this.skills))
      .sort((a, b) => {
        const skillScoreA = this.skills.get(a.skillName) || 50;
        const skillScoreB = this.skills.get(b.skillName) || 50;
        const priorityA = a.priority * (1 + skillScoreA / 100);
        const priorityB = b.priority * (1 + skillScoreB / 100);
        return priorityB - priorityA;
      });

    if (applicableRules.length === 0) {
      return this.getDefaultDecision();
    }

    const selectedRule = applicableRules[0];
    const skillScore = this.skills.get(selectedRule.skillName) || 50;

    let tone: PolicyDecision["tone"] = "friendly";
    if (this.currentState.conversationStage === "closing" || this.currentState.currentEmotion.primaryEmotion === "cooperative") {
      tone = "friendly";
    } else if (this.currentState.objectionCount >= 3) {
      tone = "firm";
    } else if (this.currentState.cooperation.level < 30) {
      tone = "formal";
    }

    const currentIntent = this.currentState.currentIntent;
    let response = selectedRule.responseTemplate;
    if (currentIntent.extractedDetails.amount) {
      response = response.replace("{amount}", this.formatAmount(currentIntent.extractedDetails.amount));
    }
    if (currentIntent.extractedDetails.date) {
      response = response.replace("{date}", currentIntent.extractedDetails.date);
    }

    let pauseDuration = 500;
    if (this.currentState.currentEmotion.primaryEmotion === "angry") {
      pauseDuration = 900;
    } else if (this.currentState.currentEmotion.primaryEmotion === "anxious") {
      pauseDuration = 700;
    }

    const useBackchannel = skillScore >= 60 && Math.random() < 0.3;
    const backchannelPhrases = ["بله", "متوجه‌ام", "می‌فهمم", "آره"];

    return {
      action: selectedRule.action,
      priority: selectedRule.priority,
      reasoning: `قانون ${selectedRule.skillName} اعمال شد. امتیاز مهارت: ${skillScore}`,
      suggestedResponse: response,
      tone,
      skillToUse: selectedRule.skillName,
      pauseDuration,
      useBackchannel,
      backchannelPhrase: useBackchannel ? backchannelPhrases[Math.floor(Math.random() * backchannelPhrases.length)] : undefined
    };
  }

  /**
   * تصمیم پیش‌فرض
   */
  private getDefaultDecision(): PolicyDecision {
    const stage = this.currentState.conversationStage;
    
    if (stage === "opening") {
      return {
        action: "ask_question",
        priority: 5,
        reasoning: "شروع مکالمه با سؤال باز",
        suggestedResponse: "سلام، وقتتون بخیر. می‌خواستم ببینم شرایطتون الان چطوره.",
        tone: "friendly",
        skillToUse: "empathy",
        pauseDuration: 500,
        useBackchannel: false
      };
    } else if (stage === "discovery") {
      return {
        action: "ask_question",
        priority: 5,
        reasoning: "کشف نیازها و مشکلات",
        suggestedResponse: "ببین، یه مبلغی معوق مونده. چطور می‌تونیم حلش کنیم؟",
        tone: "friendly",
        skillToUse: "empathy",
        pauseDuration: 500,
        useBackchannel: false
      };
    } else if (stage === "negotiation") {
      return {
        action: "present_solution",
        priority: 6,
        reasoning: "ارائه راه‌حل",
        suggestedResponse: "چند تا راه داریم. می‌تونی قسطی بدی یا درخواست امهال بدی.",
        tone: "formal",
        skillToUse: "excuse_handling",
        pauseDuration: 600,
        useBackchannel: false
      };
    } else {
      return {
        action: "summarize",
        priority: 7,
        reasoning: "جمع‌بندی مکالمه",
        suggestedResponse: "خب، بذار جمع‌بندی کنم...",
        tone: "friendly",
        skillToUse: "summarizing",
        pauseDuration: 500,
        useBackchannel: false
      };
    }
  }

  /**
   * فرمت کردن مبلغ
   */
  private formatAmount(amount: number): string {
    if (amount >= 1000000) {
      return `${Math.floor(amount / 1000000)} میلیون`;
    }
    return `${amount.toLocaleString()} تومان`;
  }

  /**
   * گرفتن وضعیت فعلی مکالمه
   */
  getState(): ConversationState {
    return { ...this.currentState };
  }

  /**
   * ریست کردن برای مکالمه جدید
   */
  reset(): void {
    this.currentState = this.initializeState();
    this.conversationHistory = [];
  }
}

/**
 * ایجاد یک instance از Policy Engine
 */
export function createPolicyEngine(): PolicyEngine {
  return new PolicyEngine();
}

// ==================== TECHNIQUE-BASED DECISION MAKING ====================

export interface TechniqueDecision {
  technique: NegotiationTechnique;
  script: string;
  reasoning: string;
  alternativeTechniques: NegotiationTechnique[];
}

/**
 * Get recommended technique based on conversation state
 */
export function getRecommendedTechnique(
  emotion: string,
  intent: string,
  stage: string,
  failedAttempts: number = 0,
  context?: Record<string, string>
): TechniqueDecision | null {
  const techniques = getAppropriateTechniques(emotion, intent, stage, failedAttempts);
  
  if (techniques.length === 0) {
    return null;
  }
  
  const selectedTechnique = techniques[0];
  const script = getRandomScript(selectedTechnique.id, context);
  
  return {
    technique: selectedTechnique,
    script: script || selectedTechnique.scripts[0],
    reasoning: `تکنیک ${selectedTechnique.name_fa} انتخاب شد براساس: احساس=${emotion}, نیت=${intent}, مرحله=${stage}`,
    alternativeTechniques: techniques.slice(1, 4)
  };
}

/**
 * Get situation-specific technique sequence
 */
export function getSituationTechniques(situation: string): typeof SITUATION_TECHNIQUES[number] | null {
  return SITUATION_TECHNIQUES.find(s => 
    s.situation.includes(situation) || situation.includes(s.situation)
  ) || null;
}

/**
 * Validate response against legal framework
 */
export function validateResponse(response: string): {
  isValid: boolean;
  violations: string[];
  suggestions: string[];
} {
  const violations: string[] = [];
  const suggestions: string[] = [];
  
  // Check for forbidden words
  for (const word of LEGAL_FRAMEWORK.forbidden_words) {
    if (response.includes(word)) {
      violations.push(`استفاده از واژه ممنوع: "${word}"`);
    }
  }
  
  // Check for allowed patterns
  const hasAllowedPattern = LEGAL_FRAMEWORK.allowed_words.some(word => 
    response.includes(word)
  );
  
  if (!hasAllowedPattern && violations.length === 0) {
    suggestions.push("استفاده از عبارات قانونی-ایمن مثل «طبق روال سیستم» توصیه می‌شود");
  }
  
  return {
    isValid: violations.length === 0,
    violations,
    suggestions
  };
}

// ==================== AUTO-LEARNING CYCLE ====================

export interface LearningCycleResult {
  callLogId: number;
  evaluationCreated: boolean;
  skillsUpdated: string[];
  kpisAffected: string[];
  learningLogsCreated: number;
}

/**
 * اجرای چرخه یادگیری خودکار بعد از هر تماس
 */
export async function runAutoLearningCycle(
  callLogId: number,
  customerId: number,
  transcript: string,
  outcome: string,
  evaluateCall: (id: number, cid: number, t: string, o: string) => Promise<any>,
  updateSkill: (name: string, score: number) => Promise<void>,
  createLog: (log: any) => Promise<void>
): Promise<LearningCycleResult> {
  const result: LearningCycleResult = {
    callLogId,
    evaluationCreated: false,
    skillsUpdated: [],
    kpisAffected: [],
    learningLogsCreated: 0
  };

  try {
    const evaluation = await evaluateCall(callLogId, customerId, transcript, outcome);
    result.evaluationCreated = true;

    const skillScores = [
      { name: "calming", score: evaluation.calmingScore },
      { name: "commitment_getting", score: evaluation.commitmentScore },
      { name: "summarizing", score: evaluation.summarizingScore },
      { name: "excuse_handling", score: evaluation.excuseHandlingScore },
      { name: "empathy", score: evaluation.empathyScore }
    ];

    for (const skill of skillScores) {
      if (skill.score !== undefined) {
        await updateSkill(skill.name, skill.score);
        result.skillsUpdated.push(skill.name);
      }
    }

    await createLog({
      learningType: "auto_evaluation",
      skillAffected: "all",
      previousValue: "N/A",
      newValue: `Evaluated: ${result.skillsUpdated.join(", ")}`,
      changeReason: `چرخه یادگیری خودکار برای تماس ${callLogId}`,
      sourceCallId: callLogId,
      sourceType: "auto_learning_cycle",
      expectedImprovement: "بهبود مستمر مهارت‌ها"
    });
    result.learningLogsCreated++;

    result.kpisAffected = ["commitmentRate", "emotionImprovement"];

  } catch (error) {
    console.error("Error in auto-learning cycle:", error);
  }

  return result;
}
