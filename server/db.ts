
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";
import { existsSync, mkdirSync } from "fs";

const { Pool } = pg;

const isDesktopMode = !process.env.DATABASE_URL && !!process.env.PGLITE_DATA_DIR;

let db: any;
let pool: any = null;

if (!isDesktopMode) {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be set. Did you forget to provision a database?",
    );
  }
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  db = drizzlePg(pool, { schema });
}

let dbReady: Promise<void>;

if (isDesktopMode) {
  console.log('[DB] Desktop mode: using embedded PGlite database');
  dbReady = (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
    
    const dataDir = process.env.PGLITE_DATA_DIR!;
    
    if (!existsSync(dataDir)) {
      mkdirSync(dataDir, { recursive: true });
    }
    
    const client = new PGlite(dataDir);
    db = drizzlePglite(client, { schema });
    
    await initDesktopSchema(client);
    console.log('[DB] PGlite database ready at:', dataDir);
  })();
} else {
  dbReady = Promise.resolve();
}

async function initDesktopSchema(client: any) {
  const statements = [
    `CREATE TABLE IF NOT EXISTS customers (id SERIAL PRIMARY KEY, national_id TEXT, name TEXT NOT NULL, phone_number TEXT NOT NULL, birth_date TIMESTAMP, age INTEGER, gender TEXT, occupation TEXT, occupation_category TEXT, employer_name TEXT, work_experience INTEGER, monthly_income NUMERIC, income_level TEXT, income_source TEXT, education_level TEXT, field_of_study TEXT, birth_place TEXT, birth_province TEXT, current_city TEXT, current_province TEXT, current_region TEXT, neighborhood TEXT, address_type TEXT, residence_years INTEGER, marital_status TEXT, number_of_children INTEGER DEFAULT 0, number_of_dependents INTEGER DEFAULT 0, spouse_occupation TEXT, spouse_income NUMERIC, branch_code TEXT, branch_name TEXT, branch_city TEXT, branch_region TEXT, customer_since TIMESTAMP, facility_types TEXT[], active_facilities_count INTEGER DEFAULT 1, total_facilities_value NUMERIC, credit_score INTEGER, has_other_bank_loans BOOLEAN DEFAULT false, other_bank_loans_amount NUMERIC, has_bounce_check BOOLEAN DEFAULT false, bounce_check_count INTEGER DEFAULT 0, total_loan_amount NUMERIC, installment_amount NUMERIC, total_installments INTEGER, paid_installments INTEGER DEFAULT 0, overdue_installments INTEGER DEFAULT 0, loan_due_date TIMESTAMP, next_installment_date TIMESTAMP, debt_amount NUMERIC NOT NULL, currency TEXT DEFAULT 'IRR', status TEXT DEFAULT 'pending', risk_score INTEGER DEFAULT 0, conversation_tone TEXT DEFAULT 'friendly', personality_type TEXT, cooperation_level INTEGER DEFAULT 50, payment_intent_score INTEGER, emotional_state TEXT, communication_style TEXT, disc_personality TEXT, disc_traits TEXT[], disc_description TEXT, intent_signals TEXT[], intent_confidence INTEGER, intent_rationale TEXT, pain_points TEXT[], main_pain_point TEXT, pain_point_severity INTEGER, psych_next_action TEXT, persuasion_technique TEXT, negotiation_approach TEXT, last_analysis_summary TEXT, key_phrases TEXT[], behavior_patterns TEXT[], suggested_strategy TEXT, suggested_next_call_date TIMESTAMP, suggested_next_call_time TEXT, next_call_reasoning TEXT, suggested_next_tone TEXT, tone_change_reason TEXT, preferred_payment_days TEXT[], preferred_payment_day_of_week INTEGER, preferred_payment_hour INTEGER, average_payment_delay INTEGER DEFAULT 0, payment_reliability_score INTEGER DEFAULT 50, last_payment_date TIMESTAMP, total_payments_count INTEGER DEFAULT 0, on_time_payments_count INTEGER DEFAULT 0, best_call_hour_start INTEGER, best_call_hour_end INTEGER, best_call_days_of_week TEXT[], call_success_rate JSONB, notes TEXT, created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS call_logs (id SERIAL PRIMARY KEY, customer_id INTEGER NOT NULL, transcript TEXT, summary TEXT, sentiment TEXT, agreed_payment_date TIMESTAMP, sentiment_start TEXT, sentiment_middle TEXT, sentiment_end TEXT, sentiment_journey TEXT, emotional_turning_points TEXT[], agent_positive_actions TEXT[], agent_mistakes TEXT[], agent_effectiveness_score INTEGER, agent_improvement_tips TEXT[], detected_pain_points TEXT[], stress_indicators TEXT[], call_result TEXT, commitment_extracted BOOLEAN DEFAULT false, created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS conversation_learnings (id SERIAL PRIMARY KEY, customer_response TEXT, agent_response TEXT, response_type TEXT, was_successful BOOLEAN DEFAULT false, customer_mood TEXT, conversion_to_payment BOOLEAN DEFAULT false, usage_count INTEGER DEFAULT 1, success_rate NUMERIC DEFAULT 0, created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS payment_promises (id SERIAL PRIMARY KEY, customer_id INTEGER, call_log_id INTEGER, promised_amount NUMERIC, promised_date TIMESTAMP, status TEXT DEFAULT 'pending', actual_payment_date TIMESTAMP, actual_amount NUMERIC, customer_statement TEXT, confidence_score INTEGER, notes TEXT, created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS payment_history (id SERIAL PRIMARY KEY, customer_id INTEGER, amount NUMERIC, payment_date TIMESTAMP, day_of_week INTEGER, day_of_month INTEGER, hour_of_day INTEGER, is_weekend BOOLEAN DEFAULT false, is_end_of_month BOOLEAN DEFAULT false, payment_method TEXT, was_on_time BOOLEAN DEFAULT true, days_late INTEGER DEFAULT 0, promise_id INTEGER, installment_number INTEGER, notes TEXT, created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS conversation_analyses (id SERIAL PRIMARY KEY, customer_id INTEGER, call_log_id INTEGER, overall_sentiment TEXT, sentiment_score INTEGER, payment_intent_score INTEGER, intent_indicators TEXT[], detected_patterns TEXT[], excuses_used TEXT[], cooperation_indicators TEXT[], positive_keywords TEXT[], negative_keywords TEXT[], commitment_phrases TEXT[], ai_summary TEXT, suggested_next_action TEXT, risk_assessment TEXT, created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS training_presets (id SERIAL PRIMARY KEY, title TEXT, dialect TEXT DEFAULT 'tehran', dialect_notes TEXT, conversation_style TEXT DEFAULT 'standard', style_notes TEXT, sample_customer_name TEXT, sample_debt_amount TEXT, created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS training_sessions (id SERIAL PRIMARY KEY, status TEXT DEFAULT 'active', scenario TEXT DEFAULT 'debt_collection', current_stage INTEGER DEFAULT 0, total_sentences INTEGER DEFAULT 10, completed_sentences INTEGER DEFAULT 0, pronunciation_corrections INTEGER DEFAULT 0, structure_corrections INTEGER DEFAULT 0, learning_progress INTEGER DEFAULT 0, customer_name TEXT, debt_amount TEXT, dialect TEXT DEFAULT 'tehrani', created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS training_turns (id SERIAL PRIMARY KEY, session_id INTEGER, turn_index INTEGER, stage TEXT, ai_sentence TEXT, ai_sentence_original TEXT, operator_feedback TEXT, corrected_sentence TEXT, is_approved BOOLEAN DEFAULT false, needs_retry BOOLEAN DEFAULT false, retry_count INTEGER DEFAULT 0, created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS training_corrections (id SERIAL PRIMARY KEY, session_id INTEGER, turn_id INTEGER, correction_type TEXT, original_word TEXT, corrected_word TEXT, phonetic_hint TEXT, original_phrase TEXT, corrected_phrase TEXT, correction_reason TEXT, apply_to_future BOOLEAN DEFAULT true, usage_count INTEGER DEFAULT 0, success_rate INTEGER DEFAULT 0, category TEXT, priority INTEGER DEFAULT 50, created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS ai_skills (id SERIAL PRIMARY KEY, skill_name TEXT, skill_name_fa TEXT, current_score INTEGER DEFAULT 50, total_attempts INTEGER DEFAULT 0, successful_attempts INTEGER DEFAULT 0, last_improvement TIMESTAMP, weekly_trend TEXT DEFAULT 'stable', created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS call_evaluations (id SERIAL PRIMARY KEY, call_log_id INTEGER, customer_id INTEGER, calming_score INTEGER, commitment_score INTEGER, summarizing_score INTEGER, excuse_handling_score INTEGER, empathy_score INTEGER, call_outcome TEXT, emotion_improvement INTEGER, commitment_clarity INTEGER, trigger_phrases_used BOOLEAN DEFAULT false, legal_violation BOOLEAN DEFAULT false, issue_details TEXT, coach_summary TEXT, improvement_suggestions TEXT[], evaluated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS customer_learning_profiles (id SERIAL PRIMARY KEY, customer_id INTEGER, preferred_sentence_length TEXT, responds_to_empathy BOOLEAN DEFAULT true, responds_to_logic BOOLEAN DEFAULT true, responds_to_urgency BOOLEAN DEFAULT false, avoid_legal_terms BOOLEAN DEFAULT false, best_time_to_call TEXT, payment_trigger TEXT, typical_excuses TEXT[], effective_counters TEXT[], total_calls INTEGER DEFAULT 0, successful_calls INTEGER DEFAULT 0, broken_promises INTEGER DEFAULT 0, ai_notes TEXT, last_updated TIMESTAMP DEFAULT now(), created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS human_reviews (id SERIAL PRIMARY KEY, call_log_id INTEGER, reviewer_id TEXT, overall_score INTEGER, empathy_score INTEGER, professionalism_score INTEGER, effectiveness_score INTEGER, coach_score_at_time INTEGER, disagreement_notes TEXT, positive_notes TEXT, improvement_notes TEXT, reviewed_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS system_kpis (id SERIAL PRIMARY KEY, commitment_rate NUMERIC DEFAULT 0, fulfillment_rate NUMERIC DEFAULT 0, repeat_call_reduction NUMERIC DEFAULT 0, emotion_improvement NUMERIC DEFAULT 0, average_call_duration INTEGER DEFAULT 0, first_call_resolution NUMERIC DEFAULT 0, period_type TEXT DEFAULT 'daily', period_start TIMESTAMP, period_end TIMESTAMP, total_calls_analyzed INTEGER DEFAULT 0, created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS voice_control_settings (id SERIAL PRIMARY KEY, speech_rate NUMERIC DEFAULT 1.0, pitch NUMERIC DEFAULT 1.0, volume NUMERIC DEFAULT 1.0, angry_customer_rate NUMERIC DEFAULT 0.85, anxious_customer_rate NUMERIC DEFAULT 0.9, cooperative_customer_rate NUMERIC DEFAULT 1.05, short_pause INTEGER DEFAULT 300, medium_pause INTEGER DEFAULT 600, long_pause INTEGER DEFAULT 900, use_fillers BOOLEAN DEFAULT true, filler_frequency NUMERIC DEFAULT 0.15, is_active BOOLEAN DEFAULT true, updated_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS ai_learning_logs (id SERIAL PRIMARY KEY, learning_type TEXT, skill_affected TEXT, previous_value TEXT, new_value TEXT, change_reason TEXT, source_call_id INTEGER, source_type TEXT, expected_improvement TEXT, actual_improvement INTEGER, created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS podcast_learnings (id SERIAL PRIMARY KEY, source_url TEXT, title TEXT, description TEXT, duration INTEGER, language TEXT DEFAULT 'fa', emotion_breakdown JSONB, dominant_emotion TEXT, emotional_range TEXT, voice_characteristics JSONB, prosody_patterns JSONB, effective_phrases JSONB, conversation_techniques JSONB, cultural_elements JSONB, dialect_style TEXT, formality_level TEXT, quality_score INTEGER, applicable_scenarios TEXT[], tags TEXT[], analyzed_at TIMESTAMP DEFAULT now(), created_at TIMESTAMP DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS conversations (id SERIAL PRIMARY KEY, title TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS messages (id SERIAL PRIMARY KEY, conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, role TEXT NOT NULL, content TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  ];
  
  for (const stmt of statements) {
    try {
      await client.exec(stmt);
    } catch (e: any) {
      console.log('[DB] Schema note:', e.message?.substring(0, 100));
    }
  }
}

export { db, pool, dbReady };
