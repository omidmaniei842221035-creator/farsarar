/**
 * Human-Like Conversational Intelligence Engine
 * 
 * Based on advanced AI training methodology using:
 * - Persian audio/video emotional patterns
 * - Natural conversation rhythm and timing
 * - Emotion-to-action policy system
 * 
 * Features:
 * - 8 emotion labels with confidence scoring
 * - Human timing with natural delays
 * - Emotion-based response policies
 * - Conversation emotion timeline tracking
 */

// Emotion labels matching Persian conversational patterns
export type EmotionLabel = 
  | 'calm'           // آرام
  | 'empathy'        // همدلی
  | 'stress'         // استرس
  | 'anger_low'      // عصبانیت کم
  | 'anger_high'     // عصبانیت شدید
  | 'hesitation'     // تردید
  | 'confidence'     // اعتماد به نفس
  | 'despair';       // ناامیدی

export interface EmotionDetection {
  emotion: EmotionLabel;
  confidence: number;
  persianLabel: string;
  intensity: 'low' | 'medium' | 'high';
}

export interface EmotionTimeline {
  timestamp: number;
  emotion: EmotionLabel;
  confidence: number;
  messageIndex: number;
}

export interface HumanTimingConfig {
  responseDelayMs: number;
  pauseDuration: number;
  speakingSpeed: 'slow' | 'normal' | 'fast';
}

export interface EmotionPolicy {
  agentTone: 'calm' | 'empathetic' | 'firm' | 'reassuring' | 'professional';
  speechSpeed: 'slow' | 'normal' | 'fast';
  responseType: 'de_escalation' | 'clarification' | 'encouragement' | 'negotiation' | 'standard';
  responseDelayMs: number;
  suggestedPhrases: string[];
}

// Persian emotion keywords for text-based detection
const EMOTION_KEYWORDS: Record<EmotionLabel, { keywords: string[]; patterns: RegExp[] }> = {
  calm: {
    keywords: ['باشه', 'خوب', 'قبول', 'بله', 'متوجه شدم', 'درست', 'البته', 'حتما', 'همکاری می‌کنم', 'همکاری میکنم', 'موافقم'],
    patterns: [/باشه/gi, /خوب است/gi, /مشکلی نیست/gi, /همکاری.*کنم/gi, /موافق/gi]
  },
  empathy: {
    keywords: ['ممنون', 'متشکر', 'لطف کردید', 'خدا خیرتون بده', 'دستتون درد نکنه'],
    patterns: [/ممنون/gi, /سپاس/gi, /متشکر/gi]
  },
  stress: {
    keywords: ['نگران', 'مشکل', 'نمی‌تونم', 'سخته', 'فشار', 'نمیشه', 'چیکار کنم', 'کمک', 'نگرانم', 'استرس دارم', 'نمی‌دونم چیکار کنم'],
    patterns: [/نگران/gi, /استرس/gi, /فشار/gi, /نمی.*تون/gi, /چیکار.*کنم/gi]
  },
  anger_low: {
    keywords: ['ناراحت', 'ناراضی', 'بدم اومد', 'خوشم نیومد', 'اذیت', 'کلافه'],
    patterns: [/ناراحت/gi, /کلافه/gi, /اذیت/gi]
  },
  anger_high: {
    keywords: ['عصبانی', 'داد', 'فریاد', 'لعنت', 'گمشو', 'خفه', 'ولم کن', 'شکایت', 'دادگاه', 'دیگه خسته شدم', 'بس کنید', 'بسه دیگه'],
    patterns: [/عصبانی/gi, /داد.*زد/gi, /شکایت/gi, /دادگاه/gi, /لعنت/gi, /خسته.*شد/gi, /بس.*کن/gi]
  },
  hesitation: {
    keywords: ['نمی‌دونم', 'شاید', 'باید فکر کنم', 'مطمئن نیستم', 'ببینم', 'فکر کنم', 'احتمالا'],
    patterns: [/نمی.*دون/gi, /شاید/gi, /مطمئن نیستم/gi, /باید فکر/gi]
  },
  confidence: {
    keywords: ['حتما', 'قطعا', 'صد در صد', 'مشکلی نیست', 'پرداخت می‌کنم', 'قول می‌دم'],
    patterns: [/حتما/gi, /قطعا/gi, /قول/gi, /صد در صد/gi]
  },
  despair: {
    keywords: ['نمیشه', 'غیرممکن', 'پول ندارم', 'ورشکسته', 'بیکار', 'هیچی ندارم', 'کاری نمی‌تونم', 'شرایط سخته', 'درکم کنید', 'شرایط سخت'],
    patterns: [/پول.*ندار/gi, /ورشکست/gi, /بیکار/gi, /غیرممکن/gi, /هیچی.*ندار/gi, /شرایط.*سخت/gi, /درک.*کن/gi]
  }
};

