/**
 * Tone Styler - استایلر لحن
 * 
 * این ماژول یادگیری‌های پادکست را به پاسخ‌ها اعمال می‌کند
 * در عین حال که چارچوب وصول مطالبات حفظ می‌شود
 */

import type { EffectivePhrase, ConversationTechnique, CulturalElement, ProsodyPattern } from "./podcast-learning-engine";

// ==================== TYPES ====================

export interface PodcastLearningCache {
  phrasesByUseCase: Record<string, EffectivePhrase[]>;
  techniques: ConversationTechnique[];
  culturalElements: CulturalElement[];
  prosodyPatterns: ProsodyPattern[];
  fillers: string[];
  empathyPhrases: string[];
  negotiationPhrases: string[];
  closingPhrases: string[];
  lastUpdated: number;
}

export interface ToneStyledResponse {
  response: string;
  appliedTechniques: string[];
  prosodyHints: string[];
  naturalness: number; // 0-100
}

// ==================== PERSIAN TEXT NORMALIZATION ====================

function normalizePersian(text: string): string {
  return text
    .replace(/[\u200c\u200b\u200d\u00a0]/g, '') // Remove zero-width joiners/spaces
    .replace(/\s+/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/إ|أ/g, 'ا')
    .trim()
    .toLowerCase();
}

// ==================== TEHRANI DIALECT CONTRACTIONS ====================
// تبدیل فعل‌های رسمی به محاوره تهرانی

// تبدیل‌های محاوره تهرانی - با فاصله‌گذاری صریح برای یونیکد
// از آنجا که \b در جاوااسکریپت با فارسی کار نمی‌کند، از الگوهای صریح استفاده می‌کنیم
const TEHRANI_CONTRACTIONS: [RegExp, string][] = [
  // فعل‌های رایج - با فاصله یا ابتدا/انتهای رشته
  [/(^|\s)می‌توانم(\s|$|[،.؟!])/g, "$1می‌تونم$2"],
  [/(^|\s)می‌توانید(\s|$|[،.؟!])/g, "$1می‌تونید$2"],
  [/(^|\s)می‌توان(\s|$|[،.؟!])/g, "$1می‌شه$2"],
  [/(^|\s)نمی‌توانم(\s|$|[،.؟!])/g, "$1نمی‌تونم$2"],
  [/(^|\s)نمی‌توانید(\s|$|[،.؟!])/g, "$1نمی‌تونید$2"],
  [/(^|\s)نمی‌توان(\s|$|[،.؟!])/g, "$1نمی‌شه$2"],
  [/(^|\s)می‌شود(\s|$|[،.؟!])/g, "$1می‌شه$2"],
  [/(^|\s)نمی‌شود(\s|$|[،.؟!])/g, "$1نمی‌شه$2"],
  [/(^|\s)می‌خواهم(\s|$|[،.؟!])/g, "$1می‌خوام$2"],
  [/(^|\s)می‌خواهید(\s|$|[،.؟!])/g, "$1می‌خواید$2"],
  [/(^|\s)می‌خواهد(\s|$|[،.؟!])/g, "$1می‌خواد$2"],
  [/(^|\s)نمی‌خواهم(\s|$|[،.؟!])/g, "$1نمی‌خوام$2"],
  [/(^|\s)نمی‌خواهید(\s|$|[،.؟!])/g, "$1نمی‌خواید$2"],
  [/باید بگویم/g, "باید بگم"],
  [/باید بگویید/g, "باید بگید"],
  [/(^|\s)می‌گویم(\s|$|[،.؟!])/g, "$1می‌گم$2"],
  [/(^|\s)می‌گویید(\s|$|[،.؟!])/g, "$1می‌گید$2"],
  [/(^|\s)می‌گوید(\s|$|[،.؟!])/g, "$1می‌گه$2"],
  [/(^|\s)نمی‌گویم(\s|$|[،.؟!])/g, "$1نمی‌گم$2"],
  [/(^|\s)می‌دانم(\s|$|[،.؟!])/g, "$1می‌دونم$2"],
  [/(^|\s)می‌دانید(\s|$|[،.؟!])/g, "$1می‌دونید$2"],
  [/(^|\s)نمی‌دانم(\s|$|[،.؟!])/g, "$1نمی‌دونم$2"],
  [/(^|\s)می‌آیم(\s|$|[،.؟!])/g, "$1میام$2"],
  [/(^|\s)می‌آید(\s|$|[،.؟!])/g, "$1میاد$2"],
  [/(^|\s)می‌روم(\s|$|[،.؟!])/g, "$1می‌رم$2"],
  [/(^|\s)می‌روید(\s|$|[،.؟!])/g, "$1می‌رید$2"],
  [/(^|\s)می‌رود(\s|$|[،.؟!])/g, "$1می‌ره$2"],
  [/(^|\s)دارد(\s|$|[،.؟!])/g, "$1داره$2"],
  [/(^|\s)بروید(\s|$|[،.؟!])/g, "$1برید$2"],
  [/(^|\s)بروم(\s|$|[،.؟!])/g, "$1برم$2"],
  [/(^|\s)بگویید(\s|$|[،.؟!])/g, "$1بگید$2"],
  [/(^|\s)بگویم(\s|$|[،.؟!])/g, "$1بگم$2"],
  [/(^|\s)بخواهید(\s|$|[،.؟!])/g, "$1بخواید$2"],
  [/(^|\s)بخواهم(\s|$|[،.؟!])/g, "$1بخوام$2"],
  [/(^|\s)بدانید(\s|$|[،.؟!])/g, "$1بدونید$2"],
  [/(^|\s)بتوانید(\s|$|[،.؟!])/g, "$1بتونید$2"],
  [/(^|\s)بتوانم(\s|$|[،.؟!])/g, "$1بتونم$2"],
  
  // "است" فقط در آخر جمله یا قبل از نقطه/فاصله - نه وسط کلمه
  [/\sاست([\.،؟!\s]|$)/g, " ه$1"],
  
  // ضمایر و کلمات رایج
  [/(^|\s)ایشان(\s|$|[،.؟!])/g, "$1اون$2"],
  [/(^|\s)آنها(\s|$|[،.؟!])/g, "$1اونا$2"],
  [/این‌طور/g, "اینجوری"],
  [/آن‌طور/g, "اونجوری"],
  [/این‌گونه/g, "اینجوری"],
  [/(^|\s)چگونه(\s|$|[،.؟!])/g, "$1چجوری$2"],
  [/(^|\s)بسیار(\s|$|[،.؟!])/g, "$1خیلی$2"],
  [/(^|\s)اکنون(\s|$|[،.؟!])/g, "$1الان$2"],
  [/(^|\s)متشکرم(\s|$|[،.؟!])/g, "$1مرسی$2"],
  [/تشکر می‌کنم/g, "مرسی"],
  [/(^|\s)سپاسگزارم(\s|$|[،.؟!])/g, "$1ممنونم$2"],
  [/(^|\s)خداحافظ(\s|$|[،.؟!])/g, "$1خدافظ$2"],
  [/(^|\s)لطفاً(\s|$|[،.؟!])/g, "$1لطفا$2"],
  
  // عبارات رایج
  [/به نظر می‌رسد/g, "به نظر میاد"],
  [/نگران نباشید/g, "نگران نباش"],
  [/عذر می‌خواهم/g, "ببخشید"],
];

