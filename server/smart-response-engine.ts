/**
 * Smart Response Engine - موتور پاسخ‌دهی هوشمند
 * 
 * هدف: جلوگیری از تکرار، مدیریت بی‌ادبی، کنترل مذاکره
 * 
 * ویژگی‌ها:
 * 1. ردیابی پاسخ‌های قبلی برای جلوگیری از تکرار
 * 2. تشخیص و پاسخ مناسب به بی‌ادبی و سرکارگذاشتن
 * 3. حفظ ابتکار عمل در مذاکره
 * 4. پاسخ‌های هوشمندانه و متنوع
 */

// ==================== FIRST MESSAGE GENERATOR (NEW SYSTEM) ====================
// سیستم ساده برای تولید پیام اول با ساختار صحیح

export interface FirstMessageConfig {
  customerName: string;
  debtAmount: string;
  overdueInstallments?: number;
  agentName?: string;
  bankName?: string;
  customerGender?: string;
}

export function formatDebtAmountPersian(amount: string): string {
  const num = parseInt(amount.replace(/[^0-9]/g, ''), 10);
  if (isNaN(num) || num === 0) return amount;

  const persianDigits: Record<number, string> = {
    1: 'یک', 2: 'دو', 3: 'سه', 4: 'چهار', 5: 'پنج',
    6: 'شش', 7: 'هفت', 8: 'هشت', 9: 'نه', 10: 'ده',
    11: 'یازده', 12: 'دوازده', 13: 'سیزده', 14: 'چهارده', 15: 'پونزده',
    16: 'شونزده', 17: 'هفده', 18: 'هجده', 19: 'نوزده',
    20: 'بیست', 30: 'سی', 40: 'چهل', 50: 'پنجاه',
    60: 'شصت', 70: 'هفتاد', 80: 'هشتاد', 90: 'نود',
    100: 'صد', 200: 'دویست', 300: 'سیصد', 400: 'چهارصد', 500: 'پونصد',
    600: 'ششصد', 700: 'هفتصد', 800: 'هشتصد', 900: 'نهصد'
  };

  function smallNumberToWords(n: number): string {
    if (n === 0) return '';
    if (n <= 20) return persianDigits[n] || '';
    if (n < 100) {
      const tens = Math.floor(n / 10) * 10;
      const ones = n % 10;
      return ones > 0 ? `${persianDigits[tens]} و ${persianDigits[ones]}` : persianDigits[tens];
    }
    if (n < 1000) {
      const hundreds = Math.floor(n / 100) * 100;
      const rest = n % 100;
      return rest > 0 ? `${persianDigits[hundreds]} و ${smallNumberToWords(rest)}` : persianDigits[hundreds];
    }
    return '';
  }

  const parts: string[] = [];
  let remaining = num;

  if (remaining >= 1_000_000_000) {
    const billions = Math.floor(remaining / 1_000_000_000);
    parts.push(`${smallNumberToWords(billions)} میلیارد`);
    remaining = remaining % 1_000_000_000;
  }
  if (remaining >= 1_000_000) {
    const millions = Math.floor(remaining / 1_000_000);
    parts.push(`${smallNumberToWords(millions)} میلیون`);
    remaining = remaining % 1_000_000;
  }
  if (remaining >= 1_000) {
    const thousands = Math.floor(remaining / 1_000);
    parts.push(`${smallNumberToWords(thousands)} هزار`);
    remaining = remaining % 1_000;
  }
  if (remaining > 0) {
    parts.push(smallNumberToWords(remaining));
  }

  if (parts.length === 0) return amount;
  return parts.join(' و ') + ' تومان';
}

const FIRST_MESSAGE_TEMPLATES = [
  "سلام {customerTitle} {customerLastName}، وقتتون بخیر. بنده {agentName} هستم از {bankName} تماس می‌گیرم. در مورد موضوع بدهی و اقساط عقب‌افتاده‌تون می‌خواستم چند دقیقه وقتتون رو بگیرم. طبق سیستم بانک {overdueInfo} دارید به مبلغ {debtAmount}.",
  "سلام {customerTitle} {customerLastName}، وقتتون بخیر. بنده {agentName} هستم از {bankName}. در مورد اقساط عقب‌افتاده‌تون تماس گرفتم. ببینید، {overdueInfo} به مبلغ {debtAmount} دارید. می‌خوام ببینیم چطور می‌تونیم حلش کنیم.",
  "سلام {customerTitle} {customerLastName}، وقتتون بخیر. {agentName} هستم از {bankName}. بابت بدهی و اقساط عقب‌افتاده‌تون تماس می‌گیرم. {overdueInfo} دارید، جمعاً {debtAmount}. می‌خواستم چند دقیقه وقتتون رو بگیرم."
];

const IDENTITY_RESPONSE_TEMPLATES = [
  "بنده {agentName} هستم، از واحد پیگیری {bankName}. بابت اقساط عقب‌افتاده‌تون تماس گرفتم که {debtAmount} معوقه دارید.",
  "{agentName} هستم از {bankName}. در مورد بدهی و اقساط عقب‌افتاده‌تون تماس گرفتم - {debtAmount} معوقه دارید.",
  "بنده {agentName} هستم، کارشناس پیگیری حساب‌ها از {bankName}. بابت بدهی {debtAmount} تماس گرفتم."
];

/**
 * تولید پیام اول - ساختار بانک شهر
 * مراحل ۱ تا ۳: سلام + معرفی + اطلاعات بدهی
 */
export function generateFirstMessage(config: FirstMessageConfig): string {
  const template = FIRST_MESSAGE_TEMPLATES[Math.floor(Math.random() * FIRST_MESSAGE_TEMPLATES.length)];
  
  const nameParts = config.customerName.trim().split(/\s+/);
  const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : nameParts[0];
  const title = config.customerGender === 'female' ? 'خانم' : 'آقای';
  
  const overdueInfo = config.overdueInstallments 
    ? `${config.overdueInstallments} قسط عقب‌افتاده`
    : 'اقساط عقب‌افتاده';
  
  const formattedDebt = formatDebtAmountPersian(config.debtAmount);
  
  return template
    .replace('{customerTitle}', title)
    .replace('{customerLastName}', lastName)
    .replace('{agentName}', config.agentName || 'دنو')
    .replace('{bankName}', config.bankName || 'بانک شهر')
    .replace('{debtAmount}', formattedDebt)
    .replace('{overdueInfo}', overdueInfo);
}

/**
 * تولید پاسخ به سوال "کی هستی"
 */
export function generateIdentityResponse(config: FirstMessageConfig): string {
  const template = IDENTITY_RESPONSE_TEMPLATES[Math.floor(Math.random() * IDENTITY_RESPONSE_TEMPLATES.length)];
  const formattedDebt = formatDebtAmountPersian(config.debtAmount);
  
  return template
    .replace('{agentName}', config.agentName || 'دنو')
    .replace('{bankName}', config.bankName || 'بانک شهر')
    .replace('{debtAmount}', formattedDebt);
}

/**
 * بررسی اینکه پاسخ شامل معرفی صحیح هست یا نه
 */
export function validateFirstMessage(response: string): boolean {
  const hasGreeting = /سلام/.test(response);
  const hasName = /دنو|هستم/.test(response);
  const hasBank = /بانک/.test(response);
  const hasDebt = /معوقه|بدهی|اقساط|عقب/.test(response);
  
  return hasGreeting && hasName && hasBank && hasDebt;
}

