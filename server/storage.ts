
import { db } from "./db";
import {
  customers,
  callLogs,
  conversationLearnings,
  trainingPresets,
  paymentPromises,
  conversationAnalyses,
  aiSkills,
  callEvaluations,
  customerLearningProfiles,
  humanReviews,
  aiLearningLogs,
  systemKpis,
  voiceControlSettings,
  podcastLearnings,
  trainingSessions,
  trainingTurns,
  trainingCorrections,
  type Customer,
  type InsertCustomer,
  type CallLog,
  type InsertCallLog,
  type ConversationLearning,
  type InsertConversationLearning,
  type TrainingPreset,
  type InsertTrainingPreset,
  type PaymentPromise,
  type InsertPaymentPromise,
  type ConversationAnalysis,
  type InsertConversationAnalysis,
  type AiSkill,
  type InsertAiSkill,
  type CallEvaluation,
  type InsertCallEvaluation,
  type CustomerLearningProfile,
  type InsertCustomerLearningProfile,
  type HumanReview,
  type InsertHumanReview,
  type AiLearningLog,
  type InsertAiLearningLog,
  type SystemKpi,
  type InsertSystemKpi,
  type VoiceControlSettings,
  type InsertVoiceControlSettings,
  type PodcastLearning,
  type InsertPodcastLearning,
  type TrainingSession,
  type InsertTrainingSession,
  type TrainingTurn,
  type InsertTrainingTurn,
  type TrainingCorrection,
  type InsertTrainingCorrection,
} from "@shared/schema";
import { eq, desc, sql, and, gt, gte } from "drizzle-orm";

export interface IStorage {
  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomerStatus(id: number, status: string): Promise<Customer>;
  updateCustomerTone(id: number, tone: string): Promise<Customer>;
  
  // Call Logs
  getCallLogs(customerId: number): Promise<CallLog[]>;
  getCallLogById(id: number): Promise<CallLog | undefined>;
  createCallLog(log: InsertCallLog): Promise<CallLog>;
  
  // Learning System
  saveLearning(learning: InsertConversationLearning): Promise<ConversationLearning>;
  getSuccessfulPatterns(responseType: string): Promise<ConversationLearning[]>;
  updateLearningSuccess(id: number, wasSuccessful: boolean): Promise<void>;
  
  // Training Presets
  getTrainingPresets(): Promise<TrainingPreset[]>;
  getTrainingPreset(id: number): Promise<TrainingPreset | undefined>;
  createTrainingPreset(preset: InsertTrainingPreset): Promise<TrainingPreset>;
  deleteTrainingPreset(id: number): Promise<void>;
  
  // Payment Promises
  getPaymentPromises(customerId: number): Promise<PaymentPromise[]>;
  createPaymentPromise(promise: InsertPaymentPromise): Promise<PaymentPromise>;
  updatePaymentPromiseStatus(id: number, status: string, actualAmount?: string, actualDate?: Date): Promise<PaymentPromise>;
  
  // Conversation Analysis
  getConversationAnalyses(customerId: number): Promise<ConversationAnalysis[]>;
  createConversationAnalysis(analysis: InsertConversationAnalysis): Promise<ConversationAnalysis>;
  
  // Customer Profile Updates
  updateCustomerProfile(id: number, updates: Partial<Customer>): Promise<Customer>;
  
  // === LEARNING AI SYSTEM ===
  
  // AI Skills
  getAiSkills(): Promise<AiSkill[]>;
  getAiSkill(skillName: string): Promise<AiSkill | undefined>;
  createAiSkill(skill: InsertAiSkill): Promise<AiSkill>;
  updateAiSkillScore(skillName: string, newScore: number, successful: boolean): Promise<AiSkill>;
  
  // Call Evaluations
  getCallEvaluations(customerId?: number): Promise<CallEvaluation[]>;
  getCallEvaluation(callLogId: number): Promise<CallEvaluation | undefined>;
  createCallEvaluation(evaluation: InsertCallEvaluation): Promise<CallEvaluation>;
  