// ==================== WORD LIAISONS - اتصال کلمات ====================
// الگوهای اتصال کلمات در گفتار روان تهرانی - با مرز کلمه برای جلوگیری از خرابی
const WORD_LIAISONS: [RegExp, string][] = [
  // اتصال "من" با کلمات بعدی
  [/(^|\s)من هم(\s|$|[،.؟!])/g, "$1منم$2"],
  [/(^|\s)من که(\s|$|[،.؟!])/g, "$1منکه$2"],
  [/(^|\s)من را(\s|$|[،.؟!])/g, "$1منو$2"],
  
  // اتصال "تو" و "شما"
  [/(^|\s)تو هم(\s|$|[،.؟!])/g, "$1توام$2"],
  [/(^|\s)تو را(\s|$|[،.؟!])/g, "$1تورو$2"],
  [/(^|\s)شما را(\s|$|[،.؟!])/g, "$1شمارو$2"],
  [/(^|\s)شما هم(\s|$|[،.؟!])/g, "$1شمام$2"],
  
  // اتصال "او/این/آن"
  [/(^|\s)او را(\s|$|[،.؟!])/g, "$1اونو$2"],
  [/(^|\s)این را(\s|$|[،.؟!])/g, "$1اینو$2"],
  [/(^|\s)آن را(\s|$|[،.؟!])/g, "$1اونو$2"],
  [/(^|\s)این هم(\s|$|[،.؟!])/g, "$1اینم$2"],
  [/(^|\s)آن هم(\s|$|[،.؟!])/g, "$1اونم$2"],
  
  // اتصال "چه" و "که"
  [/(^|\s)چه طور(\s|$|[،.؟!])/g, "$1چطور$2"],
  [/(^|\s)چه کار(\s|$|[،.؟!])/g, "$1چیکار$2"],
  [/(^|\s)چه جور(\s|$|[،.؟!])/g, "$1چجور$2"],
  
  // اتصال حروف اضافه
  [/(^|\s)برای من(\s|$|[،.؟!])/g, "$1برام$2"],
  [/(^|\s)برای تو(\s|$|[،.؟!])/g, "$1برات$2"],
  [/(^|\s)برای شما(\s|$|[،.؟!])/g, "$1براتون$2"],
  [/(^|\s)برای ما(\s|$|[،.؟!])/g, "$1برامون$2"],
  [/(^|\s)برای او(\s|$|[،.؟!])/g, "$1براش$2"],
  [/(^|\s)از من(\s|$|[،.؟!])/g, "$1ازم$2"],
  [/(^|\s)از تو(\s|$|[،.؟!])/g, "$1ازت$2"],
  [/(^|\s)از شما(\s|$|[،.؟!])/g, "$1ازتون$2"],
  [/(^|\s)به من(\s|$|[،.؟!])/g, "$1بهم$2"],
  [/(^|\s)به تو(\s|$|[،.؟!])/g, "$1بهت$2"],
  [/(^|\s)به شما(\s|$|[،.؟!])/g, "$1بهتون$2"],
  [/(^|\s)با من(\s|$|[،.؟!])/g, "$1باهام$2"],
  [/(^|\s)با تو(\s|$|[،.؟!])/g, "$1باهات$2"],
  [/(^|\s)با شما(\s|$|[،.؟!])/g, "$1باهاتون$2"],
  
  // اتصال ضمایر ملکی
  [/(^|\s)مال من(\s|$|[،.؟!])/g, "$1ماله من$2"],
  [/(^|\s)مال تو(\s|$|[،.؟!])/g, "$1ماله تو$2"],
  [/(^|\s)برای چی(\s|$|[،.؟!])/g, "$1برا چی$2"],
  
  // اتصال فعل‌ها - با مرز کلمه
  [/(^|\s)می‌آید که(\s|$|[،.؟!])/g, "$1میاد که$2"],
  [/(^|\s)می‌رود که(\s|$|[،.؟!])/g, "$1می‌ره که$2"],
  [/(^|\s)خواهد شد(\s|$|[،.؟!])/g, "$1می‌شه$2"],
  [/(^|\s)می‌باشد(\s|$|[،.؟!])/g, "$1هست$2"],
  [/(^|\s)نمی‌باشد(\s|$|[،.؟!])/g, "$1نیست$2"],
];