/**
 * تشخیص سوال هویت (کی هستی؟)
 */
export function detectIdentityQuestion(message: string): boolean {
  const identityPatterns = [
    /شما[\s\u200c]*کی[\s\u200c]*(هستین|هستید|هستی)[\s\u200c]*[؟?]?[\s]*$/i,
    /کی[\s\u200c]*(هستین|هستید|هستی)[\s\u200c]*شما[\s\u200c]*[؟?]?[\s]*$/i,
    /^[\s]*کی[\s\u200c]*(هستی|هستین|هستید)[\s\u200c]*[؟?]?[\s]*$/i,
    /از[\s\u200c]*کجا[\s\u200c]*(هستین|هستید|زنگ)/i,
    /معرفی[\s\u200c]*(کن|کنید)/i,
    /اسمت[\s\u200c]*چی/i,
    /اسم[\s\u200c]*شما/i
  ];
  
  return identityPatterns.some(pattern => pattern.test(message));
}

// ==================== RUDENESS & TROLLING DETECTION ====================

export interface RudenessAnalysis {
  isRude: boolean;
  isTrolling: boolean;
  isDisrespectful: boolean;
  isEvading: boolean;
  isChangingSubject: boolean;
  severity: "none" | "mild" | "moderate" | "severe";
  category: string;
  suggestedResponse: string;
  shouldWarn: boolean;
  shouldEscalate: boolean;
}

const RUDE_PATTERNS = {
  insults: [
    "احمق", "خر", "گاو", "بی‌شعور", "بیشعور", "عوضی", "کثافت", "آشغال",
    "بی‌خاصیت", "بیخود", "مزخرف", "چرت", "پرت", "بی‌سواد", "بی‌فرهنگ",
    "دهنتو", "خفه", "گمشو", "برو بمیر", "ول کن", "بس کن", "دست از سرم بردار",
    "کیری", "کیر", "کص", "کس", "کون", "کونی", "خایه", "خایمال",
    "جنده", "حرومزاده", "حروم‌زاده", "لاشی", "بی‌ناموس", "بیناموس",
    "ننت", "ننه", "مادرت", "پدرسگ", "پدر سگ", "سگ", "خاک بر سرت",
    "لجن", "آت‌آشغال", "بی‌پدر", "حیوون", "حیوان", "الاغ", "الاق",
    "بی‌غیرت", "بیغیرت", "بی‌عرضه", "بیعرضه", "اسکل", "اسگل",
    "گوه", "گه", "زر نزن", "چاخان", "فحش", "لعنتی", "لعنت",
    "نکبت", "ذلیل", "بدبخت", "بیچاره", "فلان فلان شده",
    "دیوث", "دیوس", "زنا", "بی‌همه‌چیز", "بی همه چیز",
    "خاک تو سرت", "مرض داری", "روانی", "دیوونه", "دیوانه",
    "زهرمار", "بی‌شرف", "بیشرف", "بی‌آبرو", "آبروت", "ننه‌بابات"
  ],
  dismissive: [
    "به تو ربطی نداره", "به تو چه", "اصلا گوش نمی‌دم", "حوصلتو ندارم",
    "نمی‌خوام حرف بزنم", "تماس نگیر", "دیگه زنگ نزن", "مزاحم نشو",
    "برو پی کارت", "ولم کن", "اه اه", "اوف",
    "حوصله ندارم", "سرم درد میکنه", "اصلا نمیخوام", "حوصله‌ام سر رفت"
  ],
  trolling: [
    "هاها", "خخخ", "ههه", "شوخی می‌کنی", "جدی نمی‌گیرم", "مسخره‌ست",
    "باورم نمی‌شه", "دروغ می‌گی", "چرند می‌گی", "بلوف می‌زنی",
    "شما که کاری نمی‌تونید بکنید", "هیچ غلطی نمی‌تونید", "برو شکایت کن"
  ],
  evasion: [
    "بعدا", "فردا", "هفته دیگه", "ماه دیگه", "یه وقت دیگه", "الان نمی‌تونم",
    "نمی‌دونم", "یادم نیست", "باید فکر کنم", "باید مشورت کنم",
    "نمی‌شناسمت", "کی هستی", "از کجا زنگ می‌زنی"
  ],
  subjectChange: [
    "ولی", "راستی", "یه سوال دیگه", "موضوع دیگه", "بذار بگم",
    "می‌خوام شکایت کنم", "می‌خوام با مدیر حرف بزنم", "این بحث رو ول کن"
  ],
  profanity: [
    "کیری", "کیر", "کص", "کس", "کون", "کونی", "خایه", "خایه‌مال",
    "جنده", "حرومزاده", "حروم‌زاده", "لاشی", "بی‌ناموس", "بیناموس",
    "ننت", "ننه", "پدرسگ", "پدر سگ", "مادرجنده", "مادر جنده",
    "گوه", "گه", "گوه بخور", "گه بخور", "دیوث", "دیوس",
    "بی‌شرف", "بیشرف", "عوضی", "آشغال", "زنیکه", "مرتیکه",
    "خفه شو", "خفه", "گمشو", "گم شو", "برو گمشو",
    "احمق", "خنگ", "خر", "الاغ", "حیوون", "حیوان",
    "بی‌پدر", "بیپدر", "بی‌مادر", "حرومی", "حروم‌لقمه",
    "زر نزن", "زر", "چرت", "مزخرف", "اسکل", "اسگل",
    "ولم کن", "دهنتو ببند", "دهنت", "خاک تو سرت",
    "بی‌غیرت", "بیغیرت", "بی‌عرضه", "نکبت", "اوبی"
  ]
};

