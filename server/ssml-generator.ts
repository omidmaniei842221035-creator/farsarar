/**
 * TTS Prosody Generator for Edge-TTS
 * تنظیمات Prosody برای edge-tts با پشتیبانی از لحن‌های مختلف
 * 
 * Based on: Microsoft Edge / Azure Neural TTS best practices for Persian
 * 
 * IMPORTANT: Edge-TTS only supports basic prosody options (rate, pitch, volume)
 * Complex SSML tags like <break>, <emphasis>, <phoneme> are NOT supported.
 * Microsoft restricts custom SSML to prevent abuse.
 */

// ==================== VOICE CONFIGURATION ====================

export interface VoiceConfig {
  name: string;
  pitch: string;
  rate: string;
  volume: string;
}

export const VOICES = {
  female: {
    name: "fa-IR-DilaraNeural",
    pitch: "+0Hz",
    rate: "-5%",
    volume: "100%"
  },
  male: {
    name: "fa-IR-FaridNeural",
    pitch: "-5Hz",
    rate: "-3%",
    volume: "100%"
  }
} as const;

export type VoiceGender = keyof typeof VOICES;

// ==================== EMOTION → PROSODY MAPPING ====================
// Edge-TTS prosody format: rate (%), pitch (Hz), volume (%)

export interface EmotionProsody {
  rate: string;
  pitch: string;
  volume: string;
  pauseMultiplier: number;
}

// ==================== TEHRANI ACCENT BASELINE ====================
// لحن تهرانی: نرم‌تر، سریع‌تر، غیررسمی‌تر
export const TEHRANI_BASELINE: EmotionProsody = {
  rate: "-1%",      // کمی سریع‌تر از رسمی
  pitch: "+2Hz",    // صدای ملایم‌تر
  volume: "96%",    // صدای آرام‌تر
  pauseMultiplier: 0.9   // مکث‌های کوتاه‌تر
};

export const EMOTION_PROSODY: Record<string, EmotionProsody> = {
  angry: {
    rate: "-3%",
    pitch: "-5Hz",
    volume: "98%",
    pauseMultiplier: 1.1
  },
  anxious: {
    rate: "-2%",
    pitch: "-2Hz",
    volume: "93%",
    pauseMultiplier: 1.0
  },
  neutral: {
    rate: "-2%",
    pitch: "+2Hz",
    volume: "96%",
    pauseMultiplier: 0.9
  },
  cooperative: {
    rate: "0%",
    pitch: "+3Hz",
    volume: "96%",
    pauseMultiplier: 0.85
  },
  empathetic: {
    rate: "-4%",
    pitch: "+0Hz",
    volume: "92%",
    pauseMultiplier: 1.05
  },
  friendly: {
    rate: "+2%",
    pitch: "+5Hz",
    volume: "96%",
    pauseMultiplier: 0.8
  },
  formal: {
    rate: "-3%",
    pitch: "+1Hz",
    volume: "98%",
    pauseMultiplier: 0.95
  },
  firm: {
    rate: "-5%",
    pitch: "-3Hz",
    volume: "100%",
    pauseMultiplier: 1.05
  },
  warning: {
    rate: "-6%",
    pitch: "-5Hz",
    volume: "102%",
    pauseMultiplier: 1.15
  },
  serious: {
    rate: "-5%",
    pitch: "-4Hz",
    volume: "100%",
    pauseMultiplier: 1.1
  }
};

// ==================== PROSODY HELPERS ====================

/**
 * Parse prosody value (e.g., "-5%" → -5, "+10Hz" → 10)
 */