// ==================== STREET PRONUNCIATIONS - تلفظ کوچه خیابانی ====================
// تلفظ‌های محاوره‌ای تهرانی که در خیابان استفاده می‌شود - با مرز کلمه
const STREET_PRONUNCIATIONS: [RegExp, string][] = [
  // تلفظ‌های خاص تهرانی - با مرز کلمه
  [/(^|\s)وقتی(\s|$|[،.؟!])/g, "$1وختی$2"],
  [/(^|\s)وقتی که(\s|$|[،.؟!])/g, "$1وختی که$2"],
  
  // عبارات خیابانی - با مرز کلمه
  [/(^|\s)چی شده(\s|$|[،.؟!])/g, "$1چیشده$2"],
  [/(^|\s)چی کار می‌کنی(\s|$|[،.؟!])/g, "$1چیکار می‌کنی$2"],
  
  // اختصارات رایج در گفتار - با مرز کلمه
  [/(^|\s)یک کم(\s|$|[،.؟!])/g, "$1یکم$2"],
  [/(^|\s)یک ذره(\s|$|[،.؟!])/g, "$1یه ذره$2"],
  [/(^|\s)چند تا(\s|$|[،.؟!])/g, "$1چنتا$2"],
  [/(^|\s)هیچ کس(\s|$|[،.؟!])/g, "$1هیشکی$2"],
  [/(^|\s)هیچ چیز(\s|$|[،.؟!])/g, "$1هیچی$2"],
  [/(^|\s)چرا که(\s|$|[،.؟!])/g, "$1چراکه$2"],
];

// ==================== RHYTHM MARKERS - نشانه‌های ریتم ====================
// عبارات کشیده و تأکیدی در گفتار طبیعی - با مرز کلمه
const RHYTHM_ENHANCEMENTS: [RegExp, string][] = [
  // کشیده کردن کلمات تأکیدی - با مرز کلمه
  [/(^|\s)خیلی مهم(\s|$|[،.؟!])/g, "$1خیـلی مهم$2"],
  [/(^|\s)واقعاً(\s|$|[،.؟!])/g, "$1واقعاااً$2"],
  [/(^|\s)حتماً(\s|$|[،.؟!])/g, "$1حتماااً$2"],
  
  // اضافه کردن مکث طبیعی در ابتدای جملات
  [/^ببین،/g, "ببین... "],
  [/^خب،/g, "خب... "],
  [/^راستش،/g, "راستش... "],
  [/^یعنی،/g, "یعنی... "],
];