const SMART_RESPONSES = {
  toInsults: {
    mild: [
      "متوجهم که ناراحتین، ولی بیاین با احترام صحبت کنیم تا بتونیم یه راهی پیدا کنیم.",
      "می‌فهمم شرایط سختیه، ولی من اینجام که راه‌حل پیدا کنیم نه دعوا.",
      "ترجیح می‌دم روی حل مشکل تمرکز کنیم. بیاین یه راهی پیدا کنیم."
    ],
    moderate: [
      "متاسفانه با این لحن نمی‌تونم ادامه بدم. آماده‌ام وقتی آرومتر شدین صحبت کنیم.",
      "من می‌خوام یه راه‌حل پیدا کنیم، ولی احترام متقابل لازمه. بیاین دوباره شروع کنیم.",
      "درک می‌کنم عصبانی هستین، ولی بی‌احترامی مشکل رو حل نمی‌کنه."
    ],
    severe: [
      "متاسفانه این نوع صحبت قابل قبول نیست. پرونده شما ثبت شد و همکاران ارشد پیگیری می‌کنن.",
      "ادامه این نوع رفتار باعث می‌شه پرونده به واحد حقوقی ارجاع بشه.",
      "این مکالمه ضبط شده. لطفا با احترام صحبت کنین یا تماس رو قطع می‌کنم."
    ]
  },
  toTrolling: [
    "می‌فهمم که شاید جدی نگیرین، ولی این بدهی واقعیه و عواقب واقعی داره.",
    "شوخی کردن مشکل رو حل نمی‌کنه. بیاین جدی صحبت کنیم.",
    "وقتی پرونده به مرحله بعد بره، دیگه شوخی نیست. الان بهترین فرصته.",
    "من وقتم محدوده. اگه جدی نیستین، پرونده رو به مرحله بعد می‌برم."
  ],
  toEvasion: [
    "می‌فهمم که الان شرایط خاصی دارین، ولی باید یه تاریخ مشخص داشته باشیم.",
    "\"بعدا\" به ضرر شماست چون جریمه تعلق می‌گیره. بیاین همین الان برنامه‌ریزی کنیم.",
    "هر روز تاخیر، هزینه بیشتری داره. حتی یه مبلغ کوچیک الان بهتر از تاخیره.",
    "من می‌خوام یه راه‌حل پیدا کنیم ولی نیاز به تعهد مشخص دارم. چه مبلغی و چه تاریخی؟"
  ],
  toSubjectChange: [
    "متوجه سوالتون شدم، ولی اول بیاین موضوع اصلی رو تموم کنیم.",
    "این موضوع مهمه، ولی الان باید روی پرداخت تمرکز کنیم.",
    "با کمال میل بعد از حل موضوع بدهی به سوالاتتون جواب می‌دم.",
    "اگه می‌خواین با مدیر صحبت کنین، باید اول وضعیت فعلی رو مشخص کنیم."
  ],
  toDismissive: [
    "می‌فهمم که نمی‌خواین صحبت کنین، ولی این مشکل خودش حل نمی‌شه.",
    "قطع تماس مشکل رو حل نمی‌کنه، فقط بدترش می‌کنه.",
    "من فقط می‌خوام یه راهی پیدا کنیم قبل از اینکه کار به جاهای سخت‌تر بکشه.",
    "اگه الان حرف نزنیم، مرحله بعد تماس از واحد حقوقیه."
  ],
  toProfanity: [
    "لطفاً ادب رو رعایت کنید. من اینجام که کمکتون کنم، ولی با این لحن امکانش نیست.",
    "این نوع صحبت کردن قابل قبول نیست. لطفاً با احترام صحبت کنید تا بتونیم مشکلتون رو حل کنیم.",
    "متأسفم ولی این کلمات مناسب مکالمه نیست. اگه ادامه بدین مجبورم تماس رو قطع کنم.",
    "لطفاً رعایت ادب رو بکنید. این مکالمه ضبط میشه و من فقط می‌خوام کمکتون کنم.",
    "من درک می‌کنم که ناراحت هستین، ولی توهین کردن مشکل رو حل نمی‌کنه. بیاین با آرامش صحبت کنیم.",
    "با احترام عرض می‌کنم که این لحن مناسب نیست. بیاین حرفه‌ای صحبت کنیم تا بتونم کمکتون کنم."
  ]
};

export function analyzeRudeness(message: string): RudenessAnalysis {
  const lowerMessage = message.toLowerCase().replace(/\u200c/g, '');
  
  let isRude = false;
  let isTrolling = false;
  let isEvading = false;
  let isChangingSubject = false;
  let isDisrespectful = false;
  let severity: "none" | "mild" | "moderate" | "severe" = "none";
  let category = "";
  let suggestedResponse = "";
  let shouldWarn = false;
  let shouldEscalate = false;
  
  let matchCount = 0;
  let hasProfanity = false;
  
  for (const profanity of RUDE_PATTERNS.profanity) {
    const normalizedProfanity = profanity.replace(/\u200c/g, '');
    if (lowerMessage.includes(normalizedProfanity)) {
      hasProfanity = true;
      isRude = true;
      isDisrespectful = true;
      matchCount += 2;
      category = "profanity";
    }
  }
  
  for (const insult of RUDE_PATTERNS.insults) {
    const normalizedInsult = insult.replace(/\u200c/g, '');
    if (lowerMessage.includes(normalizedInsult)) {
      isRude = true;
      isDisrespectful = true;
      matchCount++;
      category = category || "insult";
    }
  }
  
  for (const dismiss of RUDE_PATTERNS.dismissive) {
    const normalizedDismiss = dismiss.replace(/\u200c/g, '');
    if (lowerMessage.includes(normalizedDismiss)) {
      isRude = true;
      isDisrespectful = true;
      category = category || "dismissive";
    }
  }
  
  for (const troll of RUDE_PATTERNS.trolling) {
    const normalizedTroll = troll.replace(/\u200c/g, '');
    if (lowerMessage.includes(normalizedTroll)) {
      isTrolling = true;
      category = category || "trolling";
    }
  }
  
  for (const evade of RUDE_PATTERNS.evasion) {
    const normalizedEvade = evade.replace(/\u200c/g, '');
    if (lowerMessage.includes(normalizedEvade)) {
      isEvading = true;
      category = category || "evasion";
    }
  }
  
  for (const change of RUDE_PATTERNS.subjectChange) {
    const normalizedChange = change.replace(/\u200c/g, '');
    if (lowerMessage.includes(normalizedChange)) {
      isChangingSubject = true;
      category = category || "subject_change";
    }
  }
  
  if (hasProfanity || matchCount >= 3 || lowerMessage.includes("برو بمیر")) {
    severity = "severe";
    shouldEscalate = true;
    suggestedResponse = hasProfanity 
      ? getRandomItem(SMART_RESPONSES.toProfanity)
      : getRandomItem(SMART_RESPONSES.toInsults.severe);
  } else if (matchCount >= 2 || isRude) {
    severity = isDisrespectful ? "moderate" : "mild";
    shouldWarn = true;
    suggestedResponse = isDisrespectful 
      ? getRandomItem(SMART_RESPONSES.toInsults.moderate)
      : getRandomItem(SMART_RESPONSES.toInsults.mild);
  } else if (isTrolling) {
    severity = "mild";
    suggestedResponse = getRandomItem(SMART_RESPONSES.toTrolling);
  } else if (isEvading) {
    severity = "mild";
    suggestedResponse = getRandomItem(SMART_RESPONSES.toEvasion);
  } else if (isChangingSubject) {
    severity = "mild";
    suggestedResponse = getRandomItem(SMART_RESPONSES.toSubjectChange);
  }
  
  console.log(`[RUDENESS] category=${category}, severity=${severity}, profanity=${hasProfanity}, matchCount=${matchCount}`);
  
  return {
    isRude,
    isTrolling,
    isDisrespectful,
    isEvading,
    isChangingSubject,
    severity,
    category,
    suggestedResponse,
    shouldWarn,
    shouldEscalate
  };
}

// ==================== RESPONSE VARIETY SYSTEM ====================

interface ResponseHistory {
  themes: Set<string>;
  phrases: Set<string>;
  strategies: string[];
  questionTypes: Set<string>;
}

export interface VarietyCheck {
  isRepetitive: boolean;
  repetitiveElements: string[];
  suggestedAlternatives: string[];
}

const RESPONSE_THEMES = {
  empathy: ["می‌فهمم", "درک می‌کنم", "متوجهم", "حق دارین", "شرایطتون"],
  urgency: ["فوری", "مهم", "ضروری", "عواقب", "جریمه"],
  solution: ["راه‌حل", "پیشنهاد", "برنامه", "تقسیط", "تخفیف"],
  legal: ["حقوقی", "قانونی", "پرونده", "واحد", "مرحله"],
  commitment: ["تعهد", "قول", "تاریخ", "مبلغ", "پرداخت"]
};