function parseProsodyValue(value: string): number {
  const match = value.match(/([+-]?\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

/**
 * Blend two prosody values (average with Tehrani influence)
 */
function blendProsodyValue(
  emotionValue: string, 
  tehraniValue: string, 
  tehraniWeight: number = 0.4
): string {
  const emotionNum = parseProsodyValue(emotionValue);
  const tehraniNum = parseProsodyValue(tehraniValue);
  
  const blended = Math.round(
    emotionNum * (1 - tehraniWeight) + tehraniNum * tehraniWeight
  );
  
  // Preserve the suffix (% or Hz)
  const suffix = emotionValue.replace(/[+-]?\d+/, "");
  const prefix = blended >= 0 ? "+" : "";
  return `${prefix}${blended}${suffix}`;
}

/**
 * Get prosody config for TTS call - blended with Tehrani baseline
 * @param emotion - Detected emotion for response
 * @param useTehraniBlend - Whether to blend with Tehrani baseline (default: true)
 */
export function getProsodyConfig(
  emotion: string = "neutral", 
  useTehraniBlend: boolean = true
): EmotionProsody {
  const emotionConfig = EMOTION_PROSODY[emotion] || EMOTION_PROSODY.neutral;
  
  // If not using Tehrani blend, return emotion config directly
  if (!useTehraniBlend) {
    return emotionConfig;
  }
  
  // Blend emotion prosody with Tehrani baseline for more natural speech
  return {
    rate: blendProsodyValue(emotionConfig.rate, TEHRANI_BASELINE.rate),
    pitch: blendProsodyValue(emotionConfig.pitch, TEHRANI_BASELINE.pitch),
    volume: blendProsodyValue(emotionConfig.volume, TEHRANI_BASELINE.volume),
    pauseMultiplier: emotionConfig.pauseMultiplier * 0.6 + TEHRANI_BASELINE.pauseMultiplier * 0.4
  };
}

/**
 * Get voice config for TTS call
 */
export function getVoiceConfig(gender: VoiceGender = "female"): VoiceConfig {
  return VOICES[gender] || VOICES.female;
}

// ==================== CALL SCRIPT TEXT TEMPLATES ====================
// Plain text scripts with recommended emotion (prosody applied at runtime)

export interface CallScript {
  text: string | ((...args: string[]) => string);
  emotion: string;
  description: string;
}

export const CALL_SCRIPTS_TEXT: Record<string, CallScript> = {
  opening: {
    text: (operatorName: string = "همکار بانک", bankName: string = "ملی") => 
      `سلام، وقت‌تون بخیر. من ${operatorName} هستم از طرف بانک ${bankName}. یه پیشنهاد خوب برای حساب‌تون دارم، اگر الان فرصت دارید؟`,
    emotion: "friendly",
    description: "افتتاحیه تماس - دوستانه و محترمانه"
  },

  empathy: {
    text: "متوجه‌ام که شرایط می‌تونه سخت باشه. بیاید با هم ببینیم چه راهی عملی‌تره.",
    emotion: "empathetic",
    description: "ابراز همدردی - نرم و حمایتی"
  },

  legalReminder: {
    text: (dueDate: string = "[تاریخ]") => 
      `طبق قراردادی که با بانک داشتید، سررسید این قسط تاریخ ${dueDate} بوده. بیاین با هم یه راهی پیدا کنیم.`,
    emotion: "formal",
    description: "یادآوری قانونی - رسمی و جدی"
  },

  warningStage: {
    text: "طبق روال سیستم، اگر پرداخت انجام نشه پرونده ممکنه وارد مرحله بعدی پیگیری بشه. ترجیح ما اینه قبلش، با همکاری خودتون حلش کنیم.",
    emotion: "serious",
    description: "هشدار مرحله بعدی - جدی اما محترمانه"
  },

  getCommitment: {
    text: "برای اینکه دقیق ثبت کنم، چه مبلغی و تا چه تاریخی امکان پرداخت دارید؟",
    emotion: "formal",
    description: "دریافت تعهد - رسمی و واضح"
  },

  lockCommitment: {
    text: (date: string = "[تاریخ]", amount: string = "[مبلغ]", method: string = "[روش پرداخت]") => 
      `پس جمع‌بندی کنیم. شما فرمودید تا ${date}، مبلغ ${amount} رو از طریق ${method} پرداخت می‌کنید، درسته؟`,
    emotion: "formal",
    description: "قفل کردن تعهد - رسمی و دقیق"
  },

  closing: {
    text: "خیلی ممنون از همکاری‌تون. روز خوبی داشته باشید.",
    emotion: "friendly",
    description: "پایان تماس - دوستانه"
  },

  microCommitment: {
    text: "متوجه‌ام که کل مبلغ سخته. اگر بخوایم قدم به قدم پیش بریم، حداقل چه مقداری این هفته امکانش هست؟",
    emotion: "empathetic",
    description: "تعهد خرد - همدلانه و تدریجی"
  }
};

// Keep CALL_SCRIPTS_SSML as alias for backward compatibility
export const CALL_SCRIPTS_SSML = CALL_SCRIPTS_TEXT;

// ==================== A/B TESTING ====================

/**
 * انتخاب صدا برای A/B Test
 * تماس اول: زن، تماس دوم: مرد (و تکرار)
 */
export function selectVoiceForABTest(callCount: number): VoiceGender {
  return callCount % 2 === 1 ? "female" : "male";
}

// ==================== TELEPHONY SETTINGS ====================

export const TELEPHONY_SETTINGS = {
  sampleRate: 16000,
  channels: "mono",
  codec: "pcm_s16le",
  silenceTrim: false,
  compression: "telephone"
};

// ==================== RUNTIME RULES ====================

export const RUNTIME_RULES = {
  maxFillersPerMinute: 1,
  maxSelfCorrection: 1,
  minPauseBeforeNumbers: 300,
  noPerfectSentences: true
};

// ==================== EXPORTS ====================

export default {
  VOICES,
  EMOTION_PROSODY,
  CALL_SCRIPTS_TEXT,
  CALL_SCRIPTS_SSML,
  getProsodyConfig,
  getVoiceConfig,
  selectVoiceForABTest,
  TELEPHONY_SETTINGS,
  RUNTIME_RULES
};