// تبدیل متن به لهجه تهرانی با اتصال کلمات و تلفظ خیابانی
function applyTehraniDialect(text: string): string {
  let result = text;
  
  // مرحله ۱: تبدیل‌های اصلی فعل و کلمات
  for (const [pattern, replacement] of TEHRANI_CONTRACTIONS) {
    result = result.replace(pattern, replacement);
  }
  
  // مرحله ۲: اتصال کلمات به هم (liaisons)
  for (const [pattern, replacement] of WORD_LIAISONS) {
    result = result.replace(pattern, replacement);
  }
  
  // مرحله ۳: تلفظ کوچه خیابانی
  for (const [pattern, replacement] of STREET_PRONUNCIATIONS) {
    result = result.replace(pattern, replacement);
  }
  
  // مرحله ۴: نشانه‌های ریتم و تأکید
  for (const [pattern, replacement] of RHYTHM_ENHANCEMENTS) {
    result = result.replace(pattern, replacement);
  }
  
  return result;
}

// ==================== DEBT COLLECTION CONTEXT ====================

// All anchors normalized for matching
const DEBT_COLLECTION_ANCHORS = [
  "پرداخت", "بدهی", "مبلغ", "قسط", "تسویه", 
  "موعد", "سررسید", "واریز", "حساب", "بانک",
  "پرونده", "وضعیت", "مهلت", "توافق", "تعهد"
];

// All phrases MUST contain at least one debt anchor keyword - به لهجه تهرانی
// NOTE: NEVER use repetitive phrases like "بابت وضعیت حساب زنگ زدم" - these are BANNED
const DEBT_COLLECTION_PHRASES: Record<string, string[]> = {
  opening: [
    "می‌خوام یه راه‌حل خوب براتون پیشنهاد بدم...",
    "ببین، یه خبر خوبی دارم برای حسابتون...",
    "خب، بیا با هم یه برنامه خوب برای پرداخت بچینیم..."
  ],
  reminder: [
    "یادته که گفتی پرداخت می‌کنی؟",
    "فقط می‌خوام مطمئن شم که موعد پرداخت یادته...",
    "قبلاً صحبت کرده بودیم درباره تسویه بدهی..."
  ],
  negotiation: [
    "خب، بیا ببینیم چجوری می‌تونیم این بدهی رو حل کنیم...",
    "نظرت چیه یه راه‌حلی برای پرداخت پیدا کنیم که هر دو راضی باشیم؟",
    "می‌تونیم یه برنامه قسطی برای پرداخت بدهی بچینیم..."
  ],
  commitment: [
    "پس می‌تونم رو پرداختت حساب کنم؟",
    "خب، پس واریز می‌کنی به حساب بانک دیگه؟",
    "می‌خوام مطمئن شم که این توافق پرداخت ثبت شه..."
  ],
  closing: [
    "خیلی ممنون، منتظر پرداختت هستم...",
    "منتظر خبر خوب واریز هستم...",
    "مراقب باش، یادت نره پرداخت رو انجام بدی..."
  ]
};

// فیلرهای طبیعی تهرانی
const NATURAL_FILLERS = [
  "ببین...",
  "راستش...",
  "خب...",
  "یعنی...",
  "حالا...",
  "آها...",
  "می‌دونید که..."
];

// پل‌های همدلی به لهجه تهرانی
const EMPATHY_BRIDGES = [
  "درک می‌کنم که شرایط سخته...",
  "می‌فهمم، واقعاً سخته...",
  "حق باهاته، ولی...",
  "منم جای تو بودم همین حس رو داشتم...",
  "متوجه نگرانیت هستم...",
  "آره می‌دونم، سخته...",
  "حالت رو درک می‌کنم..."
];

// ==================== LEARNING CACHE ====================

let learningCache: PodcastLearningCache | null = null;

export function updateLearningCache(learnings: Array<{
  effectivePhrases: EffectivePhrase[];
  conversationTechniques: ConversationTechnique[];
  culturalElements: CulturalElement[];
  prosodyPatterns: ProsodyPattern[];
}>): void {
  const cache: PodcastLearningCache = {
    phrasesByUseCase: {},
    techniques: [],
    culturalElements: [],
    prosodyPatterns: [],
    fillers: [...NATURAL_FILLERS],
    empathyPhrases: [...EMPATHY_BRIDGES],
    negotiationPhrases: [...DEBT_COLLECTION_PHRASES.negotiation],
    closingPhrases: [...DEBT_COLLECTION_PHRASES.closing],
    lastUpdated: Date.now()
  };

  for (const learning of learnings) {
    for (const phrase of learning.effectivePhrases || []) {
      if (!cache.phrasesByUseCase[phrase.useCase]) {
        cache.phrasesByUseCase[phrase.useCase] = [];
      }
      if (!cache.phrasesByUseCase[phrase.useCase].some(p => p.phrase === phrase.phrase)) {
        cache.phrasesByUseCase[phrase.useCase].push(phrase);
      }
      
      if (phrase.useCase === 'empathy' && !cache.empathyPhrases.includes(phrase.phrase)) {
        cache.empathyPhrases.push(phrase.phrase);
      }
      if (phrase.useCase === 'negotiation' && !cache.negotiationPhrases.includes(phrase.phrase)) {
        cache.negotiationPhrases.push(phrase.phrase);
      }
      if (phrase.useCase === 'closing' && !cache.closingPhrases.includes(phrase.phrase)) {
        cache.closingPhrases.push(phrase.phrase);
      }
    }

    for (const technique of learning.conversationTechniques || []) {
      if (!cache.techniques.some(t => t.technique === technique.technique)) {
        cache.techniques.push(technique);
      }
    }

    for (const element of learning.culturalElements || []) {
      if (!cache.culturalElements.some(e => e.element === element.element)) {
        cache.culturalElements.push(element);
      }
    }

    for (const pattern of learning.prosodyPatterns || []) {
      if (!cache.prosodyPatterns.some(p => p.pattern === pattern.pattern)) {
        cache.prosodyPatterns.push(pattern);
      }
    }
  }

  learningCache = cache;
}