const ALTERNATIVE_PHRASES: Record<string, string[]> = {
  "می‌فهمم": ["متوجهم", "درک می‌کنم", "می‌دونم که", "حس می‌کنم"],
  "کمکتون کنم": ["راهنماییتون کنم", "همراهتون باشم", "مشکلتون رو حل کنیم", "یه راهی پیدا کنیم"],
  "راه‌حل": ["گزینه", "پیشنهاد", "امکان", "راه", "روش"],
  "پرداخت": ["واریز", "تسویه", "پرداختی", "مبلغ"],
  "مشکل": ["موضوع", "قضیه", "شرایط", "وضعیت"],
  "بدهی": ["مانده", "معوقه", "مبلغ باقیمانده", "تسهیلات"],
  "می‌خوام": ["قصد دارم", "تمایل دارم", "می‌تونم"],
  "باید": ["لازمه", "نیاز هست", "ضروریه که"],
  "همین الان": ["در اولین فرصت", "هرچه زودتر", "تا امروز", "فورا"],
  // عبارات تکراری خاص که باید جایگزین بشن
  "بابت وضعیت پرونده": ["درباره حسابتون", "در مورد بدهیتون", "راجع به مانده‌تون", "بابت معوقه‌تون"],
  "زنگ زدم": ["تماس گرفتم", "در خدمتم", "صحبت کنیم", "خواستم بگم"],
  "پرونده بدهی": ["حساب شما", "مانده بدهی", "وضعیت تسهیلات", "معوقه شما"],
  "تماس گرفتم بابت": ["زنگ می‌زنم درباره", "می‌خوام صحبت کنیم در مورد", "خواستم بگم راجع به"],
  "وضعیت پرونده": ["شرایط حساب", "وضعیت بدهی", "حساب شما", "تسهیلاتتون"]
};

export function checkResponseVariety(
  newResponse: string, 
  history: { role: string; content: string }[]
): VarietyCheck {
  const agentResponses = history
    .filter(m => m.role === "assistant")
    .slice(-5)
    .map(m => m.content);
  
  const repetitiveElements: string[] = [];
  const suggestedAlternatives: string[] = [];
  
  for (const [phrase, alternatives] of Object.entries(ALTERNATIVE_PHRASES)) {
    if (newResponse.includes(phrase)) {
      const usedBefore = agentResponses.some(r => r.includes(phrase));
      if (usedBefore) {
        repetitiveElements.push(phrase);
        const unusedAlts = alternatives.filter(
          alt => !agentResponses.some(r => r.includes(alt)) && !newResponse.includes(alt)
        );
        if (unusedAlts.length > 0) {
          suggestedAlternatives.push(`"${phrase}" -> "${unusedAlts[0]}"`);
        }
      }
    }
  }
  
  const themeCount: Record<string, number> = {};
  for (const [theme, keywords] of Object.entries(RESPONSE_THEMES)) {
    const count = agentResponses.filter(r => 
      keywords.some(kw => r.includes(kw))
    ).length;
    if (count >= 3 && keywords.some(kw => newResponse.includes(kw))) {
      themeCount[theme] = count;
      repetitiveElements.push(`تم "${theme}" زیاد استفاده شده`);
    }
  }
  
  return {
    isRepetitive: repetitiveElements.length > 2,
    repetitiveElements,
    suggestedAlternatives
  };
}

// Fallback responses when duplicate detected - soft, varied alternatives
// Expanded to 12 options for more variety
const FALLBACK_DIVERSE_RESPONSES = [
  "خب، بذارید یه جور دیگه بگم... می‌خوایم این قضیه رو با هم حل کنیم.",
  "ببینید، من می‌فهمم شرایطتون رو. بیاید با هم یه راهی پیدا کنیم.",
  "راستش می‌خوام مطمئن بشم که بهترین گزینه رو براتون پیدا کنیم.",
  "نگران نباشید، همین که داریم صحبت می‌کنیم یعنی می‌شه یه راه‌حل پیدا کرد.",
  "خب، یه نفس بکشیم و ببینیم چه امکاناتی داریم برای تسویه.",
  "می‌دونم که این موضوع استرس‌زاست، ولی قدم به قدم حلش می‌کنیم.",
  "اجازه بدین از یه زاویه دیگه نگاه کنیم به این موضوع.",
  "خوبه که داریم حرف می‌زنیم. حتما یه راهی هست.",
  "بیاین ببینیم چه گزینه‌هایی داریم که برای شما مناسب باشه.",
  "درکتون می‌کنم. بذارید با هم یه برنامه بچینیم.",
  "صبر کنید، می‌خوام مطمئن بشم که حرفاتون رو کامل فهمیدم.",
  "بگید چه مقداری براتون امکان‌پذیره؟ بیاین راه‌حل پیدا کنیم.",
  "بذارید واضح‌تر بگم - هدف ما اینه که این موضوع رو حل کنیم.",
  "خب، چه پیشنهادی دارید برای پرداخت؟",
  "می‌تونیم یه راه‌حل مرحله‌ای پیدا کنیم. چطوره؟",
  "ببینید، چه تاریخی براتون مناسب‌تره برای پرداخت؟",
  "اگه الان سخته، می‌تونیم تقسیم‌بندی کنیم. نظرتون چیه؟",
  "می‌فهمم که شرایط سخته. ولی باید یه راه‌حل پیدا کنیم.",
  "حالا که داریم صحبت می‌کنیم، بذارید ببینیم چه می‌شه کرد.",
  "خب، یه پیشنهاد دارم. بیاین درباره‌ش صحبت کنیم.",
];

// Randomized response starters for maximum diversity
const RESPONSE_STARTERS = [
  "خب، ", "ببینید، ", "راستش، ", "می‌دونید، ", "اینطوری بگم، ",
  "بذارید اینجوری بگم، ", "صبر کنید، ", "یه لحظه، ", "خوب، ",
  "الان که فکر می‌کنم، ", "واقعیتش اینه که، ", "حالا، "
];

// Session-based tracking to prevent fallback reuse within same conversation
const usedFallbacksPerSession = new Map<string, Set<number>>();

function getUnusedFallbackIndex(sessionId: string, history: { role: string; content: string }[]): number {
  // Get or create used fallbacks set for this session
  if (!usedFallbacksPerSession.has(sessionId)) {
    usedFallbacksPerSession.set(sessionId, new Set());
  }
  const usedIndices = usedFallbacksPerSession.get(sessionId)!;
  
  // Find unused indices
  const unusedIndices = FALLBACK_DIVERSE_RESPONSES
    .map((_, i) => i)
    .filter(i => !usedIndices.has(i));
  
  // If all used, reset and start fresh
  if (unusedIndices.length === 0) {
    usedIndices.clear();
    return Math.floor(Math.random() * FALLBACK_DIVERSE_RESPONSES.length);
  }
  
  // Pick random from unused
  const chosenIndex = unusedIndices[Math.floor(Math.random() * unusedIndices.length)];
  usedIndices.add(chosenIndex);
  return chosenIndex;
}

// Clean up old sessions (call periodically)
export function cleanupFallbackTracking(): void {
  // Keep only last 100 sessions
  if (usedFallbacksPerSession.size > 100) {
    const keys = Array.from(usedFallbacksPerSession.keys());
    for (let i = 0; i < keys.length - 100; i++) {
      usedFallbacksPerSession.delete(keys[i]);
    }
  }
}

// Persian stop words to remove for better similarity detection
const PERSIAN_STOP_WORDS = new Set([
  "و", "که", "با", "از", "به", "در", "رو", "را", "این", "هم", "یه", "یک",
  "می", "نمی", "هست", "نیست", "بود", "شد", "کرد", "داره", "داری", "دارم",
  "می‌شه", "نمی‌شه", "کنم", "کنی", "کنه", "بشه", "برای", "تا", "اگه", "اگر",
  "ولی", "اما", "چون", "خب", "خوب", "آره", "نه", "بله", "هر", "همه", "چی",
  "شما", "ما", "من", "شما", "اون", "ایشون", "خودم", "خودت", "چطور", "کجا"
]);