  // Customer Learning Profiles
  getCustomerLearningProfile(customerId: number): Promise<CustomerLearningProfile | undefined>;
  upsertCustomerLearningProfile(profile: InsertCustomerLearningProfile): Promise<CustomerLearningProfile>;
  
  // Human Reviews
  getHumanReviews(callLogId?: number): Promise<HumanReview[]>;
  createHumanReview(review: InsertHumanReview): Promise<HumanReview>;
  getPendingReviewCalls(): Promise<CallLog[]>;
  
  // AI Learning Logs
  getAiLearningLogs(limit?: number): Promise<AiLearningLog[]>;
  createAiLearningLog(log: InsertAiLearningLog): Promise<AiLearningLog>;
  
  // Dashboard Stats
  getAiLearningStats(): Promise<{
    weeklyLearnings: number;
    skillImprovements: { skill: string; change: number }[];
    weakestSkill: string;
    strongestSkill: string;
  }>;
  
  // === PODCAST LEARNING SYSTEM ===
  getPodcastLearnings(): Promise<PodcastLearning[]>;
  getPodcastLearning(id: number): Promise<PodcastLearning | undefined>;
  createPodcastLearning(learning: InsertPodcastLearning): Promise<PodcastLearning>;
  deletePodcastLearning(id: number): Promise<void>;
  getPodcastLearningsByTag(tag: string): Promise<PodcastLearning[]>;
  getPodcastLearningsByScenario(scenario: string): Promise<PodcastLearning[]>;
  
  // === STEP-BY-STEP TRAINING SYSTEM ===
  // Training Sessions
  getTrainingSessions(): Promise<TrainingSession[]>;
  getTrainingSession(id: number): Promise<TrainingSession | undefined>;
  createTrainingSession(session: InsertTrainingSession): Promise<TrainingSession>;
  updateTrainingSession(id: number, updates: Partial<TrainingSession>): Promise<TrainingSession>;
  
  // Training Turns
  getTrainingTurns(sessionId: number): Promise<TrainingTurn[]>;
  getTrainingTurn(id: number): Promise<TrainingTurn | undefined>;
  createTrainingTurn(turn: InsertTrainingTurn): Promise<TrainingTurn>;
  updateTrainingTurn(id: number, updates: Partial<TrainingTurn>): Promise<TrainingTurn>;
  
  // Training Corrections (for learning)
  getTrainingCorrections(sessionId?: number): Promise<TrainingCorrection[]>;
  createTrainingCorrection(correction: InsertTrainingCorrection): Promise<TrainingCorrection>;
  getActiveCorrections(): Promise<TrainingCorrection[]>;
}

