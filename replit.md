# DebtAI - Intelligent Debt Collection System

## Overview

DebtAI is an AI-powered debt collection platform designed to automate and streamline debt recovery through intelligent, voice-based customer interactions. It leverages a modern web stack (React, Express, PostgreSQL) and advanced AI (Groq, OpenAI) to provide automated, culturally sensitive, and adaptive communication in Persian. The system features comprehensive customer management, detailed call logging and analysis, payment promise tracking, and a robust operator training module. DebtAI aims to significantly enhance efficiency and recovery rates in debt collection by applying sophisticated negotiation techniques and real-time AI-driven insights, offering substantial market potential in automating a critical business process.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Framework**: React 18 with TypeScript, Wouter for routing.
- **State Management**: TanStack React Query for server state and caching.
- **UI Components**: Shadcn/ui built on Radix UI.
- **Styling**: Tailwind CSS with custom design tokens.
- **Animations**: Framer Motion for voice visualizers and transitions.

### Technical Implementations
- **Backend**: Express.js with TypeScript, RESTful APIs, Zod for validation.
- **Database**: PostgreSQL with Drizzle ORM.
- **AI Integration**: OpenAI ChatGPT (primary, `gpt-4o-mini`) for high-quality Persian conversation; Groq API (`llama-3.3-70b-versatile`) as fallback.
- **Voice Features**: Web Speech API for browser-based SpeechRecognition and SpeechSynthesis (`fa-IR` locale).
- **Build System**: Vite for frontend, esbuild for backend.
- **Shared Types**: Centralized schemas and route definitions in a `shared/` directory.

### Feature Specifications
- **Customer Management**: Includes identity, loan/debt details, and AI-driven psychological analyses.
- **Call Logging & Analysis**: Records transcripts, summaries, sentiment, payment agreements, and behavioral patterns.
- **Payment Tracking**: Monitors promised amounts, dates, and payment statuses.
- **Conversation Learning**: Self-learning system based on successful conversation patterns.
- **Operator Training**: Module for AI practice with dialect/style selection and pronunciation training.
- **Advanced Negotiation Engine**: Implements SPIN Selling, mood analysis, dynamic prompt building, Cialdini's principles, Tactical Empathy, and strategies for various customer profiles, integrated with Iranian banking debt solutions.
- **Conversation Tone System**: Four configurable tones (Friendly, Formal, Firm, Legal Warning) affecting AI prompts.
- **Natural Persian Speech System**: Incorporates Tehrani dialect, natural fillers, empathy phrases, and pronunciation corrections through a 4-stage pipeline (Verb Contractions, Word Liaisons, Street Pronunciations, Rhythm Enhancements).
- **Prosody Blending System**: Blends a baseline with emotion prosody for softer, more natural TTS output.
- **ElevenLabs-Exclusive TTS System**: Uses ElevenLabs V3 expressive model exclusively for Persian TTS with `language_code: 'fa'`. Features AI-powered customer emotion analysis (via Groq) to generate contextual ElevenLabs audio tags (e.g., `[speaks warmly]`, `[speaks firmly with authority]`). Includes segment-level emotion tagging, contextual tags based on conversation stage, and number/amount emphasis for natural Persian debt collection speech.
- **Call Result Recording**: Automatic detection of outcomes, including payment promises and legal warnings.
- **Conversation State Machine**: Manages real-time dialogue flow, emotion/intent detection, commitment extraction, and response strategy.
- **Interruption Handling System**: Detects and professionally responds to customer interruptions during AI speech.
- **Professional Negotiation Algorithm**: Priority-based response strategy leveraging various negotiation techniques.
- **Advanced Learning AI Architecture**: A 6-layer system for understanding, policy, voice control, KPI-based outcomes, and auto-learning.
- **Professional Negotiation Techniques Database**: Iran-banking compliant system with legal framework adherence.
- **Human-Like Persian AI Conversation Pack**: Comprehensive humanization system including persona lock, human imperfections, emotion adaptation, and legal compliance.
- **Smart Response Engine**: Intelligent response system with anti-repetition, rudeness/trolling/evasion detection, subject change redirection, and demographic-aware prompts. Includes an Evasion Escalation System.
- **Behavioral Analysis Engine**: Advanced psychological analysis implementing DISC Personality Framework, Pain Point Detection, Intent Analysis, Sentiment Timeline tracking, and Agent Effectiveness evaluation.
- **Legal Filter System**: Iranian banking compliance filter for forbidden words/phrases.
- **Dialogue State Machine**: Enforces a mandatory 8-stage conversation flow compliant with Bank Shahr, including escalation logic.
- **Backup & Transfer System**: Comprehensive data export/import for full backups and learning-specific data, with validation and statistics.
- **Call Window Validator**: Ensures compliance with Iranian banking call hours.
- **Kill-Switch System**: Emergency call termination based on triggers.
- **Customer Analytics Engine**: Provides demographic, payment behavior, and collection difficulty analysis.
- **Smart Call Timing Engine**: Predicts best call times and generates prioritized schedules.
- **Human-Like Conversation Intelligence Engine**: Advanced AI system using 8 emotion labels, Persian text normalization, emotion-to-action policies, human timing system, and emotion timeline tracking for dynamic prompt enhancement.
- **Podcast Learning Engine**: AI-powered audio analysis system for learning Persian conversation patterns from podcasts, including live listening mode, emotion/voice characteristics detection, and effective phrase extraction.
- **Goodbye Auto-Disconnect**: Detects farewell phrases (خداحافظ, بای, etc.) from both customer and AI, automatically ends the call after AI finishes speaking its farewell.
- **Dynamic Tone Adaptation**: Server analyzes customer emotion (anger, anxiety, cooperation, etc.), intent (refusal, hardship, negotiation), trust level, and rudeness severity to recommend tone shifts. Frontend auto-adapts between friendly, empathetic, firm, and legal_warning with toast notifications.
- **No-Response Detection**: "Allo" system with 3 prompts at 10-second intervals before auto-hangup. Speech recognition auto-restarts after no-speech errors.
- **Interruption Handling System**: Detects and professionally responds to customer interruptions during AI speech. AI continues speaking (doesn't stop), tracks interruption text, then after finishing plays an acknowledgment ("اجازه بدید صحبتم را تموم کنم") before processing the customer's message. 3-tier escalation based on interruption count.
- **TTS Learning Engine (Offline Mode)**: File-based audio caching system (`server/tts-learning-engine.ts`, cache in `tts-cache/`) that automatically learns from ElevenLabs responses. Features: exact hash matching, fuzzy hash matching (ignoring punctuation/ZWNJ), word-similarity matching (70% threshold), LRU cleanup (max 500 entries), hit/miss statistics. When ElevenLabs is unavailable (quota exceeded, network error), serves cached audio transparently. Falls back to browser Speech Synthesis as last resort with improved voice loading and safety timeouts.
- **Desktop Application**: An Electron-based desktop app (located in `desktop/`) that wraps the web application and runs the Express server locally, with build scripts for various operating systems.

## External Dependencies

- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **AI Services**: Groq API (conversation + emotion analysis), OpenAI API (fallback), ElevenLabs TTS V3 (Persian voice, exclusive)
- **UI Libraries**: Radix UI, Shadcn/ui
- **State Management**: TanStack Query
- **Animation**: Framer Motion
- **Date Picker**: react-day-picker
- **Drawer Component**: Vaul
- **Concurrency Utilities**: p-limit/p-retry
- **Browser APIs**: Web Speech API, Microphone Access, getDisplayMedia API
- **Desktop App Framework**: Electron with electron-builder