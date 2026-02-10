
import { pgTable, text, serial, integer, boolean, timestamp, jsonb, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/chat";

// === TABLE DEFINITIONS ===

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  nationalId: text("national_id"), // کد ملی
  name: text("name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  
  // === اطلاعات جمعیت‌شناختی (Demographic Information) ===
  birthDate: timestamp("birth_date"), // تاریخ تولد
  age: integer("age"), // سن
  gender: text("gender"), // male, female, other - جنسیت
  
  // شغل و درآمد (Occupation & Income)
  occupation: text("occupation"), // شغل
  occupationCategory: text("occupation_category"), // employee, self_employed, retired, unemployed, student, business_owner
  employerName: text("employer_name"), // نام کارفرما
  workExperience: integer("work_experience"), // سابقه کاری (سال)
  monthlyIncome: decimal("monthly_income"), // درآمد ماهانه
  incomeLevel: text("income_level"), // low, medium, high, very_high
  incomeSource: text("income_source"), // salary, business, rental, investment, pension
  
  // تحصیلات (Education)
  educationLevel: text("education_level"), // illiterate, elementary, high_school, diploma, bachelor, master, phd
  fieldOfStudy: text("field_of_study"), // رشته تحصیلی
  
  // محل تولد و سکونت (Location)
  birthPlace: text("birth_place"), // محل تولد
  birthProvince: text("birth_province"), // استان محل تولد
  currentCity: text("current_city"), // شهر محل سکونت
  currentProvince: text("current_province"), // استان محل سکونت
  currentRegion: text("current_region"), // منطقه شهری (1-22 برای تهران)
  neighborhood: text("neighborhood"), // محله
  addressType: text("address_type"), // owned, rented, family, other
  residenceYears: integer("residence_years"), // سال‌های سکونت
  
  // وضعیت تأهل و خانواده (Marital & Family)
  maritalStatus: text("marital_status"), // single, married, divorced, widowed
  numberOfChildren: integer("number_of_children").default(0), // تعداد فرزندان
  numberOfDependents: integer("number_of_dependents").default(0), // تعداد افراد تحت تکفل
  spouseOccupation: text("spouse_occupation"), // شغل همسر
  spouseIncome: decimal("spouse_income"), // درآمد همسر
  
  // اطلاعات شعبه (Branch Information)
  branchCode: text("branch_code"), // کد شعبه
  branchName: text("branch_name"), // نام شعبه
  branchCity: text("branch_city"), // شهر شعبه
  branchRegion: text("branch_region"), // منطقه شعبه
  customerSince: timestamp("customer_since"), // تاریخ مشتری شدن
  
  // انواع تسهیلات (Facility Types)
  facilityTypes: text("facility_types").array(), // personal_loan, mortgage, car_loan, business_loan, credit_card, overdraft
  activeFacilitiesCount: integer("active_facilities_count").default(1), // تعداد تسهیلات فعال
  totalFacilitiesValue: decimal("total_facilities_value"), // ارزش کل تسهیلات
  
  // سابقه اعتباری (Credit History)
  creditScore: integer("credit_score"), // امتیاز اعتباری (300-850)
  hasOtherBankLoans: boolean("has_other_bank_loans").default(false), // بدهی به سایر بانک‌ها
  otherBankLoansAmount: decimal("other_bank_loans_amount"), // مبلغ بدهی سایر بانک‌ها
  hasBounceCheck: boolean("has_bounce_check").default(false), // سابقه چک برگشتی
  bounceCheckCount: integer("bounce_check_count").default(0), // تعداد چک برگشتی
  
  // === Loan/Credit Details (جزئیات تسهیلات) ===
  totalLoanAmount: decimal("total_loan_amount"), // مبلغ کل تسهیلات
  installmentAmount: decimal("installment_amount"), // مبلغ هر قسط
  totalInstallments: integer("total_installments"), // تعداد کل اقساط
  paidInstallments: integer("paid_installments").default(0), // اقساط پرداخت شده
  overdueInstallments: integer("overdue_installments").default(0), // اقساط معوق
  loanDueDate: timestamp("loan_due_date"), // تاریخ سررسید کل
  nextInstallmentDate: timestamp("next_installment_date"), // سررسید قسط بعدی
  
  // Current debt (بدهی فعلی - محاسبه از معوقات)
  debtAmount: decimal("debt_amount").notNull(), // مبلغ بدهی معوق
  currency: text("currency").default("IRR"), // تومان
  
  // Status & Risk
  status: text("status").default("pending"), // pending, contacted, promised_to_pay, paid, unreachable
  riskScore: integer("risk_score").default(0), // 0-100
  conversationTone: text("conversation_tone").default("friendly"), // friendly, formal, firm, legal_warning
  
  // Psychological Analysis (تحلیل روانشناختی)
  personalityType: text("personality_type"), // avoider, hardship, forgetful, negotiator, angry, disputer
  cooperationLevel: integer("cooperation_level").default(50), // 0-100 سطح همکاری
  paymentIntentScore: integer("payment_intent_score"), // 0-100 امتیاز قصد پرداخت
  emotionalState: text("emotional_state"), // calm, stressed, angry, defensive, cooperative
  communicationStyle: text("communication_style"), // direct, indirect, emotional, logical
  
  // === DISC Personality Framework (چارچوب شخصیتی DISC) ===
  discPersonality: text("disc_personality"), // D (Dominance), I (Influence), S (Steadiness), C (Conscientiousness)
  discTraits: text("disc_traits").array(), // سلطه‌گر، تأثیرگذار، ثابت‌قدم، تحلیلی، احساسی
  discDescription: text("disc_description"), // توضیح تیپ شخصیتی
  
  // Intent Analysis (تحلیل نیت واقعی)
  intentSignals: text("intent_signals").array(), // سیگنال‌های نیت (مقایسه قیمت، وقت‌کشی، قصد واقعی پرداخت)
  intentConfidence: integer("intent_confidence"), // 0-100 اطمینان به نیت تشخیص داده شده
  intentRationale: text("intent_rationale"), // دلیل تشخیص نیت
  
  // Pain Points (نقاط درد مشتری)
  painPoints: text("pain_points").array(), // موضوعات استرس‌زا در مکالمات
  mainPainPoint: text("main_pain_point"), // اصلی‌ترین نقطه درد
  painPointSeverity: integer("pain_point_severity"), // 0-100 شدت ناراحتی
  
  // Psychological Strategy (استراتژی روانی تماس بعدی)
  psychNextAction: text("psych_next_action"), // استراتژی پیشنهادی
  persuasionTechnique: text("persuasion_technique"), // تکنیک متقاعدسازی (empathy, social_proof, scarcity, authority)
  negotiationApproach: text("negotiation_approach"), // رویکرد مذاکره (soft, balanced, firm)
  
  // AI Analysis Results
  lastAnalysisSummary: text("last_analysis_summary"), // خلاصه آخرین تحلیل
  keyPhrases: text("key_phrases").array(), // عبارات کلیدی استفاده شده
  behaviorPatterns: text("behavior_patterns").array(), // الگوهای رفتاری
  suggestedStrategy: text("suggested_strategy"), // استراتژی پیشنهادی
  
  // Next Call Recommendations (پیشنهاد تماس بعدی)
  suggestedNextCallDate: timestamp("suggested_next_call_date"), // تاریخ پیشنهادی تماس بعدی
  suggestedNextCallTime: text("suggested_next_call_time"), // زمان پیشنهادی
  nextCallReasoning: text("next_call_reasoning"), // دلیل پیشنهاد
  suggestedNextTone: text("suggested_next_tone"), // لحن پیشنهادی برای تماس بعدی
  toneChangeReason: text("tone_change_reason"), // دلیل تغییر لحن
  
  // Payment Timing Patterns (الگوی زمانی پرداخت)
  preferredPaymentDays: integer("preferred_payment_days").array(), // روزهای ترجیحی ماه (1-31)
  preferredPaymentDayOfWeek: integer("preferred_payment_day_of_week"), // روز هفته (0-6)
  preferredPaymentHour: integer("preferred_payment_hour"), // ساعت ترجیحی (0-23)
  averagePaymentDelay: integer("average_payment_delay").default(0), // میانگین تأخیر به روز
  paymentReliabilityScore: integer("payment_reliability_score").default(50), // امتیاز قابلیت اطمینان (0-100)
  lastPaymentDate: timestamp("last_payment_date"), // آخرین تاریخ پرداخت
  totalPaymentsCount: integer("total_payments_count").default(0), // تعداد کل پرداخت‌ها
  onTimePaymentsCount: integer("on_time_payments_count").default(0), // تعداد پرداخت‌های به‌موقع
  
  // Best Contact Time (بهترین زمان تماس)
  bestCallHourStart: integer("best_call_hour_start"), // شروع ساعت مناسب تماس
  bestCallHourEnd: integer("best_call_hour_end"), // پایان ساعت مناسب تماس
  bestCallDaysOfWeek: integer("best_call_days_of_week").array(), // روزهای مناسب هفته
  callSuccessRate: jsonb("call_success_rate"), // نرخ موفقیت به تفکیک ساعت/روز
  
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const callLogs = pgTable("call_logs", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  transcript: text("transcript"),
  summary: text("summary"),
  sentiment: text("sentiment"), // positive, neutral, negative, angry
  agreedPaymentDate: timestamp("agreed_payment_date"),
  
  // Sentiment Timeline (روند احساسات در طول مکالمه)
  sentimentStart: text("sentiment_start"), // احساس ابتدای تماس
  sentimentMiddle: text("sentiment_middle"), // احساس میانه تماس
  sentimentEnd: text("sentiment_end"), // احساس پایان تماس
  sentimentJourney: text("sentiment_journey"), // توصیف روند (improved, worsened, stable)
  emotionalTurningPoints: text("emotional_turning_points").array(), // نقاط چرخش احساسی
  
  // Agent Effectiveness (ارزیابی عملکرد کارشناس)
  agentPositiveActions: text("agent_positive_actions").array(), // اقدامات مثبت
  agentMistakes: text("agent_mistakes").array(), // اشتباهات روانشناختی
  agentEffectivenessScore: integer("agent_effectiveness_score"), // 0-100 امتیاز عملکرد
  agentImprovementTips: text("agent_improvement_tips").array(), // نکات بهبود
  
  // Pain Points Detected (نقاط درد تشخیص داده شده)
  detectedPainPoints: text("detected_pain_points").array(), // نقاط درد این تماس
  stressIndicators: text("stress_indicators").array(), // نشانه‌های استرس
  
  // Call Outcome Analysis
  callResult: text("call_result"), // success, partial, failure, escalation
  commitmentExtracted: boolean("commitment_extracted").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Learning System - stores successful conversation patterns
export const conversationLearnings = pgTable("conversation_learnings", {
  id: serial("id").primaryKey(),
  customerResponse: text("customer_response").notNull(), // What customer said
  agentResponse: text("agent_response").notNull(), // What AI said
  responseType: text("response_type").notNull(), // greeting, objection, commitment, etc.
  wasSuccessful: boolean("was_successful").default(false), // Did it lead to payment?
  customerMood: text("customer_mood"), // positive, neutral, negative, angry
  conversionToPayment: boolean("conversion_to_payment").default(false),
  usageCount: integer("usage_count").default(1), // How many times this pattern was used
  successRate: decimal("success_rate").default("0"), // Success rate percentage
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment Promises - وعده‌های پرداخت مشتری
export const paymentPromises = pgTable("payment_promises", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  callLogId: integer("call_log_id"), // Reference to the call where promise was made
  
  promisedAmount: decimal("promised_amount").notNull(), // مبلغ وعده داده شده
  promisedDate: timestamp("promised_date").notNull(), // تاریخ وعده پرداخت
  
  status: text("status").default("pending"), // pending, fulfilled, broken, partial
  actualPaymentDate: timestamp("actual_payment_date"), // تاریخ واقعی پرداخت
  actualAmount: decimal("actual_amount"), // مبلغ واقعی پرداخت شده
  
  // Context
  customerStatement: text("customer_statement"), // جمله دقیق مشتری
  confidenceScore: integer("confidence_score"), // 0-100 میزان اطمینان به وعده
  
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment History - تاریخچه واریزهای مشتری (برای تحلیل الگوی زمانی)
export const paymentHistory = pgTable("payment_history", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  
  // Payment Details
  amount: decimal("amount").notNull(), // مبلغ واریزی
  paymentDate: timestamp("payment_date").notNull(), // تاریخ و زمان دقیق واریز
  
  // Timing Analysis Data
  dayOfWeek: integer("day_of_week"), // 0=یکشنبه تا 6=شنبه
  dayOfMonth: integer("day_of_month"), // 1-31
  hourOfDay: integer("hour_of_day"), // 0-23
  isWeekend: boolean("is_weekend").default(false), // آخر هفته بود؟
  isEndOfMonth: boolean("is_end_of_month").default(false), // آخر ماه بود؟
  
  // Payment Context
  paymentMethod: text("payment_method"), // atm, internet_bank, branch, card
  wasOnTime: boolean("was_on_time").default(true), // به موقع بود؟
  daysLate: integer("days_late").default(0), // روزهای تأخیر
  
  // Reference
  promiseId: integer("promise_id"), // رفرنس به وعده مرتبط
  installmentNumber: integer("installment_number"), // شماره قسط
  
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Conversation Analysis - تحلیل مکالمات
export const conversationAnalyses = pgTable("conversation_analyses", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  callLogId: integer("call_log_id").notNull(),
  
  // Sentiment Analysis
  overallSentiment: text("overall_sentiment"), // positive, neutral, negative, hostile
  sentimentScore: integer("sentiment_score"), // -100 to 100
  
  // Payment Intent Analysis
  paymentIntentScore: integer("payment_intent_score"), // 0-100
  intentIndicators: text("intent_indicators").array(), // نشانه‌های قصد پرداخت
  
  // Behavioral Patterns
  detectedPatterns: text("detected_patterns").array(), // الگوهای شناسایی شده
  excusesUsed: text("excuses_used").array(), // بهانه‌های استفاده شده
  cooperationIndicators: text("cooperation_indicators").array(), // نشانه‌های همکاری
  
  // Word/Phrase Analysis
  positiveKeywords: text("positive_keywords").array(), // کلمات مثبت
  negativeKeywords: text("negative_keywords").array(), // کلمات منفی
  commitmentPhrases: text("commitment_phrases").array(), // عبارات تعهدی
  
  // AI Summary
  aiSummary: text("ai_summary"), // خلاصه تحلیل
  suggestedNextAction: text("suggested_next_action"), // اقدام پیشنهادی
  riskAssessment: text("risk_assessment"), // ارزیابی ریسک
  
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===
// (Defined implicitly via customerId, explicit relations can be added if using query builder's with)

// === BASE SCHEMAS ===
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCallLogSchema = createInsertSchema(callLogs).omit({ id: true, createdAt: true }).extend({
  agreedPaymentDate: z.union([z.date(), z.string().transform((s) => new Date(s)), z.null()]).optional(),
});
export const insertPaymentPromiseSchema = createInsertSchema(paymentPromises).omit({ id: true, createdAt: true, updatedAt: true }).extend({
  promisedDate: z.union([z.date(), z.string().transform((s) => new Date(s))]),
});
export const insertPaymentHistorySchema = createInsertSchema(paymentHistory).omit({ id: true, createdAt: true }).extend({
  paymentDate: z.union([z.date(), z.string().transform((s) => new Date(s))]),
});
export const insertConversationAnalysisSchema = createInsertSchema(conversationAnalyses).omit({ id: true, createdAt: true });
export const insertLearningSchema = createInsertSchema(conversationLearnings).omit({ id: true, createdAt: true, updatedAt: true });

// === EXPLICIT API CONTRACT TYPES ===

// Base types
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type CallLog = typeof callLogs.$inferSelect;
export type InsertCallLog = z.infer<typeof insertCallLogSchema>;

export type ConversationLearning = typeof conversationLearnings.$inferSelect;
export type InsertConversationLearning = z.infer<typeof insertLearningSchema>;

export type PaymentPromise = typeof paymentPromises.$inferSelect;
export type InsertPaymentPromise = z.infer<typeof insertPaymentPromiseSchema>;

export type PaymentHistory = typeof paymentHistory.$inferSelect;
export type InsertPaymentHistory = z.infer<typeof insertPaymentHistorySchema>;

export type ConversationAnalysis = typeof conversationAnalyses.$inferSelect;
export type InsertConversationAnalysis = z.infer<typeof insertConversationAnalysisSchema>;

// Training Presets - for operator training before calls
export const trainingPresets = pgTable("training_presets", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  dialect: text("dialect").default("tehran"), // tehran, formal, custom
  dialectNotes: text("dialect_notes"), // Custom dialect instructions
  conversationStyle: text("conversation_style").default("standard"), // standard, aggressive, empathetic
  styleNotes: text("style_notes"), // Custom style instructions
  sampleCustomerName: text("sample_customer_name").default("آقای تست"),
  sampleDebtAmount: text("sample_debt_amount").default("۵,۰۰۰,۰۰۰"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTrainingPresetSchema = createInsertSchema(trainingPresets).omit({ id: true, createdAt: true });
export type TrainingPreset = typeof trainingPresets.$inferSelect;
export type InsertTrainingPreset = z.infer<typeof insertTrainingPresetSchema>;

// === STEP-BY-STEP OPERATOR TRAINING SYSTEM ===
// جلسات آموزش گام به گام اپراتور

export const trainingSessions = pgTable("training_sessions", {
  id: serial("id").primaryKey(),
  status: text("status").default("active"), // active, paused, completed
  scenario: text("scenario").default("debt_collection"), // debt_collection, follow_up, negotiation
  currentStage: integer("current_stage").default(0), // مرحله فعلی (0-9)
  totalSentences: integer("total_sentences").default(10), // تعداد کل جملات
  completedSentences: integer("completed_sentences").default(0), // جملات تکمیل شده
  
  // Learning Progress
  pronunciationCorrections: integer("pronunciation_corrections").default(0), // تعداد اصلاحات تلفظی
  structureCorrections: integer("structure_corrections").default(0), // تعداد اصلاحات ساختاری
  learningProgress: integer("learning_progress").default(0), // 0-100 پیشرفت یادگیری
  
  // Session Context
  customerName: text("customer_name").default("آقای احمدی"),
  debtAmount: text("debt_amount").default("۵ میلیون تومان"),
  dialect: text("dialect").default("tehrani"), // tehrani, formal, mixed
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// نوبت‌های آموزش (هر جمله یک نوبت)
export const trainingTurns = pgTable("training_turns", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  turnIndex: integer("turn_index").notNull(), // شماره نوبت (0-9)
  stage: text("stage").notNull(), // opening, empathy, negotiation, etc.
  
  // AI Generated Content
  aiSentence: text("ai_sentence").notNull(), // جمله تولید شده توسط AI
  aiSentenceOriginal: text("ai_sentence_original"), // نسخه اصلی قبل از اصلاح
  
  // Operator Feedback
  operatorFeedback: text("operator_feedback"), // بازخورد کلی اپراتور
  correctedSentence: text("corrected_sentence"), // جمله اصلاح شده
  isApproved: boolean("is_approved").default(false), // آیا تایید شده؟
  needsRetry: boolean("needs_retry").default(false), // آیا نیاز به تولید مجدد دارد؟
  
  // Retry Tracking
  retryCount: integer("retry_count").default(0), // تعداد دفعات تولید مجدد
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// اصلاحات آموزشی (تلفظ و ساختار)
export const trainingCorrections = pgTable("training_corrections", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id"),
  turnId: integer("turn_id"),
  
  // Correction Type
  correctionType: text("correction_type").notNull(), // pronunciation, structure, word_choice, grammar
  
  // Pronunciation Correction (اصلاح تلفظ)
  originalWord: text("original_word"), // کلمه اصلی
  correctedWord: text("corrected_word"), // تلفظ صحیح
  phoneticHint: text("phonetic_hint"), // راهنمای تلفظ
  
  // Structure Correction (اصلاح ساختار)
  originalPhrase: text("original_phrase"), // عبارت اصلی
  correctedPhrase: text("corrected_phrase"), // عبارت اصلاح شده
  correctionReason: text("correction_reason"), // دلیل اصلاح
  
  // Learning Application
  applyToFuture: boolean("apply_to_future").default(true), // اعمال در آینده
  usageCount: integer("usage_count").default(0), // تعداد استفاده
  successRate: integer("success_rate").default(0), // نرخ موفقیت 0-100
  
  // Tags
  category: text("category"), // formal_to_informal, dialect, politeness, directness
  priority: integer("priority").default(50), // 0-100 اولویت اعمال
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert Schemas
export const insertTrainingSessionSchema = createInsertSchema(trainingSessions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTrainingTurnSchema = createInsertSchema(trainingTurns).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTrainingCorrectionSchema = createInsertSchema(trainingCorrections).omit({ id: true, createdAt: true });

// Types
export type TrainingSession = typeof trainingSessions.$inferSelect;
export type InsertTrainingSession = z.infer<typeof insertTrainingSessionSchema>;

export type TrainingTurn = typeof trainingTurns.$inferSelect;
export type InsertTrainingTurn = z.infer<typeof insertTrainingTurnSchema>;

export type TrainingCorrection = typeof trainingCorrections.$inferSelect;
export type InsertTrainingCorrection = z.infer<typeof insertTrainingCorrectionSchema>;

// === LEARNING AI SYSTEM ===

// AI Skills - مهارت‌های AI با امتیاز مستقل
export const aiSkills = pgTable("ai_skills", {
  id: serial("id").primaryKey(),
  skillName: text("skill_name").notNull(), // calming, commitment_getting, summarizing, excuse_handling
  skillNameFa: text("skill_name_fa").notNull(), // آرام‌سازی، تعهدگیری، جمع‌بندی، عبور از بهانه
  currentScore: integer("current_score").default(50), // 0-100
  totalAttempts: integer("total_attempts").default(0),
  successfulAttempts: integer("successful_attempts").default(0),
  lastImprovement: timestamp("last_improvement"),
  weeklyTrend: text("weekly_trend").default("stable"), // improving, declining, stable
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Call Evaluations - ارزیابی Coach AI از هر تماس
export const callEvaluations = pgTable("call_evaluations", {
  id: serial("id").primaryKey(),
  callLogId: integer("call_log_id").notNull(),
  customerId: integer("customer_id").notNull(),
  
  // Skill Scores (0-100)
  calmingScore: integer("calming_score"), // آرام‌سازی
  commitmentScore: integer("commitment_score"), // تعهدگیری
  summarizingScore: integer("summarizing_score"), // جمع‌بندی
  excuseHandlingScore: integer("excuse_handling_score"), // عبور از بهانه
  empathyScore: integer("empathy_score"), // همدلی
  
  // Outcome Metrics
  callOutcome: text("call_outcome"), // payment_promise, commitment, partial_success, failure, escalated
  emotionImprovement: integer("emotion_improvement"), // -100 to 100 تغییر احساس مشتری
  commitmentClarity: integer("commitment_clarity"), // 0-100 وضوح تعهد گرفته شده
  
  // Issues Detected
  triggerPhrasesUsed: boolean("trigger_phrases_used").default(false), // جملات تحریک‌کننده
  legalViolation: boolean("legal_violation").default(false), // نقض قانون
  issueDetails: text("issue_details"), // جزئیات مشکلات
  
  // Coach Summary
  coachSummary: text("coach_summary"), // خلاصه ارزیابی
  improvementSuggestions: text("improvement_suggestions").array(), // پیشنهادات بهبود
  
  evaluatedAt: timestamp("evaluated_at").defaultNow(),
});

// Customer Learning Profiles - حافظه رفتاری هر مشتری
export const customerLearningProfiles = pgTable("customer_learning_profiles", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  
  // Communication Preferences
  preferredSentenceLength: text("preferred_sentence_length"), // short, medium, long
  respondsToEmpathy: boolean("responds_to_empathy").default(true),
  respondsToLogic: boolean("responds_to_logic").default(true),
  respondsToUrgency: boolean("responds_to_urgency").default(false),
  avoidLegalTerms: boolean("avoid_legal_terms").default(false),
  
  // Behavioral Patterns
  bestTimeToCall: text("best_time_to_call"), // morning, afternoon, evening
  paymentTrigger: text("payment_trigger"), // reminder, warning, empathy, deadline
  typicalExcuses: text("typical_excuses").array(), // بهانه‌های معمول
  effectiveCounters: text("effective_counters").array(), // پاسخ‌های موثر
  
  // Historical Performance
  totalCalls: integer("total_calls").default(0),
  successfulCalls: integer("successful_calls").default(0),
  brokenPromises: integer("broken_promises").default(0),
  
  // AI Notes
  aiNotes: text("ai_notes"), // یادداشت‌های AI درباره مشتری
  lastUpdated: timestamp("last_updated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Human Reviews - نمره‌دهی انسانی
export const humanReviews = pgTable("human_reviews", {
  id: serial("id").primaryKey(),
  callLogId: integer("call_log_id").notNull(),
  reviewerId: text("reviewer_id"), // شناسه مدیر/ناظر
  
  // Scores (1-5)
  overallScore: integer("overall_score").notNull(), // نمره کلی
  empathyScore: integer("empathy_score"), // همدلی
  professionalismScore: integer("professionalism_score"), // حرفه‌ای بودن
  effectivenessScore: integer("effectiveness_score"), // اثربخشی
  
  // Comparison with Coach
  coachScoreAtTime: integer("coach_score_at_time"), // نمره Coach در زمان ارزیابی
  disagreementNotes: text("disagreement_notes"), // یادداشت اختلاف نظر
  
  // Feedback
  positiveNotes: text("positive_notes"), // نکات مثبت
  improvementNotes: text("improvement_notes"), // نکات قابل بهبود
  
  reviewedAt: timestamp("reviewed_at").defaultNow(),
});

// System KPIs - شاخص‌های عملکرد کلی سیستم
export const systemKpis = pgTable("system_kpis", {
  id: serial("id").primaryKey(),
  
  // Core KPIs
  commitmentRate: decimal("commitment_rate").default("0"), // نرخ تعهد
  fulfillmentRate: decimal("fulfillment_rate").default("0"), // نرخ تحقق وعده
  repeatCallReduction: decimal("repeat_call_reduction").default("0"), // کاهش تماس تکراری
  emotionImprovement: decimal("emotion_improvement").default("0"), // بهبود احساس
  averageCallDuration: integer("average_call_duration").default(0), // میانگین طول تماس (ثانیه)
  firstCallResolution: decimal("first_call_resolution").default("0"), // حل در اولین تماس
  
  // Calculated over period
  periodType: text("period_type").default("daily"), // daily, weekly, monthly
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  
  // Metadata
  totalCallsAnalyzed: integer("total_calls_analyzed").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Voice Control Settings - تنظیمات صوتی
export const voiceControlSettings = pgTable("voice_control_settings", {
  id: serial("id").primaryKey(),
  
  // Voice Parameters
  speechRate: decimal("speech_rate").default("1.0"), // 0.5-2.0 سرعت صحبت
  pitch: decimal("pitch").default("1.0"), // 0.5-2.0 زیر و بمی صدا
  volume: decimal("volume").default("1.0"), // 0.0-1.0 بلندی صدا
  
  // Emotional Adjustments
  angryCustomerRate: decimal("angry_customer_rate").default("0.85"), // کاهش سرعت برای مشتری عصبانی
  anxiousCustomerRate: decimal("anxious_customer_rate").default("0.9"), // کاهش سرعت برای مشتری نگران
  cooperativeCustomerRate: decimal("cooperative_customer_rate").default("1.05"), // افزایش سرعت برای مشتری همکار
  
  // Pause Settings (milliseconds)
  shortPause: integer("short_pause").default(300), // مکث کوتاه
  mediumPause: integer("medium_pause").default(600), // مکث متوسط
  longPause: integer("long_pause").default(900), // مکث بلند
  
  // Filler Words
  useFillers: boolean("use_fillers").default(true), // استفاده از کلمات پر کننده
  fillerFrequency: decimal("filler_frequency").default("0.15"), // فراوانی استفاده 0-1
  
  isActive: boolean("is_active").default(true),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// AI Learning Log - تاریخچه یادگیری
export const aiLearningLogs = pgTable("ai_learning_logs", {
  id: serial("id").primaryKey(),
  
  // What was learned
  learningType: text("learning_type").notNull(), // skill_update, pattern_discovery, rule_adjustment
  skillAffected: text("skill_affected"), // Which skill was affected
  
  // Before/After
  previousValue: text("previous_value"), // مقدار قبلی
  newValue: text("new_value"), // مقدار جدید
  changeReason: text("change_reason"), // دلیل تغییر
  
  // Source
  sourceCallId: integer("source_call_id"), // از کدام تماس
  sourceType: text("source_type"), // coach_evaluation, human_review, outcome_analysis
  
  // Impact
  expectedImprovement: text("expected_improvement"), // پیش‌بینی بهبود
  actualImprovement: integer("actual_improvement"), // بهبود واقعی (پر می‌شود بعداً)
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for new tables
export const insertAiSkillSchema = createInsertSchema(aiSkills).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCallEvaluationSchema = createInsertSchema(callEvaluations).omit({ id: true, evaluatedAt: true });
export const insertCustomerLearningProfileSchema = createInsertSchema(customerLearningProfiles).omit({ id: true, createdAt: true, lastUpdated: true });
export const insertHumanReviewSchema = createInsertSchema(humanReviews).omit({ id: true, reviewedAt: true });
export const insertAiLearningLogSchema = createInsertSchema(aiLearningLogs).omit({ id: true, createdAt: true });
export const insertSystemKpiSchema = createInsertSchema(systemKpis).omit({ id: true, createdAt: true });
export const insertVoiceControlSettingsSchema = createInsertSchema(voiceControlSettings).omit({ id: true, updatedAt: true });

// Types for new tables
export type AiSkill = typeof aiSkills.$inferSelect;
export type InsertAiSkill = z.infer<typeof insertAiSkillSchema>;

export type CallEvaluation = typeof callEvaluations.$inferSelect;
export type InsertCallEvaluation = z.infer<typeof insertCallEvaluationSchema>;

export type CustomerLearningProfile = typeof customerLearningProfiles.$inferSelect;
export type InsertCustomerLearningProfile = z.infer<typeof insertCustomerLearningProfileSchema>;

export type HumanReview = typeof humanReviews.$inferSelect;
export type InsertHumanReview = z.infer<typeof insertHumanReviewSchema>;

export type AiLearningLog = typeof aiLearningLogs.$inferSelect;
export type InsertAiLearningLog = z.infer<typeof insertAiLearningLogSchema>;

export type SystemKpi = typeof systemKpis.$inferSelect;
export type InsertSystemKpi = z.infer<typeof insertSystemKpiSchema>;

export type VoiceControlSettings = typeof voiceControlSettings.$inferSelect;
export type InsertVoiceControlSettings = z.infer<typeof insertVoiceControlSettingsSchema>;

// Chat/AI types
export const chatRequestSchema = z.object({
  customerId: z.number().optional(),
  message: z.string(),
  context: z.array(z.object({
    role: z.enum(["system", "user", "assistant"]),
    content: z.string()
  })).optional(),
  mode: z.enum(["call", "training"]).default("call"),
  trainingPresetId: z.number().optional(),
  tone: z.enum(["friendly", "empathetic", "firm", "legal_warning"]).optional(),
  interrupted: z.boolean().optional(),
  interruptionCount: z.number().optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export interface ChatResponse {
  response: string; // The text to be spoken back
  action?: "end_call" | "schedule_payment" | "escalate";
  callEndType?: "goodbye" | "hangup"; // How the call ended
  updatedContext?: any[];
}

// === PODCAST LEARNING SYSTEM ===
// الگوهای یادگیری از پادکست (Learned Voice Patterns from Podcasts)
export const podcastLearnings = pgTable("podcast_learnings", {
  id: serial("id").primaryKey(),
  
  // Podcast Source
  sourceUrl: text("source_url").notNull(), // URL پادکست
  title: text("title").notNull(), // عنوان پادکست
  description: text("description"), // توضیحات
  duration: integer("duration"), // مدت زمان (ثانیه)
  language: text("language").default("fa"), // زبان
  
  // Audio Analysis Results (نتایج تحلیل صوتی)
  emotionBreakdown: jsonb("emotion_breakdown").$type<{
    emotion: string;
    persianLabel: string;
    percentage: number;
    timestamps: { start: number; end: number; }[];
  }[]>(), // تفکیک احساسات در طول پادکست
  
  dominantEmotion: text("dominant_emotion"), // احساس غالب
  emotionalRange: text("emotional_range"), // محدوده احساسی (monotone, varied, dynamic)
  
  // Voice Characteristics (ویژگی‌های صدا)
  voiceCharacteristics: jsonb("voice_characteristics").$type<{
    averagePitch: string; // low, medium, high
    pitchVariation: string; // stable, moderate, dynamic
    speakingRate: string; // slow, normal, fast
    pausePatterns: string; // frequent_pauses, moderate_pauses, minimal_pauses
    emphasisStyle: string; // strong, moderate, subtle
    clarity: string; // clear, moderate, unclear
  }>(),
  
  // Prosody Patterns (الگوهای آهنگین)
  prosodyPatterns: jsonb("prosody_patterns").$type<{
    pattern: string;
    description: string;
    examplePhrases: string[];
    frequency: number; // چند بار در پادکست
  }[]>(),
  
  // Effective Phrases (عبارات موثر)
  effectivePhrases: jsonb("effective_phrases").$type<{
    phrase: string;
    context: string;
    emotionalImpact: string;
    useCase: string; // empathy, negotiation, closing, greeting
  }[]>(),
  
  // Conversation Techniques (تکنیک‌های مکالمه)
  conversationTechniques: jsonb("conversation_techniques").$type<{
    technique: string;
    persianName: string;
    description: string;
    examples: string[];
    effectiveness: number; // 0-100
  }[]>(),
  
  // Cultural Elements (عناصر فرهنگی)
  culturalElements: jsonb("cultural_elements").$type<{
    element: string;
    type: string; // proverb, idiom, reference, politeness
    context: string;
    usage: string;
  }[]>(),
  
  // Dialect & Style (لهجه و سبک)
  dialectStyle: text("dialect_style"), // tehrani, formal, informal, academic
  formalityLevel: text("formality_level"), // very_formal, formal, casual, informal
  
  // Learning Metadata
  qualityScore: integer("quality_score"), // 0-100 کیفیت کلی برای یادگیری
  applicableScenarios: text("applicable_scenarios").array(), // سناریوهای کاربردی
  tags: text("tags").array(), // تگ‌ها
  
  // Timestamps
  analyzedAt: timestamp("analyzed_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schema
export const insertPodcastLearningSchema = createInsertSchema(podcastLearnings).omit({ 
  id: true, 
  analyzedAt: true, 
  createdAt: true 
});

// Types
export type PodcastLearning = typeof podcastLearnings.$inferSelect;
export type InsertPodcastLearning = z.infer<typeof insertPodcastLearningSchema>;