export function getLearningCache(): PodcastLearningCache | null {
  return learningCache;
}

// ==================== DEBT CONTEXT VALIDATION ====================

function hasDebtContext(text: string): boolean {
  const normalizedText = normalizePersian(text);
  return DEBT_COLLECTION_ANCHORS.some(anchor => {
    const normalizedAnchor = normalizePersian(anchor);
    return normalizedText.includes(normalizedAnchor);
  });
}

function ensureDebtContext(response: string, context: 'opening' | 'reminder' | 'negotiation' | 'commitment' | 'closing'): string {
  if (hasDebtContext(response)) {
    return response;
  }
  
  const contextPhrases = DEBT_COLLECTION_PHRASES[context];
  if (contextPhrases && contextPhrases.length > 0) {
    const randomPhrase = contextPhrases[Math.floor(Math.random() * contextPhrases.length)];
    return response + " " + randomPhrase;
  }
  
  return response;
}

// ==================== TONE STYLING ====================

function addNaturalFiller(text: string, probability: number = 0.3): string {
  if (Math.random() > probability) return text;
  
  const cache = getLearningCache();
  const fillers = cache?.fillers || NATURAL_FILLERS;
  const filler = fillers[Math.floor(Math.random() * fillers.length)];
  
  if (text.startsWith(filler)) return text;
  
  const sentences = text.split(/(?<=[.؟!])\s+/);
  if (sentences.length > 1) {
    const insertIdx = Math.floor(Math.random() * (sentences.length - 1)) + 1;
    sentences.splice(insertIdx, 0, filler);
    return sentences.join(' ');
  }
  
  return filler + " " + text;
}

function injectEmpathyBridge(text: string, emotion: string): string {
  const needsEmpathy = ['angry', 'anxious', 'sad', 'hesitant'].includes(emotion);
  if (!needsEmpathy) return text;
  
  const cache = getLearningCache();
  const empathyPhrases = cache?.empathyPhrases || EMPATHY_BRIDGES;
  
  if (empathyPhrases.some(phrase => text.includes(phrase))) {
    return text;
  }
  
  const bridge = empathyPhrases[Math.floor(Math.random() * empathyPhrases.length)];
  return bridge + " " + text;
}

function applyProsodyHints(text: string): { text: string; hints: string[] } {
  const hints: string[] = [];
  const cache = getLearningCache();
  
  if (text.includes('...')) {
    hints.push('pause:medium');
  }
  
  if (text.includes('؟')) {
    hints.push('pitch:rising');
  }
  
  if (text.includes('!')) {
    hints.push('emphasis:strong');
  }
  
  if (cache?.prosodyPatterns && cache.prosodyPatterns.length > 0) {
    for (const pattern of cache.prosodyPatterns) {
      if (pattern.examplePhrases.some(phrase => text.includes(phrase))) {
        hints.push(`pattern:${pattern.pattern}`);
      }
    }
  }
  
  return { text, hints };
}

function applyConversationTechnique(text: string, context: string): { text: string; technique: string | null } {
  const cache = getLearningCache();
  if (!cache?.techniques || cache.techniques.length === 0) {
    return { text, technique: null };
  }
  
  const sortedTechniques = [...cache.techniques].sort((a, b) => b.effectiveness - a.effectiveness);
  
  for (const technique of sortedTechniques.slice(0, 3)) {
    if (technique.examples && technique.examples.length > 0) {
      const example = technique.examples[Math.floor(Math.random() * technique.examples.length)];
      
      if (hasDebtContext(example) || !DEBT_COLLECTION_ANCHORS.some(a => text.includes(a))) {
        return { text, technique: technique.persianName };
      }
    }
  }
  
  return { text, technique: null };
}

// ==================== MAIN STYLING FUNCTION ====================