// Normalize Persian text for comparison
function normalizePersianForComparison(text: string): string[] {
  return text
    .replace(/[\u200c\u200b\u200d\u00a0]/g, ' ') // Remove zero-width chars
    .replace(/[،.؟!؛:«»\-–—]/g, ' ') // Remove punctuation
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک') // Normalize Arabic chars
    .split(/\s+/)
    .map(w => w.trim())
    .filter(w => w.length > 1 && !PERSIAN_STOP_WORDS.has(w));
}

// Check if two responses are similar (>50% overlap after stop-word removal)
function areResponsesSimilar(r1: string, r2: string): boolean {
  if (!r1 || !r2) return false;
  
  const words1 = normalizePersianForComparison(r1);
  const words2Set = new Set(normalizePersianForComparison(r2));
  
  if (words1.length === 0 || words2Set.size === 0) return false;
  
  let overlap = 0;
  for (const word of words1) {
    if (words2Set.has(word)) overlap++;
  }
  
  const similarity = overlap / Math.min(words1.length, words2Set.size);
  console.log(`[SIMILARITY] "${r1.substring(0, 30)}..." vs prev: ${(similarity * 100).toFixed(0)}%`);
  return similarity > 0.5; // Lowered threshold from 0.7 to 0.5
}

export function diversifyResponse(
  response: string, 
  history: { role: string; content: string }[],
  sessionId?: string
): string {
  let diversified = response;
  // Accept both "assistant" and "agent" role names (frontend may use either)
  const agentResponses = history
    .filter(m => m.role === "assistant" || m.role === "agent" || m.role === "system")
    .slice(-5)
    .map(m => m.content);
  
  console.log(`[DIVERSIFY] Found ${agentResponses.length} previous agent responses to compare`);
  
  // Check for exact or near-exact duplicates first
  const isDuplicate = agentResponses.some(prev => areResponsesSimilar(response, prev));
  
  if (isDuplicate) {
    console.log("[DIVERSIFY] Duplicate detected! Looking for fallback...");
    
    // Use session-based tracking if sessionId provided
    if (sessionId) {
      const fallbackIndex = getUnusedFallbackIndex(sessionId, history);
      const fallback = FALLBACK_DIVERSE_RESPONSES[fallbackIndex];
      console.log(`[DIVERSIFY] Using session-tracked fallback #${fallbackIndex}`);
      return fallback;
    }
    
    // Fallback: find an unused response from history
    const unusedFallbacks = FALLBACK_DIVERSE_RESPONSES.filter(
      fb => !agentResponses.some(prev => areResponsesSimilar(fb, prev))
    );
    
    if (unusedFallbacks.length > 0) {
      const chosen = unusedFallbacks[Math.floor(Math.random() * unusedFallbacks.length)];
      console.log(`[DIVERSIFY] Using random fallback: "${chosen.substring(0, 30)}..."`);
      return chosen;
    }
    
    // Last resort: modify the response with random starter
    console.log("[DIVERSIFY] All fallbacks used, adding random variation");
    const randomStarter = RESPONSE_STARTERS[Math.floor(Math.random() * RESPONSE_STARTERS.length)];
    // Remove common starters and add random one
    diversified = randomStarter + response
      .replace(/^(خب،?\s*|ببینید،?\s*|راستش،?\s*|می‌دونید،?\s*|خوب،?\s*)?/i, '')
      .trim();
  }
  
  // Even for non-duplicates, vary the starter occasionally (30% chance)
  if (!isDuplicate && Math.random() < 0.3) {
    const randomStarter = RESPONSE_STARTERS[Math.floor(Math.random() * RESPONSE_STARTERS.length)];
    const currentText = diversified
      .replace(/^(خب،?\s*|ببینید،?\s*|راستش،?\s*|می‌دونید،?\s*|خوب،?\s*)?/i, '')
      .trim();
    if (currentText.length > 10) {
      diversified = randomStarter + currentText;
    }
  }
  
  // Also replace repetitive phrases
  for (const [phrase, alternatives] of Object.entries(ALTERNATIVE_PHRASES)) {
    if (diversified.includes(phrase)) {
      const usedBefore = agentResponses.some(r => r.includes(phrase));
      if (usedBefore) {
        const unusedAlts = alternatives.filter(
          alt => !agentResponses.some(r => r.includes(alt))
        );
        if (unusedAlts.length > 0) {
          console.log(`[DIVERSIFY] Replacing "${phrase}" with "${unusedAlts[0]}"`);
          diversified = diversified.replace(phrase, unusedAlts[0]);
        }
      }
    }
  }
  
  return diversified;
}

// ==================== EVASION ESCALATION SYSTEM ====================

export interface EvasionEscalation {
  evasionCount: number;
  escalationLevel: "normal" | "warning" | "firm" | "final";
  shouldEscalate: boolean;
  escalationResponse: string;
  toneShift: string;
}

const ESCALATION_RESPONSES = {
  warning: [
    "متوجه شدم، ولی باید یادآوری کنم که هر روز تاخیر، هزینه بیشتری داره. بیاین همین الان تصمیم بگیریم.",
    "می‌فهمم که شرایط خاصی دارین، ولی نمی‌تونم بدون یه برنامه مشخص ادامه بدم. چه تاریخی می‌تونین؟",
    "وقتتون رو نمی‌گیرم، ولی این موضوع باید امروز حل بشه. چه پیشنهادی دارین؟"
  ],
  firm: [
    "باید صادق باشم - اگه امروز به نتیجه نرسیم، پرونده به مرحله بعد می‌ره و شرایط سخت‌تر می‌شه.",
    "من تا الان سعی کردم کمکتون کنم، ولی بدون تعهد مشخص نمی‌تونم کاری کنم. آخرین پیشنهادتون چیه؟",
    "وقت ما محدوده. اگه الان تصمیم نگیریم، فردا دیگه این شرایط نیست. چه مبلغی و چه تاریخی؟"
  ],
  final: [
    "این آخرین تماس قبل از ارجاع به واحد حقوقیه. اگه پیشنهادی ندارین، مجبورم پرونده رو ببندم.",
    "متاسفانه بدون تعهد، پرونده امروز بسته می‌شه و وارد مرحله قانونی می‌شه. آخرین فرصته.",
    "من همه تلاشم رو کردم. اگه پاسخی ندارین، پرونده به اجرای احکام می‌ره. تصمیم با شماست."
  ]
};