// Persian labels for emotions
const EMOTION_PERSIAN_LABELS: Record<EmotionLabel, string> = {
  calm: 'آرام',
  empathy: 'همدل',
  stress: 'استرس‌دار',
  anger_low: 'ناراحت',
  anger_high: 'عصبانی',
  hesitation: 'مردد',
  confidence: 'مطمئن',
  despair: 'ناامید'
};

// Emotion-based response policies
const EMOTION_POLICIES: Record<EmotionLabel, EmotionPolicy> = {
  calm: {
    agentTone: 'professional',
    speechSpeed: 'normal',
    responseType: 'standard',
    responseDelayMs: 400,
    suggestedPhrases: [
      'بله، درسته',
      'ممنون از همکاری‌تون',
      'خوشحالم که رسیدیم به توافق'
    ]
  },
  empathy: {
    agentTone: 'empathetic',
    speechSpeed: 'normal',
    responseType: 'encouragement',
    responseDelayMs: 500,
    suggestedPhrases: [
      'ممنون از درک شما',
      'خیلی لطف دارید',
      'قدردان همکاری‌تون هستم',
      'خیلی ممنون از همکاری‌تون، این واقعاً کمک می‌کنه'
    ]
  },
  stress: {
    agentTone: 'reassuring',
    speechSpeed: 'slow',
    responseType: 'clarification',
    responseDelayMs: 600,
    suggestedPhrases: [
      'نگران نباشید، با هم حلش می‌کنیم',
      'آروم باشید، راه‌حل داریم',
      'می‌فهمم که سخته، بیاید گزینه‌ها رو ببینیم',
      'کاملاً درکتون می‌کنم... بیاید با هم یه راه عملی پیدا کنیم'
    ]
  },
  anger_low: {
    agentTone: 'calm',
    speechSpeed: 'slow',
    responseType: 'de_escalation',
    responseDelayMs: 700,
    suggestedPhrases: [
      'کاملاً حق دارید ناراحت باشید',
      'درک می‌کنم ناراحتی‌تون رو',
      'بذارید ببینم چطور می‌تونم کمک کنم',
      'حق دارید ناراحت باشید... اجازه بدید آروم‌تر بررسی کنیم'
    ]
  },
  anger_high: {
    agentTone: 'calm',
    speechSpeed: 'slow',
    responseType: 'de_escalation',
    responseDelayMs: 800,
    suggestedPhrases: [
      'لطفاً به من فرصت بدید توضیح بدم',
      'می‌فهمم عصبانی هستید، بیاید با هم حلش کنیم',
      'من اینجام که کمک کنم، نه اینکه اذیت کنم',
      'حق دارید ناراحت باشید... اجازه بدید آروم‌تر بررسی کنیم'
    ]
  },
  hesitation: {
    agentTone: 'reassuring',
    speechSpeed: 'normal',
    responseType: 'clarification',
    responseDelayMs: 500,
    suggestedPhrases: [
      'اگه سوالی دارید، بپرسید',
      'وقت دارید فکر کنید',
      'بذارید بیشتر توضیح بدم'
    ]
  },
  confidence: {
    agentTone: 'professional',
    speechSpeed: 'normal',
    responseType: 'negotiation',
    responseDelayMs: 400,
    suggestedPhrases: [
      'عالیه، پس توافق کردیم',
      'خوشحالم از این تصمیم',
      'ممنون از اعتمادتون'
    ]
  },
  despair: {
    agentTone: 'empathetic',
    speechSpeed: 'slow',
    responseType: 'encouragement',
    responseDelayMs: 700,
    suggestedPhrases: [
      'می‌فهمم شرایط سخته',
      'بیاید با هم یه راه‌حل پیدا کنیم',
      'همه چیز قابل حله، نگران نباشید',
      'می‌فهمم شرایط آسون نیست... تنها نیستید'
    ]
  }
};

// Human timing configurations based on context
const HUMAN_TIMING: Record<EmotionLabel, HumanTimingConfig> = {
  calm: { responseDelayMs: 100, pauseDuration: 100, speakingSpeed: 'normal' },
  empathy: { responseDelayMs: 150, pauseDuration: 100, speakingSpeed: 'normal' },
  stress: { responseDelayMs: 150, pauseDuration: 150, speakingSpeed: 'slow' },
  anger_low: { responseDelayMs: 200, pauseDuration: 150, speakingSpeed: 'slow' },
  anger_high: { responseDelayMs: 200, pauseDuration: 200, speakingSpeed: 'slow' },
  hesitation: { responseDelayMs: 150, pauseDuration: 150, speakingSpeed: 'normal' },
  confidence: { responseDelayMs: 100, pauseDuration: 100, speakingSpeed: 'normal' },
  despair: { responseDelayMs: 200, pauseDuration: 150, speakingSpeed: 'slow' }
};