export function styleTone(
  response: string,
  emotion: string,
  context: 'opening' | 'reminder' | 'negotiation' | 'commitment' | 'closing' = 'negotiation'
): ToneStyledResponse {
  const appliedTechniques: string[] = [];
  let styledResponse = response;
  
  // اول لهجه تهرانی رو اعمال کن
  styledResponse = applyTehraniDialect(styledResponse);
  appliedTechniques.push('tehrani-dialect');
  
  styledResponse = ensureDebtContext(styledResponse, context);
  appliedTechniques.push('debt-context-anchor');
  
  styledResponse = addNaturalFiller(styledResponse, 0.4);
  appliedTechniques.push('natural-filler');
  
  styledResponse = injectEmpathyBridge(styledResponse, emotion);
  if (styledResponse !== response) {
    appliedTechniques.push('empathy-bridge');
  }
  
  const techniqueResult = applyConversationTechnique(styledResponse, context);
  styledResponse = techniqueResult.text;
  if (techniqueResult.technique) {
    appliedTechniques.push(techniqueResult.technique);
  }
  
  const prosodyResult = applyProsodyHints(styledResponse);
  styledResponse = prosodyResult.text;
  
  const cache = getLearningCache();
  const naturalness = cache ? 
    Math.min(100, 50 + (cache.techniques.length * 5) + (Object.keys(cache.phrasesByUseCase).length * 10)) : 
    50;
  
  return {
    response: styledResponse,
    appliedTechniques,
    prosodyHints: prosodyResult.hints,
    naturalness
  };
}

// ==================== GENERATE DEBT-FOCUSED RESPONSE ====================

export type DebtResponseContext = 
  | "greeting"           
  | "payment_inquiry"    
  | "negotiation"        
  | "objection_handling" 
  | "commitment_request" 
  | "follow_up"          
  | "closing";           

// All templates MUST contain at least one debt anchor keyword
// NOTE: BANNED PHRASES - Never use: "زنگ زدم بابت", "تماس گرفتم در مورد پرونده", "بابت وضعیت حساب"
// EXPANDED: More variations to prevent repetition

// Session-based tracking for used debt templates
const usedDebtTemplatesPerSession = new Map<string, Set<string>>();

function getUnusedDebtTemplate(
  templates: string[], 
  sessionId?: string
): string {
  if (!sessionId) {
    return templates[Math.floor(Math.random() * templates.length)];
  }
  
  if (!usedDebtTemplatesPerSession.has(sessionId)) {
    usedDebtTemplatesPerSession.set(sessionId, new Set());
  }
  const usedTemplates = usedDebtTemplatesPerSession.get(sessionId)!;
  
  // Find unused templates
  const unused = templates.filter(t => !usedTemplates.has(t));
  
  if (unused.length === 0) {
    // All used, reset and pick random
    usedTemplates.clear();
    return templates[Math.floor(Math.random() * templates.length)];
  }
  
  const chosen = unused[Math.floor(Math.random() * unused.length)];
  usedTemplates.add(chosen);
  return chosen;
}

// Cleanup old sessions (keep last 100)
export function cleanupDebtTemplateTracking(): void {
  if (usedDebtTemplatesPerSession.size > 100) {
    const keys = Array.from(usedDebtTemplatesPerSession.keys());
    for (let i = 0; i < keys.length - 100; i++) {
      usedDebtTemplatesPerSession.delete(keys[i]);
    }
  }
}