export function analyzeEvasionEscalation(
  history: { role: string; content: string }[]
): EvasionEscalation {
  let evasionCount = 0;
  
  const userMessages = history.filter(m => m.role === "user").slice(-8);
  
  for (const msg of userMessages) {
    const content = msg.content.toLowerCase();
    const isEvading = RUDE_PATTERNS.evasion.some(p => content.includes(p)) ||
      RUDE_PATTERNS.subjectChange.some(p => content.includes(p)) ||
      /نمی‌دونم|بعدا|فردا|هفته|ماه|یه وقت|فکر کنم|مشورت/.test(content);
    
    if (isEvading) evasionCount++;
  }
  
  let escalationLevel: "normal" | "warning" | "firm" | "final" = "normal";
  let shouldEscalate = false;
  let escalationResponse = "";
  let toneShift = "";
  
  if (evasionCount >= 5) {
    escalationLevel = "final";
    shouldEscalate = true;
    escalationResponse = getRandomItem(ESCALATION_RESPONSES.final);
    toneShift = "لحن قاطع و نهایی - آخرین فرصت";
  } else if (evasionCount >= 3) {
    escalationLevel = "firm";
    shouldEscalate = true;
    escalationResponse = getRandomItem(ESCALATION_RESPONSES.firm);
    toneShift = "لحن جدی و محکم - تذکر قانونی";
  } else if (evasionCount >= 2) {
    escalationLevel = "warning";
    shouldEscalate = true;
    escalationResponse = getRandomItem(ESCALATION_RESPONSES.warning);
    toneShift = "لحن جدی‌تر - هشدار";
  }
  
  return {
    evasionCount,
    escalationLevel,
    shouldEscalate,
    escalationResponse,
    toneShift
  };
}

// ==================== NEGOTIATION CONTROL ====================

export interface NegotiationControl {
  hasInitiative: boolean;
  customerControl: number;
  agentControl: number;
  controlStrategies: string[];
  pivotPhrases: string[];
  evasionEscalation: EvasionEscalation;
}

const CONTROL_STRATEGIES = {
  takeInitiative: [
    "بذارین من یه پیشنهاد بدم که به نفع هر دو طرف باشه.",
    "قبل از هر چیز، بذارین وضعیت رو براتون توضیح بدم.",
    "من یه راه‌حل عالی دارم که فکر کنم خوشتون بیاد.",
    "اجازه بدین من کمکتون کنم بهترین گزینه رو انتخاب کنین."
  ],
  redirectConversation: [
    "خب، بیاین برگردیم سر موضوع اصلی...",
    "این نکته مهمه، ولی الان مهم‌تر اینه که...",
    "متوجه شدم، حالا بذارین بگم چطور می‌تونیم حلش کنیم.",
    "درسته، ولی الان باید تصمیم بگیریم که..."
  ],
  assertAuthority: [
    "با توجه به سابقه پرونده شما، پیشنهاد من اینه که...",
    "من تجربه زیادی در این موارد دارم و می‌دونم که بهترین راه...",
    "طبق بررسی‌هام، گزینه‌هایی که الان دارین اینان...",
    "به عنوان کسی که با این موارد زیاد کار کرده، توصیه می‌کنم..."
  ],
  createUrgency: [
    "باید بگم که فرصت این پیشنهاد محدوده.",
    "اگه امروز تصمیم نگیریم، فردا شرایط فرق می‌کنه.",
    "تا آخر این هفته می‌تونم این امتیاز رو بدم.",
    "این آخرین باری هست که می‌تونم این پیشنهاد رو بدم."
  ],
  useQuestions: [
    "چه مبلغی الان براتون راحت‌تره؟",
    "ترجیح می‌دین تا چه تاریخی پرداخت کنین؟",
    "کدوم گزینه براتون بهتره: X یا Y؟",
    "اگه بتونم تخفیف بگیرم، می‌تونین پرداخت کنین؟"
  ]
};

export function analyzeNegotiationControl(
  history: { role: string; content: string }[]
): NegotiationControl {
  const lastMessages = history.slice(-6);
  let customerQuestions = 0;
  let agentQuestions = 0;
  let customerDemands = 0;
  let agentDirectives = 0;
  
  for (const msg of lastMessages) {
    const hasQuestion = msg.content.includes("؟");
    const hasDemand = /باید|لازمه|نیاز|می‌خوام|نمی‌خوام/.test(msg.content);
    
    if (msg.role === "user") {
      if (hasQuestion) customerQuestions++;
      if (hasDemand) customerDemands++;
    } else {
      if (hasQuestion) agentQuestions++;
      if (hasDemand) agentDirectives++;
    }
  }
  
  const customerControl = (customerQuestions * 2 + customerDemands * 3);
  const agentControl = (agentQuestions * 2 + agentDirectives * 3);
  const hasInitiative = agentControl >= customerControl;
  
  const controlStrategies: string[] = [];
  const pivotPhrases: string[] = [];
  
  if (!hasInitiative) {
    controlStrategies.push("تغییر موضع از دفاعی به تهاجمی");
    pivotPhrases.push(...CONTROL_STRATEGIES.takeInitiative.slice(0, 2));
  }
  
  if (customerDemands > 2) {
    controlStrategies.push("هدایت مجدد گفتگو");
    pivotPhrases.push(...CONTROL_STRATEGIES.redirectConversation.slice(0, 2));
  }
  
  if (agentQuestions < 2) {
    controlStrategies.push("استفاده از سوالات هدایت‌کننده");
    pivotPhrases.push(...CONTROL_STRATEGIES.useQuestions.slice(0, 2));
  }
  
  const evasionEscalation = analyzeEvasionEscalation(history);
  
  if (evasionEscalation.shouldEscalate) {
    controlStrategies.push(evasionEscalation.toneShift);
    pivotPhrases.unshift(evasionEscalation.escalationResponse);
  }
  
  return {
    hasInitiative,
    customerControl,
    agentControl,
    controlStrategies,
    pivotPhrases,
    evasionEscalation
  };
}

// ==================== SMART RESPONSE GENERATION ====================

export interface SmartResponseContext {
  rudenessAnalysis: RudenessAnalysis;
  varietyCheck: VarietyCheck;
  negotiationControl: NegotiationControl;
  recommendations: string[];
  shouldModifyResponse: boolean;
  modifiedPromptAdditions: string[];
}

