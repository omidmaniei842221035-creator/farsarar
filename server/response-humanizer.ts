/**
 * Response Humanizer - موتور انسانی‌سازی پاسخ
 * 
 * این ماژول پاسخ‌های AI رو به شکل یک انسان حرفه‌ای درمیاره
 * و از تکرار جلوگیری می‌کنه
 */

// ==================== BANNED PHRASES ====================
// عباراتی که نباید تکرار بشن - با جایگزین‌های متنوع

const BANNED_PHRASE_PATTERNS = [
  {
    // CRITICAL: Block "چطور میتونم کمکتون کنم" - most repeated phrase!
    pattern: /چطور(ی)?\s*(می[\u200c‌]?تونم|میتونم)\s*کمک[\s\u200c‌]*تون\s*کنم/gi,
    alternatives: [
      "بیاین با هم یه راهی پیدا کنیم",
      "می‌خوام یه پیشنهاد خوب بدم",
      "بیاین وضعیت رو بهتر کنیم",
      "می‌خوام یه راه‌حل عملی پیدا کنیم"
    ]
  },
  {
    // Block "می‌خوام کمکتون کنم" variations
    pattern: /(می[\u200c‌]?خوام|میخوام)\s*(که\s*)?(کمک[\s\u200c‌]*تون\s*کنم|بهتون\s*کمک\s*کنم)/gi,
    alternatives: [
      "بیاین یه راه‌حل پیدا کنیم",
      "می‌خوام یه پیشنهاد خوب بدم",
      "بیاین وضعیت رو درست کنیم"
    ]
  },
  {
    // Match: "بابت وضعیت حساب و پرداخت‌تون زنگ زدم" and variations
    pattern: /بابت\s*(وضعیت\s*)?(حساب|پرداخت|پرونده|بدهی|معوقه)[\s\u200c]*و?[\s\u200c]*(پرداخت)?[\s\u200c‌]*تون[\s\u200c]*(زنگ\s*زدم|تماس\s*گرفتم)/gi,
    alternatives: [
      "می‌خوام یه پیشنهاد خوب بهتون بدم",
      "یه موضوع مهم هست",
      "بیاین درباره حسابتون صحبت کنیم",
      "می‌خوام یه راه‌حل خوب باهاتون مطرح کنم"
    ]
  },
  {
    // Match any "زنگ زدم بابت" or "تماس گرفتم بابت/درباره/در مورد"
    pattern: /(زنگ\s*زدم|تماس\s*گرفتم)\s*(بابت|درباره|در\s*مورد)\s*(وضعیت\s*)?(پرونده|بدهی|حساب|پرداخت)/gi,
    alternatives: [
      "خواستم صحبت کنیم",
      "می‌خوام یه چیزی بگم",
      "یه موضوع مهم هست",
      "بیاین یه گفتگوی کوتاه داشته باشیم"
    ]
  },
  {
    // Match: "تماس گرفتم در مورد پرونده بدهی‌تون"
    pattern: /تماس\s*گرفتم\s*در\s*مورد\s*پرونده\s*بدهی[\u200c‌]*تون/gi,
    alternatives: [
      "می‌خوام یه راه‌حل پیدا کنیم",
      "بیاین صحبت کنیم",
      "یه موضوعی هست که می‌تونیم حلش کنیم",
      "خواستم کمکتون کنم"
    ]
  },
  {
    // Match generic: "پرونده بدهی"
    pattern: /پرونده\s*بدهی[\s\u200c‌]*(شما|تون)?/gi,
    alternatives: [
      "حسابتون",
      "وضعیتتون",
      "این موضوع",
      "مبلغ باقیمانده"
    ]
  },
  {
    // Match: any phrase starting with "بابت وضعیت"
    pattern: /بابت\s*وضعیت/gi,
    alternatives: [
      "درباره",
      "راجع به",
      "در مورد"
    ]
  }
];

// ==================== STAGE-BASED TEMPLATES ====================
// الگوهای مرحله‌ای برای هر بخش مکالمه

interface StageTemplate {
  openers: string[];
  bridges: string[];
  closers: string[];
}