const DEBT_RESPONSE_TEMPLATES: Record<DebtResponseContext, Record<string, string[]>> = {
  greeting: {
    neutral: [
      "بذارید ببینیم چطور می‌تونیم این موضوع حساب رو با هم حل کنیم...",
      "می‌خوام یه گزینه خوب برای تسویه بدهی بهتون پیشنهاد بدم...",
      "یه راه‌حل خوب برای پرداخت دارم که فکر می‌کنم بدردتون بخوره...",
      "خب، بیاید ببینیم چه گزینه‌هایی برای حساب‌تون داریم...",
      "می‌خوام یه پیشنهاد خوب درباره بدهی‌تون بهتون بدم...",
      "فرصت خوبی هست که برنامه‌ای برای پرداخت بچینیم..."
    ],
    cooperative: [
      "خوشحالم که می‌تونم کمکتون کنم. بیاید یه برنامه خوب برای پرداخت بچینیم...",
      "عالیه! بذارید با هم یه راه‌حل مناسب برای حساب‌تون پیدا کنیم...",
      "خوبه که داریم صحبت می‌کنیم. یه پیشنهاد خوب برای تسویه دارم..."
    ],
    angry: [
      "می‌فهمم که شاید الان بهترین زمان نباشه، ولی یه راه‌حل خوب برای مبلغ بدهی دارم...",
      "درک می‌کنم که شرایط سخته، ولی بیاید یه راه‌حل منطقی پیدا کنیم...",
      "نگران نباشید، هدف این تماس فقط کمک برای حل مشکل حساب‌تونه..."
    ]
  },
  payment_inquiry: {
    neutral: [
      "خب، می‌خواستم ببینم امکان پرداخت هست یا نه؟",
      "راستش می‌خوام یه راه‌حل خوب برای حساب‌تون پیشنهاد بدم...",
      "چه زمانی براتون مناسب‌تره که مبلغ رو تسویه کنیم؟",
      "می‌خوام ببینم چطور می‌تونیم این موضوع حساب رو حل کنیم...",
      "خب، بگید چه برنامه‌ای برای پرداخت دارید؟",
      "می‌خوام یه گزینه خوب برای تسویه بدهی بهتون بدم..."
    ],
    hesitant: [
      "ببینید... می‌فهمم که شاید شرایط سخت باشه، ولی می‌خواستم ببینم چه کاری برای پرداخت بدهی از دستم برمیاد؟",
      "نگران نباشید، فقط می‌خوام ببینم چطور می‌تونم کمکتون کنم...",
      "درک می‌کنم، بذارید ببینیم چه راه‌حلی براتون مناسب‌تره..."
    ],
    cooperative: [
      "عالیه که همکاری می‌کنید. خب چه زمانی می‌تونید مبلغ رو واریز کنید؟",
      "خوشحالم که می‌خواید حل کنید. چه مبلغی رو می‌تونید پرداخت کنید؟",
      "عالیه! بگید کی می‌تونید واریز کنید که من ثبتش کنم..."
    ]
  },
  negotiation: {
    neutral: [
      "خب، بیاید ببینیم چطور می‌تونیم برای پرداخت بدهی یه راه‌حل پیدا کنیم...",
      "نظرتون چیه یه برنامه قسطی برای تسویه بدهی بچینیم؟ اینجوری راحت‌تر می‌شه...",
      "چه مبلغی الان می‌تونید پرداخت کنید؟ بیاید با همون شروع کنیم...",
      "می‌تونیم مبلغ رو به چند قسط تقسیم کنیم. چطوره؟",
      "بگید چه راه‌حلی براتون قابل قبول‌تره؟",
      "بیاید با هم یه برنامه منطقی برای پرداخت بچینیم..."
    ],
    anxious: [
      "نگران نباشید، می‌تونیم برای پرداخت یه راهی پیدا کنیم. چه مبلغی براتون امکان‌پذیره؟",
      "استرس نداشته باشید، من اینجام که کمک کنم. بگید چه شرایطی دارید...",
      "آروم باشید، حتما یه راه‌حل پیدا می‌کنیم. چه مبلغی می‌تونید در نظر بگیرید؟"
    ],
    angry: [
      "درک می‌کنم که ناراحتید. ولی بیاید یه راه‌حل منطقی برای تسویه بدهی پیدا کنیم...",
      "حق دارید که عصبانی باشید، ولی بذارید یه راهی پیدا کنیم...",
      "می‌فهمم، ولی اگه با هم همکاری کنیم می‌تونیم حلش کنیم..."
    ],
    sad: [
      "می‌فهمم شرایط سخته. بذارید ببینم چه کمکی برای پرداخت بدهی می‌تونم بکنم...",
      "درک می‌کنم که الان شرایط سخته. بیاید یه راه آسون‌تر پیدا کنیم...",
      "غصه نخورید، حتما یه راه‌حل هست. چه مبلغی الان امکان‌پذیره؟"
    ],
    hesitant: [
      "ببین دو راه داری: قسط‌بندی ۳ ماهه یا درخواست امهال از شعبه. کدوم بهتره برات؟",
      "مثلاً ماهی ۵۰۰ هزار تومن بدی، ۶ ماهه تسویه می‌شه. چطوره؟",
      "حتی یه میلیون هم شروع خوبیه که پرونده‌ات فعال بمونه. این هفته می‌تونی؟"
    ]
  },
  objection_handling: {
    angry: [
      "حق با شماست که ناراحتید. ولی این تماس درباره بدهی فقط برای کمکه، نه فشار آوردن...",
      "می‌فهمم، واقعاً درک می‌کنم. ولی اگه با هم همکاری کنیم، می‌تونیم مشکل پرداخت رو حل کنیم..."
    ],
    anxious: [
      "نگران نباشید، قرار نیست اتفاق بدی بیفته. فقط می‌خوام برای تسویه بدهی کمک کنم...",
      "استرس نداشته باشید. من اینجام که یه راه‌حل خوب برای پرداخت پیدا کنیم..."
    ],
    hesitant: [
      "ببین، می‌تونی قسط‌بندی کنی - مثلاً ۳ قسط تا سه ماه آینده. یا درخواست امهال بدی.",
      "یه راه ساده داری: نصفش رو الان بده، بقیه رو ماه دیگه. اینجوری فشار نمیاد."
    ]
  },
  commitment_request: {
    cooperative: [
      "عالیه! پس می‌تونم روی این تاریخ برای پرداخت حساب کنم؟",
      "خیلی خوبه. فقط بگید دقیقاً کی مبلغ رو واریز می‌کنید که من ثبت کنم..."
    ],
    hesitant: [
      "خب، یه تاریخ تقریبی برای پرداخت هم خوبه. کی فکر می‌کنید بتونید؟",
      "حتی اگه یه قسط کوچیک از بدهی هم باشه، شروع خوبیه. چطوره؟"
    ],
    neutral: [
      "پس توافق‌مون این شد که تا اون تاریخ مبلغ رو واریز می‌کنید، درسته؟",
      "خب، من این تعهد پرداخت رو ثبت می‌کنم. مرسی از همکاری‌تون..."
    ]
  },
  follow_up: {
    neutral: [
      "خواستم پیگیری کنم، یادتون هست که قول داده بودید پرداخت کنید؟",
      "فقط یه یادآوری کوتاه برای موعد پرداخت داشتم..."
    ],
    cooperative: [
      "فقط خواستم بگم که منتظر خبر خوب واریز هستم..."
    ],
    hesitant: [
      "می‌خواستم ببینم وضعیت پرداخت چطوره؟ مشکلی پیش اومده؟"
    ]
  },
  closing: {
    neutral: [
      "خیلی ممنون از وقتی که گذاشتید. منتظر پرداخت‌تون می‌مونم...",
      "مرسی، یادتون نره مبلغ رو واریز کنید. خداحافظ..."
    ],
    cooperative: [
      "عالی بود! خوشحال شدم که برای پرداخت توافق کردیم. موفق باشید...",
      "ممنون از همکاری‌تون. منتظر خبر واریز هستم..."
    ],
    angry: [
      "می‌فهمم. امیدوارم بتونیم راه‌حل خوبی برای پرداخت پیدا کنیم...",
      "متوجهم که الان راحت نیستید. بعداً صحبت می‌کنیم درباره وضعیت حساب..."
    ]
  }
};