export function buildSmartContext(
  message: string,
  history: { role: string; content: string }[],
  proposedResponse?: string
): SmartResponseContext {
  const rudenessAnalysis = analyzeRudeness(message);
  const varietyCheck = proposedResponse 
    ? checkResponseVariety(proposedResponse, history)
    : { isRepetitive: false, repetitiveElements: [], suggestedAlternatives: [] };
  const negotiationControl = analyzeNegotiationControl(history);
  
  const recommendations: string[] = [];
  const modifiedPromptAdditions: string[] = [];
  let shouldModifyResponse = false;
  
  if (rudenessAnalysis.severity !== "none") {
    shouldModifyResponse = true;
    recommendations.push(`مشتری ${rudenessAnalysis.category} - پاسخ مناسب: حفظ آرامش و کنترل`);
    modifiedPromptAdditions.push(
      `مشتری رفتار ${rudenessAnalysis.category} دارد. ` +
      `با آرامش و قاطعیت پاسخ بده. بی‌احترامی را تحمل نکن ولی حرفه‌ای بمان. ` +
      `اگر ادامه داد، به واحد حقوقی اشاره کن.`
    );
  }
  
  if (rudenessAnalysis.isTrolling) {
    modifiedPromptAdditions.push(
      `مشتری دارد سرکار می‌گذارد. جدی باش و نشان بده که این موضوع شوخی‌بردار نیست. ` +
      `از عواقب واقعی صحبت کن.`
    );
  }
  
  if (rudenessAnalysis.isEvading) {
    modifiedPromptAdditions.push(
      `مشتری در حال طفره رفتن است. روی تاریخ و مبلغ مشخص اصرار کن. ` +
      `"بعدا" قبول نکن، تاریخ دقیق بخواه.`
    );
  }
  
  if (varietyCheck.isRepetitive) {
    shouldModifyResponse = true;
    recommendations.push("پاسخ‌ها تکراری شده - از عبارات جدید استفاده کن");
    modifiedPromptAdditions.push(
      `از این عبارات استفاده نکن چون قبلا گفتی: ${varietyCheck.repetitiveElements.join(", ")}. ` +
      `از عبارات جدید و متنوع استفاده کن.`
    );
  }
  
  if (!negotiationControl.hasInitiative) {
    shouldModifyResponse = true;
    recommendations.push("کنترل مذاکره را به دست بگیر");
    modifiedPromptAdditions.push(
      `مشتری کنترل مکالمه را دارد. با یک سوال یا پیشنهاد قاطع، ابتکار عمل را بگیر. ` +
      `مثلا: "${negotiationControl.pivotPhrases[0] || 'بذارین من یه پیشنهاد بدم'}"`
    );
  }
  
  // Evasion escalation - gradually become firmer
  const evasion = negotiationControl.evasionEscalation;
  if (evasion.shouldEscalate) {
    shouldModifyResponse = true;
    recommendations.push(`طفره‌رفتن تکراری (${evasion.evasionCount} بار) - ${evasion.toneShift}`);
    
    if (evasion.escalationLevel === "warning") {
      modifiedPromptAdditions.push(
        `مشتری ${evasion.evasionCount} بار طفره رفته. لحن را جدی‌تر کن و تذکر بده. ` +
        `از عبارتی مثل این استفاده کن: "${evasion.escalationResponse}"`
      );
    } else if (evasion.escalationLevel === "firm") {
      modifiedPromptAdditions.push(
        `مشتری چندین بار طفره رفته. لحن قاطع و محکم استفاده کن. ` +
        `به عواقب قانونی اشاره کن. نمونه: "${evasion.escalationResponse}"`
      );
    } else if (evasion.escalationLevel === "final") {
      modifiedPromptAdditions.push(
        `این آخرین فرصت است. مستقیم بگو که پرونده به واحد حقوقی می‌رود. ` +
        `از لحن نهایی استفاده کن: "${evasion.escalationResponse}"`
      );
    }
  }
  
  return {
    rudenessAnalysis,
    varietyCheck,
    negotiationControl,
    recommendations,
    shouldModifyResponse,
    modifiedPromptAdditions
  };
}

export function enhancePromptForSmartResponse(
  basePrompt: string,
  context: SmartResponseContext
): string {
  if (context.modifiedPromptAdditions.length === 0) {
    return basePrompt;
  }
  
  const additions = context.modifiedPromptAdditions.join("\n");
  
  return `${basePrompt}

=== دستورات ویژه برای این پاسخ ===
${additions}

=== قوانین مهم ===
- پاسخ‌های تکراری نده
- اگر مشتری بی‌ادب است، با قاطعیت ولی حرفه‌ای برخورد کن
- همیشه ابتکار عمل را در دست داشته باش
- از سوالات هدایت‌کننده استفاده کن
- روی نتیجه (پرداخت) تمرکز کن`;
}

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ==================== GREETING FILTER ====================
// جلوگیری از تکرار سلام در پاسخ‌های بعد از اولین پیام

// MOST SPECIFIC patterns first, GENERIC patterns last
const GREETING_PATTERNS = [
  // Full introduction patterns (most specific) - "سلام، من دنو هستم از بانک شهر"
  /^سلام[،,.\s]*من\s+\S+\s+هستم\s+از\s+بانک[،,.\s]*/,
  /^سلام[،,.\s]*من\s+\S+\s+هستم[،,.\s]*/,
  // Compound greetings - must come before generic
  /^سلام[،,.\s]*و?\s*وقت\s*بخیر[،,.\s]*/,
  /^سلام[،,.\s]*و?\s*روز\s*بخیر[،,.\s]*/,
  /^سلام[،,.\s]*و?\s*صبح\s*بخیر[،,.\s]*/,
  /^سلام[،,.\s]*و?\s*عصر\s*بخیر[،,.\s]*/,
  /^سلام\s+عرض\s+می[‌\-]?کنم[،,.\s]*/,
  /^با\s+سلام[،,.\s]*/,
  // Single greetings
  /^وقت\s*بخیر[،,.\s]*/,
  /^روز\s*بخیر[،,.\s]*/,
  /^صبح\s*بخیر[،,.\s]*/,
  /^عصر\s*بخیر[،,.\s]*/,
  // Generic سلام at the start - MUST be LAST
  /^سلام[،,.\s]*/,
];

/**
 * حذف سلام و احوالپرسی از پاسخ‌های بعد از اولین پیام
 * @param response پاسخ AI
 * @param isFirstMessage آیا اولین پیام مکالمه است
 * @returns پاسخ بدون سلام (اگر اولین پیام نباشد)
 */
export function filterGreeting(response: string, isFirstMessage: boolean): string {
  // اگر اولین پیام است، سلام حفظ شود
  if (isFirstMessage) {
    return response;
  }
  
  let filtered = response.trim();
  let previousLength = filtered.length + 1;
  
  // Loop until no more greetings are removed
  // This handles cases where removing one greeting reveals another
  while (filtered.length < previousLength && filtered.length > 0) {
    previousLength = filtered.length;
    
    // حذف الگوهای سلام از ابتدای پاسخ
    for (const pattern of GREETING_PATTERNS) {
      filtered = filtered.replace(pattern, '').trim();
    }
  }
  
  // اگر پاسخ خالی شد، برگردان اصلی
  if (!filtered.trim()) {
    return response;
  }
  
  // حرف اول را بزرگ (یا در فارسی معادل آن) نگه دار
  return filtered.trim();
}

// ==================== VAGUE PROPOSAL FILTER ====================
// جلوگیری از جملات مبهم درباره پیشنهاد بدون ارائه پیشنهاد واقعی

const VAGUE_PROPOSAL_PATTERNS = [
  { 
    pattern: /می‌?خوا(?:ی|ید) گزینه‌?ها(?:ی قسطی)? رو (?:هم )?بررسی کنیم\??/,
    replacement: "می‌تونی قسط‌بندی کنی - مثلاً ۳ قسط. یا درخواست امهال بدی. کدوم بهتره؟"
  },
  {
    pattern: /بذار(?:ید)? گزینه‌?ها(?:ی پرداخت)? رو (?:با ?هم )?بررسی کنیم/,
    replacement: "دو راه داری: قسط‌بندی ماهانه یا درخواست امهال از شعبه. کدوم؟"
  },
  {
    pattern: /می‌?خوا(?:ی|ید) (?:با ?هم )?(?:یه )?راه‌?(?:حلی|حل) پیدا کنیم\??/,
    replacement: "می‌تونی قسط‌بندی کنی. چه مبلغی ماهانه می‌تونی بدی؟"
  },
  { 
    pattern: /یه پیشنهاد خوب (دارم|برات دارم|براتون دارم)\.?$/,
    replacement: "می‌تونی قسط‌بندی کنی - مثلاً ۳ قسط تا سه ماه آینده."
  },
  { 
    pattern: /یه راه‌?حل خوب (دارم|برات دارم|براتون دارم)\.?$/,
    replacement: "می‌تونیم قسط‌بندی کنیم. مثلاً نصف رو الان بده، بقیه رو ماه دیگه."
  },
  { 
    pattern: /می‌?خوام یه پیشنهاد خوب.+بدم\.?$/,
    replacement: "می‌تونی بدهی رو قسط‌بندی کنی. چه مبلغی ماهانه براتون مقدوره؟"
  },
  {
    pattern: /یه فرصت خوب.+(هست|داری|دارین)\.?$/,
    replacement: "اگه الان اقدام کنی، می‌تونیم قسط‌بندی ۳ ماهه بذاریم."
  },
  {
    pattern: /برنامه‌?ای برای پرداخت.+(بچینیم|داریم)\.?$/,
    replacement: "مثلاً می‌تونی ماهی ۵۰۰ هزار تومن بدی تا تسویه بشه. چطوره؟"
  },
  {
    pattern: /می‌?خوام ببینیم چطور می‌?تونیم حلش کنیم\.?$/,
    replacement: "می‌تونی قسط‌بندی کنی. چه مبلغی ماهانه می‌تونی بدی؟"
  },
  {
    pattern: /یه راه‌?حل خوب پیدا کنیم\.?$/,
    replacement: "قسط‌بندی می‌تونیم بذاریم. مثلاً سه قسط - چطوره؟"
  },
  {
    pattern: /چه (?:گزینه|راه|امکان)‌?(?:هایی|ای) (?:برای پرداخت |)داریم\??/,
    replacement: "دو راه داری: ۱) قسط‌بندی ماهانه ۲) درخواست امهال. کدوم رو ترجیح می‌دی؟"
  },
  {
    pattern: /ببینیم چه (?:کار|کمک)ی می‌?تونیم (?:بکنیم|انجام بدیم)\??/,
    replacement: "می‌تونی قسط‌بندی کنی. مثلاً نصفش الان، بقیه ماه دیگه. چطوره؟"
  }
];