/**
 * Normalize Persian text for better keyword matching
 */
function normalizePersian(text: string): string {
  return text
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/\u200C/g, '') // Remove ZWNJ
    .toLowerCase()
    .trim();
}

/**
 * Detect emotion from Persian text with confidence scoring
 */
export function detectEmotion(text: string): EmotionDetection {
  const normalizedText = normalizePersian(text);
  const scores: Record<EmotionLabel, number> = {
    calm: 0,
    empathy: 0,
    stress: 0,
    anger_low: 0,
    anger_high: 0,
    hesitation: 0,
    confidence: 0,
    despair: 0
  };

  // Score based on keywords and patterns
  for (const [emotion, data] of Object.entries(EMOTION_KEYWORDS)) {
    const emotionKey = emotion as EmotionLabel;
    
    // Check keywords
    for (const keyword of data.keywords) {
      const normalizedKeyword = normalizePersian(keyword);
      if (normalizedText.includes(normalizedKeyword)) {
        scores[emotionKey] += 15;
      }
    }
    
    // Check patterns
    for (const pattern of data.patterns) {
      if (pattern.test(normalizedText)) {
        scores[emotionKey] += 20;
      }
    }
  }

  // Find dominant emotion
  let maxScore = 0;
  let dominantEmotion: EmotionLabel = 'calm';
  
  for (const [emotion, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      dominantEmotion = emotion as EmotionLabel;
    }
  }

  // Calculate confidence (0-100)
  const confidence = Math.min(100, maxScore);
  
  // Determine intensity
  let intensity: 'low' | 'medium' | 'high' = 'low';
  if (confidence > 60) intensity = 'high';
  else if (confidence > 30) intensity = 'medium';

  return {
    emotion: dominantEmotion,
    confidence,
    persianLabel: EMOTION_PERSIAN_LABELS[dominantEmotion],
    intensity
  };
}

/**
 * Get response policy based on detected emotion
 */
export function getEmotionPolicy(emotion: EmotionLabel): EmotionPolicy {
  return EMOTION_POLICIES[emotion];
}

/**
 * Get human timing configuration for natural responses
 */
export function getHumanTiming(emotion: EmotionLabel): HumanTimingConfig {
  return HUMAN_TIMING[emotion];
}

/**
 * Analyze emotion timeline across multiple messages
 */
export function analyzeEmotionTimeline(messages: string[]): {
  timeline: EmotionTimeline[];
  dominantEmotion: EmotionLabel;
  emotionTransitions: { from: EmotionLabel; to: EmotionLabel; messageIndex: number }[];
  overallTrend: 'improving' | 'worsening' | 'stable';
} {
  const timeline: EmotionTimeline[] = [];
  const emotionTransitions: { from: EmotionLabel; to: EmotionLabel; messageIndex: number }[] = [];
  
  let previousEmotion: EmotionLabel | null = null;
  const emotionCounts: Record<EmotionLabel, number> = {
    calm: 0, empathy: 0, stress: 0, anger_low: 0,
    anger_high: 0, hesitation: 0, confidence: 0, despair: 0
  };

  messages.forEach((message, index) => {
    const detection = detectEmotion(message);
    
    timeline.push({
      timestamp: Date.now() + (index * 1000), // Simulated timestamps
      emotion: detection.emotion,
      confidence: detection.confidence,
      messageIndex: index
    });
    
    emotionCounts[detection.emotion]++;
    
    // Track transitions
    if (previousEmotion && previousEmotion !== detection.emotion) {
      emotionTransitions.push({
        from: previousEmotion,
        to: detection.emotion,
        messageIndex: index
      });
    }
    
    previousEmotion = detection.emotion;
  });

  // Find dominant emotion
  let dominantEmotion: EmotionLabel = 'calm';
  let maxCount = 0;
  for (const [emotion, count] of Object.entries(emotionCounts)) {
    if (count > maxCount) {
      maxCount = count;
      dominantEmotion = emotion as EmotionLabel;
    }
  }

  // Determine overall trend
  const positiveEmotions: EmotionLabel[] = ['calm', 'empathy', 'confidence'];
  const negativeEmotions: EmotionLabel[] = ['stress', 'anger_low', 'anger_high', 'despair'];
  
  let trend: 'improving' | 'worsening' | 'stable' = 'stable';
  
  if (timeline.length >= 2) {
    const firstHalf = timeline.slice(0, Math.floor(timeline.length / 2));
    const secondHalf = timeline.slice(Math.floor(timeline.length / 2));
    
    const firstHalfNegative = firstHalf.filter(t => negativeEmotions.includes(t.emotion)).length;
    const secondHalfNegative = secondHalf.filter(t => negativeEmotions.includes(t.emotion)).length;
    
    const firstHalfPositive = firstHalf.filter(t => positiveEmotions.includes(t.emotion)).length;
    const secondHalfPositive = secondHalf.filter(t => positiveEmotions.includes(t.emotion)).length;
    
    if (secondHalfPositive > firstHalfPositive && secondHalfNegative < firstHalfNegative) {
      trend = 'improving';
    } else if (secondHalfNegative > firstHalfNegative && secondHalfPositive < firstHalfPositive) {
      trend = 'worsening';
    }
  }

  return {
    timeline,
    dominantEmotion,
    emotionTransitions,
    overallTrend: trend
  };
}