const STAGE_TEMPLATES: Record<string, StageTemplate> = {
  opening: {
    openers: [
      "سلام و وقت بخیر",
      "سلام، امیدوارم حالتون خوب باشه"
    ],
    bridges: [
      "درباره وضعیت حسابتون تماس گرفتم",
      "یه موضوع مهمی درباره اقساطتون هست",
      "درباره بدهی معوقه‌تون زنگ زدم"
    ],
    closers: [
      "ممنون که وقت گذاشتین",
      "ممنون از همکاری‌تون"
    ]
  },
  rapport: {
    openers: [
      "متوجه‌ام که شرایط ممکنه سخت باشه",
      "می‌فهمم که این موضوعات استرس‌زا هستن",
      "حق با شماست که نگران هستین"
    ],
    bridges: [
      "بیاین با هم یه راهی پیدا کنیم",
      "مطمئنم می‌تونیم یه راه‌حلی پیدا کنیم",
      "می‌خوام یه پیشنهاد خوب بدم"
    ],
    closers: [
      "چه فکری دارین؟",
      "نظرتون چیه؟",
      "چطور می‌تونیم پیش بریم؟"
    ]
  },
  negotiation: {
    openers: [
      "خب، بیاین ببینیم چه گزینه‌هایی داریم",
      "چند تا راه هست که می‌تونیم پیش بریم",
      "می‌خوام چند تا پیشنهاد بدم"
    ],
    bridges: [
      "مثلاً می‌تونیم قسط‌بندی کنیم",
      "یه امکانی هست که شاید کمکتون کنه",
      "اگه بخواین، می‌تونیم یه برنامه‌ریزی کنیم"
    ],
    closers: [
      "کدوم گزینه براتون بهتره؟",
      "چه مبلغی و چه زمانی راحت‌ترین؟",
      "چطوره یه تاریخ مشخص کنیم؟"
    ]
  },
  commitment: {
    openers: [
      "عالیه، خوشحالم که داریم به نتیجه می‌رسیم",
      "خیلی خوبه، پس بیاین نهایی کنیم"
    ],
    bridges: [
      "پس ثبت می‌کنم که",
      "یه بار دیگه مرور کنیم"
    ],
    closers: [
      "منتظرتونم",
      "موفق باشین",
      "ممنون از همکاریتون"
    ]
  },
  objection: {
    openers: [
      "کاملاً درکتون می‌کنم",
      "حق با شماست",
      "می‌فهمم چی می‌گین"
    ],
    bridges: [
      "ولی شاید یه راه دیگه‌ای باشه",
      "بذارین یه پیشنهاد دیگه بدم",
      "فکر می‌کنم اگه اینطوری ببینیم، شاید راحت‌تر بشه"
    ],
    closers: [
      "چطوره این رو امتحان کنیم؟",
      "نظرتون چیه در مورد این گزینه؟"
    ]
  }
};

// ==================== RESPONSE VARIATIONS ====================
// تنوع‌دهنده‌های پاسخ

const SENTENCE_STARTERS = [
  "خب،",
  "ببینید،",
  "راستش،",
  "می‌دونین،",
  "یه چیزی بگم،",
  "فکر کنم",
  "به نظرم",
  "حالا",
  "آها،",
  "خوب،",
  ""  // Sometimes no starter
];

const ACKNOWLEDGMENTS = [
  "بله، متوجهم",
  "آره، می‌فهمم",
  "درسته",
  "حق با شماست",
  "متوجه شدم"
];

const FILLERS = [
  "یعنی...",
  "چطور بگم...",
  "ببینید...",
  "اینطوری بگم...",
  ""
];

// ==================== MAIN HUMANIZER FUNCTION ====================

export interface HumanizedResponse {
  text: string;
  wasModified: boolean;
  modificationType: string;
  stage: string;
}

// Track used phrases per session to avoid repetition
const sessionUsedPhrases = new Map<string, Set<string>>();

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getUnusedItem<T extends string>(arr: T[], usedSet: Set<string>): T {
  const unused = arr.filter(item => !usedSet.has(item));
  if (unused.length > 0) {
    const chosen = getRandomItem(unused);
    usedSet.add(chosen);
    return chosen;
  }
  // If all used, pick random anyway
  return getRandomItem(arr);
}