// Greeting patterns for internal filtering - سلام فقط در اولین پیام
// Comprehensive patterns to catch all greeting variations
const INTERNAL_GREETING_PATTERNS = [
  /^سلام[،,.\s]*من\s+\S+\s+هستم\s+از\s+بانک[،,.\s]*/,
  /^سلام[،,.\s]*من\s+\S+\s+هستم[،,.\s]*/,
  /^سلام[،,.\s]*و?\s*وقت\s*بخیر[،,.\s]*/,
  /^سلام[،,.\s]*و?\s*روز\s*بخیر[،,.\s]*/,
  /^سلام[،,.\s]*و?\s*صبح\s*بخیر[،,.\s]*/,
  /^سلام[،,.\s]*و?\s*عصر\s*بخیر[،,.\s]*/,
  /^سلام\s+عرض\s+می[‌\-]?کنم[،,.\s]*/,
  /^سلام[،,!\s]*/,  // Include exclamation mark too
  /^وقت\s*بخیر[،,.\s]*/,
  /^با\s+سلام[،,.\s]*/,
  /^روز\s*بخیر[،,.\s]*/,
  /^صبح\s*بخیر[،,.\s]*/,
  /^عصر\s*بخیر[،,.\s]*/,
];

function stripGreetingInternal(text: string): string {
  let result = text.trim();
  let previousLength = result.length + 1;
  
  // Loop until no more greetings are removed
  while (result.length < previousLength && result.length > 0) {
    previousLength = result.length;
    for (const pattern of INTERNAL_GREETING_PATTERNS) {
      result = result.replace(pattern, '').trim();
    }
  }
  
  return result.trim() || text;
}

export function generateDebtFocusedResponse(
  emotion: string,
  context: DebtResponseContext,
  isFirstMessage: boolean = true,  // Default to true for backward compatibility
  sessionId?: string  // Add session tracking
): { response: string; followUp: string } {
  const emotionTemplates = DEBT_RESPONSE_TEMPLATES[context];
  
  const templates = emotionTemplates[emotion] || 
                    emotionTemplates["neutral"] || 
                    ["بله، درباره حساب‌تون صحبت کنیم..."];
  
  // Use session-tracked template selection to prevent repetition
  let response = getUnusedDebtTemplate(templates, sessionId);
  console.log(`[DEBT TEMPLATE] Selected template for session ${sessionId}: "${response.substring(0, 40)}..."`);
  
  // Strip greeting if not first message - critical for preventing repetition
  if (!isFirstMessage) {
    response = stripGreetingInternal(response);
  }
  
  const styledResult = styleTone(response, emotion, 
    context === 'commitment_request' ? 'commitment' : 
    context === 'closing' ? 'closing' : 
    context === 'greeting' ? 'opening' : 'negotiation'
  );
  
  // Follow-up questions are now EMPTY - AI should provide complete responses
  // The main response templates already include complete sentences
  // Repetitive follow-ups like "وقت دارید صحبت کنیم؟" are removed
  const followUp = "";
  
  return {
    response: styledResult.response,
    followUp
  };
}