// پیشنهادات مشخص برای جایگزینی
const CONCRETE_PROPOSALS = [
  "می‌تونی قسط‌بندی کنی - مثلاً ۳ قسط تا سه ماه آینده.",
  "می‌تونیم نصف رو الان بگیریم، بقیه رو ماه دیگه. چطوره؟",
  "اگه تا آخر هفته پرداخت کنی، جریمه تأخیر اضافه نمی‌شه.",
  "می‌تونم درخواست قسط‌بندی ۶ ماهه براتون بذارم.",
  "چه مبلغی ماهانه می‌تونی بدی؟ بذار یه برنامه بچینیم.",
  "مثلاً ماهی ۵۰۰ هزار تومن بدی، ۳ ماهه تسویه می‌شه."
];

/**
 * تشخیص و اصلاح جملات مبهم درباره پیشنهاد
 * اگر پاسخ شامل "پیشنهاد دارم" یا "راه‌حل دارم" بدون جزئیات باشه، اصلاح می‌کنه
 */
export function fixVagueProposals(response: string): string {
  let fixed = response;
  
  // بررسی الگوهای مبهم و جایگزینی
  for (const { pattern, replacement } of VAGUE_PROPOSAL_PATTERNS) {
    if (pattern.test(fixed)) {
      console.log(`[VAGUE_FIX] Detected vague proposal, replacing...`);
      fixed = fixed.replace(pattern, replacement);
      return fixed;
    }
  }
  
  const hasVagueProposal = /یه (پیشنهاد|راه‌?حل) خوب|بررسی کنیم|گزینه‌?ها رو|راه‌?حل پیدا|ببینیم چطور|ببینیم چه کمکی/.test(fixed);
  const hasConcreteDetails = /(قسط|ماهی|درصد|تومن|تومان|هفته|ماه دیگه|تخفیف|مبلغ|میلیون|هزار|نصف|امهال|۳|۶|۲|۴|سه|شش|دو)/.test(fixed);
  
  if (hasVagueProposal && !hasConcreteDetails) {
    console.log(`[VAGUE_FIX] Response has vague proposal without details, replacing with concrete proposal`);
    const concreteProposal = CONCRETE_PROPOSALS[Math.floor(Math.random() * CONCRETE_PROPOSALS.length)];
    fixed = concreteProposal;
  }
  
  return fixed;
}

export function getSmartRedirectResponse(context: SmartResponseContext): string | null {
  if (context.rudenessAnalysis.shouldEscalate) {
    return context.rudenessAnalysis.suggestedResponse;
  }
  
  if (context.rudenessAnalysis.severity === "severe") {
    return context.rudenessAnalysis.suggestedResponse;
  }
  
  return null;
}

// ==================== LEARNED CORRECTIONS INTEGRATION ====================

interface LearnedCorrection {
  originalText: string;
  correctedText: string;
  category: string; // 'pronunciation' | 'structure'
  priority: number;
}

/**
 * Normalize Persian text for consistent matching
 * نرمال‌سازی متن فارسی برای تطابق یکنواخت
 */
function normalizePersianText(text: string): string {
  return text
    // Remove zero-width non-joiner (ZWNJ) for comparison
    .replace(/\u200c/g, '')
    // Normalize Arabic characters to Persian
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    // Normalize spaces
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Apply learned corrections from operator training to AI response
 * اعمال اصلاحات یادگرفته‌شده از آموزش اپراتور به پاسخ هوش مصنوعی
 */
export function applyLearnedCorrections(
  response: string, 
  corrections: LearnedCorrection[]
): string {
  if (!corrections || corrections.length === 0) return response;
  
  let corrected = response;
  let appliedCount = 0;
  
  // Sort by priority (higher priority first) and length (longer matches first)
  const sortedCorrections = [...corrections].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.originalText.length - a.originalText.length;
  });
  
  for (const correction of sortedCorrections) {
    if (!correction.originalText || !correction.correctedText) continue;
    
    // Normalize both original and target for matching
    const normalizedOriginal = normalizePersianText(correction.originalText);
    const normalizedResponse = normalizePersianText(corrected);
    
    // Check if normalized text contains the pattern
    if (normalizedResponse.includes(normalizedOriginal)) {
      // Try direct replacement first (with ZWNJ variations)
      const variations = [
        correction.originalText,
        correction.originalText.replace(/\u200c/g, ''),
        correction.originalText.replace(/\u200c/g, ' '),
      ];
      
      let replaced = false;
      for (const variant of variations) {
        if (corrected.includes(variant)) {
          corrected = corrected.split(variant).join(correction.correctedText);
          console.log(`[LEARNED_FIX] Applied: "${variant}" → "${correction.correctedText}"`);
          appliedCount++;
          replaced = true;
          break;
        }
      }
      
      if (!replaced) {
        // Fallback: try regex with word boundaries
        const escapedOriginal = normalizedOriginal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = new RegExp(escapedOriginal, 'gi');
        const before = corrected;
        corrected = corrected.replace(pattern, correction.correctedText);
        if (before !== corrected) {
          console.log(`[LEARNED_FIX] Applied (regex): "${correction.originalText}" → "${correction.correctedText}"`);
          appliedCount++;
        }
      }
    }
  }
  
  if (appliedCount > 0) {
    console.log(`[LEARNED_FIX] Total corrections applied: ${appliedCount}`);
  }
  
  return corrected;
}

/**
 * Format corrections from database for application
 * تبدیل اصلاحات دیتابیس به فرمت قابل استفاده
 */
export function formatCorrectionsForApplication(dbCorrections: Array<{
  originalText: string;
  correctedText: string;
  category: string;
  priority: number;
  applyToFuture: boolean;
}>): LearnedCorrection[] {
  return dbCorrections
    .filter(c => c.applyToFuture)
    .map(c => ({
      originalText: c.originalText,
      correctedText: c.correctedText,
      category: c.category,
      priority: c.priority || 50,
    }));
}