/**
 * Generate emotion-aware system prompt enhancement
 */
export function generateEmotionAwarePrompt(
  currentEmotion: EmotionDetection,
  emotionHistory: EmotionTimeline[]
): string {
  const policy = getEmotionPolicy(currentEmotion.emotion);
  const timing = getHumanTiming(currentEmotion.emotion);
  
  let prompt = `\n\n### تحلیل احساسی مشتری ###\n`;
  prompt += `احساس فعلی: ${currentEmotion.persianLabel} (اطمینان: ${currentEmotion.confidence}%)\n`;
  prompt += `شدت: ${currentEmotion.intensity === 'high' ? 'زیاد' : currentEmotion.intensity === 'medium' ? 'متوسط' : 'کم'}\n\n`;
  
  prompt += `### سیاست پاسخ‌گویی ###\n`;
  prompt += `لحن توصیه‌شده: ${policy.agentTone === 'calm' ? 'آرام' : 
    policy.agentTone === 'empathetic' ? 'همدلانه' : 
    policy.agentTone === 'firm' ? 'قاطع' : 
    policy.agentTone === 'reassuring' ? 'دلگرم‌کننده' : 'حرفه‌ای'}\n`;
  prompt += `سرعت صحبت: ${timing.speakingSpeed === 'slow' ? 'آهسته' : timing.speakingSpeed === 'fast' ? 'سریع' : 'عادی'}\n`;
  prompt += `نوع پاسخ: ${policy.responseType === 'de_escalation' ? 'آرام‌سازی' :
    policy.responseType === 'clarification' ? 'توضیح و روشن‌سازی' :
    policy.responseType === 'encouragement' ? 'تشویق و دلگرمی' :
    policy.responseType === 'negotiation' ? 'مذاکره' : 'استاندارد'}\n\n`;
  
  prompt += `### عبارات پیشنهادی ###\n`;
  policy.suggestedPhrases.forEach((phrase, i) => {
    prompt += `${i + 1}. "${phrase}"\n`;
  });
  
  // Add emotion history insight
  if (emotionHistory.length > 0) {
    const recentTransitions = emotionHistory.slice(-3);
    const emotions = recentTransitions.map(e => EMOTION_PERSIAN_LABELS[e.emotion]).join(' ← ');
    prompt += `\n### روند احساسی ###\n`;
    prompt += `مسیر احساسی: ${emotions}\n`;
  }
  
  return prompt;
}

/**
 * Add natural human-like delay before response
 */
export async function addHumanDelay(emotion: EmotionLabel): Promise<void> {
  const timing = getHumanTiming(emotion);
  // Add some randomness for more natural feel (±20%)
  const variance = timing.responseDelayMs * 0.2;
  const delay = timing.responseDelayMs + (Math.random() * variance * 2 - variance);
  return new Promise(resolve => setTimeout(resolve, delay));
}

/**
 * Get emotion intensity color for UI
 */
export function getEmotionColor(emotion: EmotionLabel): string {
  const colors: Record<EmotionLabel, string> = {
    calm: 'green',
    empathy: 'blue',
    stress: 'orange',
    anger_low: 'yellow',
    anger_high: 'red',
    hesitation: 'purple',
    confidence: 'teal',
    despair: 'gray'
  };
  return colors[emotion];
}

/**
 * Export all emotion labels for UI usage
 */
export function getAllEmotionLabels(): { value: EmotionLabel; label: string; color: string }[] {
  return Object.entries(EMOTION_PERSIAN_LABELS).map(([value, label]) => ({
    value: value as EmotionLabel,
    label,
    color: getEmotionColor(value as EmotionLabel)
  }));
}