export function humanizeResponse(
  response: string,
  conversationStage: string,
  sessionId?: string,
  previousResponses: string[] = []
): HumanizedResponse {
  let modified = response;
  let wasModified = false;
  let modificationType = "none";
  
  // Get or create session tracking
  const usedPhrases = sessionId 
    ? (sessionUsedPhrases.get(sessionId) || new Set<string>())
    : new Set<string>();
  
  if (sessionId && !sessionUsedPhrases.has(sessionId)) {
    sessionUsedPhrases.set(sessionId, usedPhrases);
  }
  
  // 1. Replace banned phrases with alternatives
  for (const banned of BANNED_PHRASE_PATTERNS) {
    if (banned.pattern.test(modified)) {
      const replacement = getUnusedItem(banned.alternatives, usedPhrases);
      modified = modified.replace(banned.pattern, replacement);
      wasModified = true;
      modificationType = "banned_phrase_replaced";
      console.log(`[HUMANIZER] Replaced banned phrase with: "${replacement}"`);
    }
    // Reset regex lastIndex
    banned.pattern.lastIndex = 0;
  }
  
  // 2. Check for similarity with previous responses
  const normalizedCurrent = normalizeForComparison(modified);
  for (const prev of previousResponses.slice(-5)) {
    const normalizedPrev = normalizeForComparison(prev);
    const similarity = calculateSimilarity(normalizedCurrent, normalizedPrev);
    
    if (similarity > 0.6) {
      // Too similar - generate stage-appropriate alternative
      console.log(`[HUMANIZER] Response too similar (${(similarity * 100).toFixed(0)}%) - generating alternative`);
      const stage = STAGE_TEMPLATES[conversationStage] || STAGE_TEMPLATES.negotiation;
      
      const opener = getUnusedItem(stage.openers, usedPhrases);
      const bridge = getUnusedItem(stage.bridges, usedPhrases);
      const closer = getUnusedItem(stage.closers, usedPhrases);
      
      modified = `${opener}. ${bridge}. ${closer}`;
      wasModified = true;
      modificationType = "similarity_replacement";
      break;
    }
  }
  
  // 3. Add variety with random starter (40% chance if not already modified)
  if (!wasModified && Math.random() < 0.4) {
    const starter = getRandomItem(SENTENCE_STARTERS);
    if (starter && !modified.startsWith(starter)) {
      // Remove existing common starters
      modified = modified.replace(/^(خب[،,]?\s*|ببینید[،,]?\s*|راستش[،,]?\s*|می‌دونین[،,]?\s*)?/, '');
      modified = starter + " " + modified.trim();
      wasModified = true;
      modificationType = "starter_added";
    }
  }
  
  // 4. Add natural filler (15% chance)
  if (Math.random() < 0.15) {
    const filler = getRandomItem(FILLERS);
    if (filler && !modified.includes(filler)) {
      // Insert filler after first sentence or phrase
      const insertPoint = modified.indexOf('،');
      if (insertPoint > 10 && insertPoint < 50) {
        modified = modified.slice(0, insertPoint + 1) + ' ' + filler + ' ' + modified.slice(insertPoint + 1);
        modificationType += "+filler";
      }
    }
  }
  
  return {
    text: modified.trim(),
    wasModified,
    modificationType,
    stage: conversationStage
  };
}

// ==================== HELPER FUNCTIONS ====================

function normalizeForComparison(text: string): string[] {
  const stopWords = new Set([
    'و', 'که', 'با', 'از', 'به', 'در', 'را', 'این', 'آن', 'یک', 'هم',
    'برای', 'تا', 'بر', 'اگر', 'یا', 'اما', 'ولی', 'چون', 'پس'
  ]);
  
  return text
    .replace(/[\u200c\u200b\u200d\u00a0]/g, ' ')
    .replace(/[،.؟!؛:«»\-–—]/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .split(/\s+/)
    .map(w => w.trim())
    .filter(w => w.length > 1 && !stopWords.has(w));
}

function calculateSimilarity(words1: string[], words2: string[]): number {
  if (words1.length === 0 || words2.length === 0) return 0;
  
  const set2 = new Set(words2);
  let overlap = 0;
  
  for (const word of words1) {
    if (set2.has(word)) overlap++;
  }
  
  return overlap / Math.max(words1.length, set2.size);
}

// ==================== FINAL STAGE FILTER ====================
// اعمال می‌شه درست قبل از ارسال به کاربر

export function applyFinalFilter(
  response: string,
  isFirstMessage: boolean,
  sessionId?: string,
  previousResponses: string[] = []
): string {
  let filtered = response;
  
  // 1. Remove greetings if not first message
  if (!isFirstMessage) {
    filtered = filtered
      .replace(/^(سلام\s*(و\s*)?)?((صبح|ظهر|عصر|شب)\s*بخیر[،,]?\s*)?/i, '')
      .replace(/^وقت\s*بخیر[،,]?\s*/i, '')
      .replace(/^سلام[،,]?\s*/i, '')
      .trim();
  }
  
  // 2. Apply banned phrase filter one final time
  for (const banned of BANNED_PHRASE_PATTERNS) {
    if (banned.pattern.test(filtered)) {
      const usedPhrases = sessionId 
        ? (sessionUsedPhrases.get(sessionId) || new Set<string>())
        : new Set<string>();
      
      const replacement = getUnusedItem(banned.alternatives, usedPhrases);
      filtered = filtered.replace(banned.pattern, replacement);
      console.log(`[FINAL FILTER] Replaced: "${replacement}"`);
    }
    banned.pattern.lastIndex = 0;
  }
  
  // 3. Similarity check against previous responses
  const normalizedCurrent = normalizeForComparison(filtered);
  for (const prev of previousResponses.slice(-3)) {
    const similarity = calculateSimilarity(normalizedCurrent, normalizeForComparison(prev));
    if (similarity > 0.7) {
      const prefix = getRandomItem([
        "ببینید،",
        "خب،",
        ""
      ]);
      if (prefix) {
        filtered = prefix + " " + filtered;
      }
      console.log(`[FINAL FILTER] Added variation prefix due to similarity`);
      break;
    }
  }
  
  return filtered.trim();
}

// Clean up old sessions (call periodically)
export function cleanupOldSessions(maxAge: number = 3600000): void {
  // For now, just limit size
  if (sessionUsedPhrases.size > 1000) {
    const iterator = sessionUsedPhrases.keys();
    for (let i = 0; i < 500; i++) {
      const key = iterator.next().value;
      if (key) sessionUsedPhrases.delete(key);
    }
  }
}