export class DatabaseStorage implements IStorage {
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers);
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(insertCustomer).returning();
    return customer;
  }

  async updateCustomerStatus(id: number, status: string): Promise<Customer> {
    const [updated] = await db
      .update(customers)
      .set({ status })
      .where(eq(customers.id, id))
      .returning();
    return updated;
  }

  async updateCustomerTone(id: number, tone: string): Promise<Customer> {
    const [updated] = await db
      .update(customers)
      .set({ conversationTone: tone })
      .where(eq(customers.id, id))
      .returning();
    return updated;
  }

  async getCallLogs(customerId: number): Promise<CallLog[]> {
    return await db
      .select()
      .from(callLogs)
      .where(eq(callLogs.customerId, customerId))
      .orderBy(desc(callLogs.createdAt));
  }

  async getCallLogById(id: number): Promise<CallLog | undefined> {
    const [log] = await db.select().from(callLogs).where(eq(callLogs.id, id));
    return log;
  }

  async createCallLog(insertLog: InsertCallLog): Promise<CallLog> {
    const [log] = await db.insert(callLogs).values(insertLog).returning();
    return log;
  }

  // Learning System Methods
  async saveLearning(learning: InsertConversationLearning): Promise<ConversationLearning> {
    const [saved] = await db.insert(conversationLearnings).values(learning).returning();
    return saved;
  }

  async getSuccessfulPatterns(responseType: string): Promise<ConversationLearning[]> {
    return await db
      .select()
      .from(conversationLearnings)
      .where(
        and(
          eq(conversationLearnings.responseType, responseType),
          gt(conversationLearnings.successRate, "50")
        )
      )
      .orderBy(desc(conversationLearnings.successRate))
      .limit(5);
  }

  async updateLearningSuccess(id: number, wasSuccessful: boolean): Promise<void> {
    const [current] = await db
      .select()
      .from(conversationLearnings)
      .where(eq(conversationLearnings.id, id));
    
    if (current) {
      const oldCount = current.usageCount || 1;
      const newCount = oldCount + 1;
      
      // Calculate old number of successes from stored success rate
      const oldSuccessRate = parseFloat(current.successRate || "0");
      const oldSuccessCount = Math.round((oldSuccessRate / 100) * oldCount);
      
      // Add 1 to success count ONLY if this call was successful
      const newSuccessCount = oldSuccessCount + (wasSuccessful ? 1 : 0);
      const newSuccessRate = (newSuccessCount / newCount) * 100;
      
      await db
        .update(conversationLearnings)
        .set({
          usageCount: newCount,
          successRate: newSuccessRate.toFixed(2),
          wasSuccessful: wasSuccessful || current.wasSuccessful,
          updatedAt: new Date()
        })
        .where(eq(conversationLearnings.id, id));
    }
  }
  
  // Training Presets
  async getTrainingPresets(): Promise<TrainingPreset[]> {
    return await db.select().from(trainingPresets).orderBy(desc(trainingPresets.createdAt));
  }
  
  async getTrainingPreset(id: number): Promise<TrainingPreset | undefined> {
    const [preset] = await db.select().from(trainingPresets).where(eq(trainingPresets.id, id));
    return preset;
  }
  
  async createTrainingPreset(preset: InsertTrainingPreset): Promise<TrainingPreset> {
    const [created] = await db.insert(trainingPresets).values(preset).returning();
    return created;
  }
  
  async deleteTrainingPreset(id: number): Promise<void> {
    await db.delete(trainingPresets).where(eq(trainingPresets.id, id));
  }
  
  // Payment Promises
  async getPaymentPromises(customerId: number): Promise<PaymentPromise[]> {
    return await db
      .select()
      .from(paymentPromises)
      .where(eq(paymentPromises.customerId, customerId))
      .orderBy(desc(paymentPromises.createdAt));
  }
  
  async createPaymentPromise(promise: InsertPaymentPromise): Promise<PaymentPromise> {
    const [created] = await db.insert(paymentPromises).values(promise).returning();
    return created;
  }
  
  async updatePaymentPromiseStatus(
    id: number, 
    status: string, 
    actualAmount?: string, 
    actualDate?: Date
  ): Promise<PaymentPromise> {
    const [updated] = await db
      .update(paymentPromises)
      .set({
        status,
        actualAmount: actualAmount || undefined,
        actualPaymentDate: actualDate || undefined,
        updatedAt: new Date()
      })
      .where(eq(paymentPromises.id, id))
      .returning();
    return updated;
  }
  
  // Conversation Analysis
  async getConversationAnalyses(customerId: number): Promise<ConversationAnalysis[]> {
    return await db
      .select()
      .from(conversationAnalyses)
      .where(eq(conversationAnalyses.customerId, customerId))
      .orderBy(desc(conversationAnalyses.createdAt));
  }
  
  async createConversationAnalysis(analysis: InsertConversationAnalysis): Promise<ConversationAnalysis> {
    const [created] = await db.insert(conversationAnalyses).values(analysis).returning();
    return created;
  }
  
  // Customer Profile Updates
  async updateCustomerProfile(id: number, updates: Partial<Customer>): Promise<Customer> {
    const [updated] = await db
      .update(customers)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return updated;
  }
  
  // === LEARNING AI SYSTEM IMPLEMENTATION ===
  
  // AI Skills
  async getAiSkills(): Promise<AiSkill[]> {
    return await db.select().from(aiSkills).orderBy(desc(aiSkills.currentScore));
  }
  
  async getAiSkill(skillName: string): Promise<AiSkill | undefined> {
    const [skill] = await db.select().from(aiSkills).where(eq(aiSkills.skillName, skillName));
    return skill;
  }
  
  async createAiSkill(skill: InsertAiSkill): Promise<AiSkill> {
    const [created] = await db.insert(aiSkills).values(skill).returning();
    return created;
  }
  
  async updateAiSkillScore(skillName: string, newScore: number, successful: boolean): Promise<AiSkill> {
    const skill = await this.getAiSkill(skillName);
    if (!skill) throw new Error(`Skill ${skillName} not found`);
    
    const totalAttempts = (skill.totalAttempts || 0) + 1;
    const successfulAttempts = (skill.successfulAttempts || 0) + (successful ? 1 : 0);
    
    // Calculate trend
    const oldScore = skill.currentScore || 50;
    let trend = "stable";
    if (newScore > oldScore + 5) trend = "improving";
    if (newScore < oldScore - 5) trend = "declining";
    
    const [updated] = await db
      .update(aiSkills)
      .set({
        currentScore: Math.max(0, Math.min(100, newScore)),
        totalAttempts,
        successfulAttempts,
        weeklyTrend: trend,
        lastImprovement: newScore > oldScore ? new Date() : skill.lastImprovement,
        updatedAt: new Date()
      })
      .where(eq(aiSkills.skillName, skillName))
      .returning();
    return updated;
  }
  
  // Call Evaluations
  async getCallEvaluations(customerId?: number): Promise<CallEvaluation[]> {
    if (customerId) {
      return await db
        .select()
        .from(callEvaluations)
        .where(eq(callEvaluations.customerId, customerId))
        .orderBy(desc(callEvaluations.evaluatedAt));
    }
    return await db.select().from(callEvaluations).orderBy(desc(callEvaluations.evaluatedAt));
  }
  
  async getCallEvaluation(callLogId: number): Promise<CallEvaluation | undefined> {
    const [evaluation] = await db
      .select()
      .from(callEvaluations)
      .where(eq(callEvaluations.callLogId, callLogId));
    return evaluation;
  }
  
  async createCallEvaluation(evaluation: InsertCallEvaluation): Promise<CallEvaluation> {
    const [created] = await db.insert(callEvaluations).values(evaluation).returning();
    return created;
  }
  
  // Customer Learning Profiles
  async getCustomerLearningProfile(customerId: number): Promise<CustomerLearningProfile | undefined> {
    const [profile] = await db
      .select()
      .from(customerLearningProfiles)
      .where(eq(customerLearningProfiles.customerId, customerId));
    return profile;
  }
  
  async upsertCustomerLearningProfile(profile: InsertCustomerLearningProfile): Promise<CustomerLearningProfile> {
    const existing = await this.getCustomerLearningProfile(profile.customerId);
    
    if (existing) {
      const [updated] = await db
        .update(customerLearningProfiles)
        .set({
          ...profile,
          totalCalls: (existing.totalCalls || 0) + 1,
          lastUpdated: new Date()
        })
        .where(eq(customerLearningProfiles.customerId, profile.customerId))
        .returning();
      return updated;
    }
    
    const [created] = await db
      .insert(customerLearningProfiles)
      .values({ ...profile, totalCalls: 1 })
      .returning();
    return created;
  }
  
  // Human Reviews
  async getHumanReviews(callLogId?: number): Promise<HumanReview[]> {
    if (callLogId) {
      return await db
        .select()
        .from(humanReviews)
        .where(eq(humanReviews.callLogId, callLogId))
        .orderBy(desc(humanReviews.reviewedAt));
    }
    return await db.select().from(humanReviews).orderBy(desc(humanReviews.reviewedAt));
  }
  
  async createHumanReview(review: InsertHumanReview): Promise<HumanReview> {
    const [created] = await db.insert(humanReviews).values(review).returning();
    return created;
  }
  
  async getPendingReviewCalls(): Promise<CallLog[]> {
    // Get calls that don't have human reviews yet
    const reviewed = await db.select({ callLogId: humanReviews.callLogId }).from(humanReviews);
    const reviewedIds = reviewed.map(r => r.callLogId);
    
    const allCalls = await db.select().from(callLogs).orderBy(desc(callLogs.createdAt)).limit(50);
    return allCalls.filter(call => !reviewedIds.includes(call.id));
  }
  
  // AI Learning Logs
  async getAiLearningLogs(limit = 50): Promise<AiLearningLog[]> {
    return await db
      .select()
      .from(aiLearningLogs)
      .orderBy(desc(aiLearningLogs.createdAt))
      .limit(limit);
  }
  
  async createAiLearningLog(log: InsertAiLearningLog): Promise<AiLearningLog> {
    const [created] = await db.insert(aiLearningLogs).values(log).returning();
    return created;
  }
  
  // Dashboard Stats
  async getAiLearningStats(): Promise<{
    weeklyLearnings: number;
    skillImprovements: { skill: string; change: number }[];
    weakestSkill: string;
    strongestSkill: string;
  }> {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    // Count weekly learnings
    const weeklyLogs = await db
      .select()
      .from(aiLearningLogs)
      .where(gte(aiLearningLogs.createdAt, oneWeekAgo));
    
    // Get all skills
    const skills = await this.getAiSkills();
    
    // Calculate improvements (simplified - based on trend)
    const skillImprovements = skills.map(s => ({
      skill: s.skillNameFa || s.skillName,
      change: s.weeklyTrend === "improving" ? 5 : (s.weeklyTrend === "declining" ? -5 : 0)
    }));
    
    // Find weakest and strongest
    const sortedSkills = [...skills].sort((a, b) => (a.currentScore || 0) - (b.currentScore || 0));
    const weakest = sortedSkills[0];
    const strongest = sortedSkills[sortedSkills.length - 1];
    
    return {
      weeklyLearnings: weeklyLogs.length,
      skillImprovements,
      weakestSkill: weakest?.skillNameFa || "نامشخص",
      strongestSkill: strongest?.skillNameFa || "نامشخص"
    };
  }
  
  // Voice Control Settings
  async getVoiceControlSettings(): Promise<VoiceControlSettings | undefined> {
    const [settings] = await db
      .select()
      .from(voiceControlSettings)
      .where(eq(voiceControlSettings.isActive, true))
      .limit(1);
    return settings;
  }
  
  async upsertVoiceControlSettings(settings: InsertVoiceControlSettings): Promise<VoiceControlSettings> {
    const existing = await this.getVoiceControlSettings();
    
    if (existing) {
      const [updated] = await db
        .update(voiceControlSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(voiceControlSettings.id, existing.id))
        .returning();
      return updated;
    }
    
    const [created] = await db
      .insert(voiceControlSettings)
      .values(settings)
      .returning();
    return created;
  }
  
  // System KPIs
  async getLatestKpis(periodType: string = "daily"): Promise<SystemKpi | undefined> {
    const [kpi] = await db
      .select()
      .from(systemKpis)
      .where(eq(systemKpis.periodType, periodType))
      .orderBy(desc(systemKpis.createdAt))
      .limit(1);
    return kpi;
  }
  
  async getKpiHistory(periodType: string = "daily", limit: number = 30): Promise<SystemKpi[]> {
    return await db
      .select()
      .from(systemKpis)
      .where(eq(systemKpis.periodType, periodType))
      .orderBy(desc(systemKpis.createdAt))
      .limit(limit);
  }
  
  async createKpiSnapshot(kpi: InsertSystemKpi): Promise<SystemKpi> {
    const [created] = await db.insert(systemKpis).values(kpi).returning();
    return created;
  }
  
  // Comprehensive KPI calculations from real data
  async calculateRealKpis(): Promise<{
    commitmentRate: number;
    fulfillmentRate: number;
    repeatCallReduction: number;
    emotionImprovement: number;
    averageCallDuration: number;
    firstCallResolution: number;
    totalCallsAnalyzed: number;
  }> {
    const allCalls = await db.select().from(callLogs);
    const allPromises = await db.select().from(paymentPromises);
    const allCustomers = await db.select().from(customers);
    
    const totalCalls = allCalls.length;
    if (totalCalls === 0) {
      return {
        commitmentRate: 0,
        fulfillmentRate: 0,
        repeatCallReduction: 0,
        emotionImprovement: 0,
        averageCallDuration: 0,
        firstCallResolution: 0,
        totalCallsAnalyzed: 0
      };
    }
    
    // 1. Commitment Rate: % of calls resulting in payment promise
    const callsWithCommitment = allPromises.length;
    const commitmentRate = (callsWithCommitment / totalCalls) * 100;
    
    // 2. Fulfillment Rate: % of promises actually paid
    const paidPromises = allPromises.filter(p => p.status === "paid");
    const fulfillmentRate = allPromises.length > 0 
      ? (paidPromises.length / allPromises.length) * 100 
      : 0;
    
    // 3. Repeat Call Reduction: Calculate customers needing fewer calls
    const customerCallCounts = new Map<number, number>();
    allCalls.forEach(call => {
      const count = customerCallCounts.get(call.customerId) || 0;
      customerCallCounts.set(call.customerId, count + 1);
    });
    const avgCallsPerCustomer = totalCalls / Math.max(1, customerCallCounts.size);
    const repeatCallReduction = Math.max(0, 100 - (avgCallsPerCustomer * 25)); // Normalize
    
    // 4. Emotion Improvement: Track sentiment improvements
    let emotionImprovements = 0;
    let analyzedCalls = 0;
    const customerSentiments = new Map<number, string[]>();
    allCalls.forEach(call => {
      if (call.sentiment) {
        const sentiments = customerSentiments.get(call.customerId) || [];
        sentiments.push(call.sentiment);
        customerSentiments.set(call.customerId, sentiments);
      }
    });
    customerSentiments.forEach(sentiments => {
      if (sentiments.length >= 2) {
        analyzedCalls++;
        const last = sentiments[sentiments.length - 1];
        const prev = sentiments[sentiments.length - 2];
        const sentimentOrder = ["negative", "neutral", "positive"];
        if (sentimentOrder.indexOf(last) > sentimentOrder.indexOf(prev)) {
          emotionImprovements++;
        }
      }
    });
    const emotionImprovement = analyzedCalls > 0 
      ? (emotionImprovements / analyzedCalls) * 100 
      : 0;
    
    // 5. Average Call Duration (estimate from call count)
    const averageCallDuration = 180; // 3 min default
    
    // 6. First Call Resolution: Customers who paid after first call
    const customersResolvedFirstCall = allCustomers.filter(c => {
      const callCount = customerCallCounts.get(c.id) || 0;
      return callCount === 1 && c.status === "paid";
    });
    const firstCallResolution = allCustomers.length > 0 
      ? (customersResolvedFirstCall.length / allCustomers.length) * 100 
      : 0;
    
    return {
      commitmentRate: Math.round(commitmentRate * 10) / 10,
      fulfillmentRate: Math.round(fulfillmentRate * 10) / 10,
      repeatCallReduction: Math.round(repeatCallReduction * 10) / 10,
      emotionImprovement: Math.round(emotionImprovement * 10) / 10,
      averageCallDuration,
      firstCallResolution: Math.round(firstCallResolution * 10) / 10,
      totalCallsAnalyzed: totalCalls
    };
  }
  
  // Legacy method for backward compatibility
  async getCallStats(): Promise<{
    totalCalls: number;
    callsWithCommitment: number;
    averageDuration: number;
  }> {
    const kpis = await this.calculateRealKpis();
    return {
      totalCalls: kpis.totalCallsAnalyzed,
      callsWithCommitment: Math.round(kpis.totalCallsAnalyzed * kpis.commitmentRate / 100),
      averageDuration: kpis.averageCallDuration
    };
  }
  
  // === PODCAST LEARNING SYSTEM ===
  async getPodcastLearnings(): Promise<PodcastLearning[]> {
    return await db.select().from(podcastLearnings).orderBy(desc(podcastLearnings.createdAt));
  }
  
  async getPodcastLearning(id: number): Promise<PodcastLearning | undefined> {
    const [learning] = await db.select().from(podcastLearnings).where(eq(podcastLearnings.id, id));
    return learning;
  }
  
  async createPodcastLearning(learning: InsertPodcastLearning): Promise<PodcastLearning> {
    const [created] = await db.insert(podcastLearnings).values(learning).returning();
    return created;
  }
  
  async deletePodcastLearning(id: number): Promise<void> {
    await db.delete(podcastLearnings).where(eq(podcastLearnings.id, id));
  }
  
  async getPodcastLearningsByTag(tag: string): Promise<PodcastLearning[]> {
    return await db.select().from(podcastLearnings)
      .where(sql`${tag} = ANY(${podcastLearnings.tags})`)
      .orderBy(desc(podcastLearnings.qualityScore));
  }
  
  async getPodcastLearningsByScenario(scenario: string): Promise<PodcastLearning[]> {
    return await db.select().from(podcastLearnings)
      .where(sql`${scenario} = ANY(${podcastLearnings.applicableScenarios})`)
      .orderBy(desc(podcastLearnings.qualityScore));
  }
  
  // === STEP-BY-STEP TRAINING SYSTEM ===
  
  async getTrainingSessions(): Promise<TrainingSession[]> {
    return await db.select().from(trainingSessions).orderBy(desc(trainingSessions.createdAt));
  }
  
  async getTrainingSession(id: number): Promise<TrainingSession | undefined> {
    const [session] = await db.select().from(trainingSessions).where(eq(trainingSessions.id, id));
    return session;
  }
  
  async createTrainingSession(session: InsertTrainingSession): Promise<TrainingSession> {
    const [created] = await db.insert(trainingSessions).values(session).returning();
    return created;
  }
  
  async updateTrainingSession(id: number, updates: Partial<TrainingSession>): Promise<TrainingSession> {
    const [updated] = await db.update(trainingSessions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(trainingSessions.id, id))
      .returning();
    return updated;
  }
  
  async getTrainingTurns(sessionId: number): Promise<TrainingTurn[]> {
    return await db.select().from(trainingTurns)
      .where(eq(trainingTurns.sessionId, sessionId))
      .orderBy(trainingTurns.turnIndex);
  }
  
  async getTrainingTurn(id: number): Promise<TrainingTurn | undefined> {
    const [turn] = await db.select().from(trainingTurns).where(eq(trainingTurns.id, id));
    return turn;
  }
  
  async createTrainingTurn(turn: InsertTrainingTurn): Promise<TrainingTurn> {
    const [created] = await db.insert(trainingTurns).values(turn).returning();
    return created;
  }
  
  async updateTrainingTurn(id: number, updates: Partial<TrainingTurn>): Promise<TrainingTurn> {
    const [updated] = await db.update(trainingTurns)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(trainingTurns.id, id))
      .returning();
    return updated;
  }
  
  async getTrainingCorrections(sessionId?: number): Promise<TrainingCorrection[]> {
    if (sessionId) {
      return await db.select().from(trainingCorrections)
        .where(eq(trainingCorrections.sessionId, sessionId))
        .orderBy(desc(trainingCorrections.createdAt));
    }
    return await db.select().from(trainingCorrections).orderBy(desc(trainingCorrections.createdAt));
  }
  
  async createTrainingCorrection(correction: InsertTrainingCorrection): Promise<TrainingCorrection> {
    const [created] = await db.insert(trainingCorrections).values(correction).returning();
    return created;
  }
  
  async getActiveCorrections(): Promise<TrainingCorrection[]> {
    return await db.select().from(trainingCorrections)
      .where(eq(trainingCorrections.applyToFuture, true))
      .orderBy(desc(trainingCorrections.priority));
  }
}

export const storage = new DatabaseStorage();
