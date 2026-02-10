/**
 * Persian Natural Speech System - سیستم گفتار طبیعی فارسی
 * 
 * براساس تحقیقات جامع درباره فارسی محاوره‌ای تهرانی
 * هدف: ایجاد مکالمه‌ای که گویا یک انسان واقعی صحبت می‌کند
 */

// ==================== TEHRANI PRONUNCIATION RULES ====================

/**
 * قوانین تبدیل فارسی رسمی به فارسی محاوره‌ای تهرانی
 * این قوانین باعث می‌شود AI مثل یک تهرانی واقعی صحبت کند
 */
export const TEHRANI_CONVERSIONS: Record<string, string> = {
  // تبدیل آن/آم به اون/اوم (قانون اصلی تهرانی)
  "نان": "نون",
  "آن": "اون",
  "بادام": "بادوم",
  "تمام": "تموم",
  "می‌خوانم": "می‌خونم",
  "می‌دانم": "می‌دونم",
  "می‌خواهم": "می‌خوام",
  "می‌روم": "می‌رم",
  "می‌آید": "میاد",
  "می‌گوید": "می‌گه",
  "می‌شود": "می‌شه",
  "نمی‌شود": "نمی‌شه",
  "نمی‌دانم": "نمی‌دونم",
  "نمی‌توانم": "نمی‌تونم",
  "می‌توانم": "می‌تونم",
  "می‌کنم": "می‌کنم",
  "می‌دهم": "می‌دم",
  "می‌گویم": "می‌گم",
  "می‌آیم": "میام",
  "می‌بینم": "می‌بینم",
  "می‌فهمم": "می‌فهمم",
  "می‌دانید": "می‌دونید",
  "می‌توانید": "می‌تونید",
  "می‌خواهید": "می‌خواید",
  "هستم": "ـَم",
  "هستی": "ـی",
  "هستید": "ـین",
  "هستند": "ـَن",
  
  // تبدیل اید به این
  "می‌کنید": "می‌کنین",
  "رفتید": "رفتین",
  "گفتید": "گفتین",
  "دادید": "دادین",
  "آمدید": "اومدین",
  
  // تبدیل ند به ن
  "می‌کنند": "می‌کنن",
  "رفتند": "رفتن",
  "گفتند": "گفتن",
  "دادند": "دادن",
  
  // را به رو/و
  "را": "رو",
  
  // کلمات رایج
  "این": "این",
  "آنها": "اونا",
  "اینها": "اینا",
  "چطور": "چطوری",
  "برای": "واسه",
  "چرا": "چرا",
  "کجا": "کجا",
  "چگونه": "چجوری",
  "بسیار": "خیلی",
  "زیاد": "زیاد",
  "خوب": "خوب",
  "بد": "بد",
  "الان": "الان",
  "حالا": "الان",
  "فقط": "فقط",
  "حتما": "حتما",
  "شاید": "شاید",
  "اگر": "اگه",
  "مگر": "مگه",
  "دیگر": "دیگه",
  "همیشه": "همیشه",
  "هیچوقت": "هیچوقت",
  "هرگز": "هرگز",
  "باید": "باید",
  "لطفا": "لطفا",
  "ممنون": "ممنون",
  "متشکرم": "ممنون",
  "خواهش می‌کنم": "خواهش می‌کنم",
  "ببخشید": "ببخشید",
  "عذر می‌خواهم": "ببخشید",
  "متاسفم": "متاسفم",
  "بله": "بله",
  "خیر": "نه",
  "آره": "آره",
  "نه": "نه",
  "است": "ـه",
  "نیست": "نیست",
  "شما": "شما",
  "ایشان": "ایشون",
  "همان": "همون",
  "کدام": "کدوم",
};

// ==================== NATURAL FILLERS ====================

/**
 * کلمات پرکننده طبیعی در فارسی محاوره‌ای
 * این کلمات باعث می‌شوند مکالمه طبیعی‌تر به نظر برسد
 */
export const CONVERSATION_FILLERS = {
  thinking: [
    "ببین...",
    "یعنی...",
    "خب...",
    "راستش...",
    "چیزه...",
    "اممم...",
  ],
  transition: [
    "خب",
    "بعد",
    "حالا",
    "راستی",
    "ببین",
  ],
  acknowledgment: [
    "بله",
    "آره",
    "می‌فهمم",
    "متوجه‌ام",
    "درکت می‌کنم",
    "می‌دونم",
  ],
  softeners: [
    "یه جورایی",
    "تقریبا",
    "یه چیزی تو این مایه‌ها",
    "حدودا",
  ],
};

// ==================== EMPATHY PHRASES ====================

/**
 * عبارات همدلی برای مکالمات وصول مطالبات
 */
export const EMPATHY_PHRASES = {
  understanding: [
    "می‌فهمم که سخته",
    "درکت می‌کنم",
    "حق داری که ناراحت باشی",
    "می‌دونم شرایطت سخته",
    "متوجه وضعیتت هستم",
    "شرایطت رو درک می‌کنم",
  ],
  support: [
    "می‌خوام کمکت کنم",
    "با هم یه راهی پیدا می‌کنیم",
    "تنها نیستی توی این قضیه",
    "همین که زنگ زدی قدم بزرگیه",
    "من اینجام که کمکت کنم",
  ],
  reassurance: [
    "نگران نباش، راه‌حل هست",
    "همه چیز درست می‌شه",
    "یه راهی پیدا می‌کنیم",
    "بدتر از این نمی‌شه، قول می‌دم",
    "می‌تونیم با هم حلش کنیم",
  ],
  patience: [
    "صبر کن، بذار توضیح بدم",
    "آروم باش، گوش می‌دم",
    "وقت داریم، عجله نکن",
    "راحت حرف بزن",
  ],
};

// ==================== DEBT COLLECTION SCRIPTS ====================

/**
 * اسکریپت‌های مکالمه وصول مطالبات به فارسی تهرانی
 */
export const DEBT_COLLECTION_SCRIPTS = {
  opening: {
    friendly: [
      "سلام آقای {name}، وقتتون بخیر. بنده {operator} هستم از بانک شهر. یه لحظه وقت دارید؟",
      "سلام {name}، روز بخیر. {operator} هستم از واحد پیگیری. می‌تونیم یه دقیقه صحبت کنیم؟",
      "سلام، با جناب {name} صحبت می‌کنم؟ {operator} هستم، یه موضوع کوچیک داشتم باهاتون.",
    ],
    formal: [
      "سلام، با جناب {name} صحبت می‌کنم؟ من {operator} از واحد پیگیری مطالبات بانک هستم.",
      "سلام و روز بخیر. آیا با جناب {name} صحبت می‌کنم؟ بنده {operator} از بانک تماس می‌گیرم.",
    ],
  },
  
  debtReminder: {
    friendly: [
      "ببین، یه بدهی کوچیک داری که {amount} تومنه. می‌خواستم ببینم چیکار می‌تونیم بکنیم.",
      "یه موردی بود راجع به {amount} تومن که باید تسویه بشه. وضعیتت چطوره؟",
    ],
    formal: [
      "تماس من درباره تسهیلات شماست. مبلغ {amount} تومان از تاریخ {date} معوق مانده.",
      "طبق بررسی‌ها، مبلغ {amount} تومان بدهی معوق دارید که باید پرداخت بشه.",
    ],
  },
  
  empathyResponses: {
    financial_hardship: [
      "می‌فهمم که الان شرایط مالیت سخته. ولی یه راه‌حل‌هایی هست که فشار کمتری بهت وارد کنه.",
      "درک می‌کنم. همه یه زمانی تو این وضعیت بودن. بذار ببینیم چیکار می‌تونیم بکنیم.",
    ],
    job_loss: [
      "وای، متاسفم که کارت رو از دست دادی. این واقعا سخته. ولی می‌تونیم یه برنامه بذاریم که فشار نیاد.",
      "می‌فهمم، از دست دادن کار استرس‌زاست. ولی راه‌حل داریم.",
    ],
    illness: [
      "سلامتی از همه چیز مهم‌تره. امیدوارم زودتر خوب بشی. می‌تونیم یه مهلت بدیم.",
      "متاسفم که بیمار شدی. اول سلامتیت، بعد این قضایا. یه فکری می‌کنیم.",
    ],
  },
  
  solutionPresentation: {
    installment: [
      "ببین، می‌تونی قسطی بدی. مثلا ماهی {amount} تومن. اینجوری راحت‌تره.",
      "یه راه هست: تقسیطش کنیم. هر ماه یه مبلغ کوچیک. چطوره؟",
    ],
    deferment: [
      "می‌تونیم درخواست امهال بدیم. یعنی یه مهلت بیشتر با اقساط سبک‌تر.",
      "یه چیزی هست به اسم امهال. می‌تونی درخواست بدی و اقساطت کمتر بشه.",
    ],
    discount: [
      "اگه بتونی یکجا تسویه کنی، تخفیف می‌گیری. ارزشش رو داره.",
      "یه خبر خوب: اگه زودتر پرداخت کنی، جریمه‌ها بخشیده می‌شه.",
    ],
  },
  
  commitment: {
    getting: [
      "خب، پس کی می‌تونی پرداخت کنی؟ بگو دقیق که یادداشت کنم.",
      "عالیه! چه تاریخی و چقدر؟ می‌خوام ثبتش کنم.",
      "خوبه، پس قرار شد {date} مبلغ {amount} رو بزنی. درسته؟",
    ],
    confirming: [
      "پس جمع‌بندی کنم: {date} قراره {amount} واریز کنی. می‌تونم روت حساب کنم؟",
      "خب، ثبت کردم. {date} - {amount} تومان. منتظرم.",
    ],
  },
  
  legalWarning: {
    soft: [
      "ببین، نمی‌خوام به مسائل حقوقی برسه ولی اگه طول بکشه مجبورم گزارش بدم.",
      "می‌دونی که تاخیر بیشتر مشکل‌ساز می‌شه. بهتره همین الان یه برنامه بذاریم.",
    ],
    firm: [
      "متاسفانه اگه تا {date} اقدامی نشه، پرونده به واحد حقوقی ارجاع می‌شه.",
      "باید بگم که طبق قانون، بعد از {days} روز تاخیر، اقدام قانونی شروع می‌شه.",
    ],
  },
  
  closing: {
    positive: [
      "ممنون از وقتت. منتظر واریزت هستم. موفق باشی!",
      "خوشحال شدم که با هم به توافق رسیدیم. مراقب خودت باش.",
      "عالی بود. پیامک یادآوری می‌فرستم. خداحافظ.",
    ],
    neutral: [
      "ممنون که وقت گذاشتی. منتظر خبرت هستم.",
      "باشه، فکراتو بکن و بهم خبر بده. خداحافظ.",
    ],
  },
};

// ==================== NATURAL SPEECH PATTERNS ====================

/**
 * الگوهای گفتار طبیعی برای شبیه‌سازی انسان واقعی
 */
export const NATURAL_SPEECH_PATTERNS = {
  pauseMarkers: [
    { text: "...", durationMs: 500 },
    { text: "، ", durationMs: 200 },
    { text: ". ", durationMs: 400 },
    { text: "؛ ", durationMs: 300 },
  ],
  
  emotionalAdjustments: {
    angry_customer: {
      speedMultiplier: 0.85,
      pitchAdjustment: -0.1,
      volumeMultiplier: 0.9,
      pauseBetweenSentences: 600,
    },
    anxious_customer: {
      speedMultiplier: 0.9,
      pitchAdjustment: 0,
      volumeMultiplier: 0.95,
      pauseBetweenSentences: 400,
    },
    cooperative_customer: {
      speedMultiplier: 1.05,
      pitchAdjustment: 0.05,
      volumeMultiplier: 1.0,
      pauseBetweenSentences: 300,
    },
    neutral_customer: {
      speedMultiplier: 1.0,
      pitchAdjustment: 0,
      volumeMultiplier: 1.0,
      pauseBetweenSentences: 350,
    },
  },
  
  backchannelPhrases: [
    "بله",
    "آره",
    "اوهوم",
    "می‌فهمم",
    "متوجه‌ام",
    "درسته",
    "خب",
  ],
  
  fillerInsertion: {
    probability: 0.15,
    positions: ["start", "middle"],
    phrases: ["ببین", "یعنی", "خب", "راستش"],
  },
};

// ==================== PRONUNCIATION CORRECTIONS ====================

/**
 * تصحیحات تلفظ رایج
 * این موارد باید توسط TTS به درستی خوانده شوند
 */
export const PRONUNCIATION_CORRECTIONS = {
  numbers: {
    "1": "یک",
    "2": "دو",
    "3": "سه",
    "4": "چهار",
    "5": "پنج",
    "6": "شش",
    "7": "هفت",
    "8": "هشت",
    "9": "نه",
    "10": "ده",
    "100": "صد",
    "1000": "هزار",
    "1000000": "یک میلیون",
  },
  
  commonMispronunciations: {
    "می خواهم": "می‌خوام",
    "می توانم": "می‌تونم",
    "می دانم": "می‌دونم",
    "است": "ه",
    "آنها": "اونا",
    "اینها": "اینا",
  },
};

// ==================== API FUNCTIONS ====================

/**
 * تبدیل متن رسمی به فارسی محاوره‌ای تهرانی
 */
export function convertToTehrani(text: string): string {
  let result = text;
  
  for (const [formal, colloquial] of Object.entries(TEHRANI_CONVERSIONS)) {
    const regex = new RegExp(formal, 'g');
    result = result.replace(regex, colloquial);
  }
  
  return result;
}

/**
 * اضافه کردن پرکننده‌های طبیعی به متن
 */
export function addNaturalFillers(text: string, probability: number = 0.15): string {
  if (Math.random() > probability) return text;
  
  const fillers = NATURAL_SPEECH_PATTERNS.fillerInsertion.phrases;
  const filler = fillers[Math.floor(Math.random() * fillers.length)];
  
  const sentences = text.split(/[.!?،]/);
  if (sentences.length > 1) {
    const insertIndex = Math.floor(Math.random() * (sentences.length - 1)) + 1;
    sentences[insertIndex] = ` ${filler}، ${sentences[insertIndex].trim()}`;
    return sentences.join('. ');
  }
  
  return `${filler}، ${text}`;
}

/**
 * دریافت عبارت همدلی مناسب
 */
export function getEmpathyPhrase(type: keyof typeof EMPATHY_PHRASES): string {
  const phrases = EMPATHY_PHRASES[type];
  return phrases[Math.floor(Math.random() * phrases.length)];
}

/**
 * دریافت پاسخ backchannel
 */
export function getBackchannelPhrase(): string {
  const phrases = NATURAL_SPEECH_PATTERNS.backchannelPhrases;
  return phrases[Math.floor(Math.random() * phrases.length)];
}

/**
 * تنظیمات صدا براساس احساس مشتری
 */
export function getVoiceAdjustments(customerEmotion: string): {
  speedMultiplier: number;
  pitchAdjustment: number;
  volumeMultiplier: number;
  pauseBetweenSentences: number;
} {
  const key = `${customerEmotion}_customer` as keyof typeof NATURAL_SPEECH_PATTERNS.emotionalAdjustments;
  return NATURAL_SPEECH_PATTERNS.emotionalAdjustments[key] || 
         NATURAL_SPEECH_PATTERNS.emotionalAdjustments.neutral_customer;
}

/**
 * دریافت اسکریپت مکالمه
 */
export function getConversationScript(
  category: keyof typeof DEBT_COLLECTION_SCRIPTS,
  subcategory: string,
  variables: Record<string, string> = {}
): string {
  const scripts = DEBT_COLLECTION_SCRIPTS[category] as Record<string, string[]>;
  if (!scripts || !scripts[subcategory]) return "";
  
  const scriptList = scripts[subcategory];
  let script = scriptList[Math.floor(Math.random() * scriptList.length)];
  
  for (const [key, value] of Object.entries(variables)) {
    script = script.replace(new RegExp(`{${key}}`, 'g'), value);
  }
  
  return script;
}

/**
 * پردازش کامل متن برای TTS طبیعی
 */
export function processForNaturalSpeech(
  text: string,
  options: {
    addFillers?: boolean;
    convertToColloquial?: boolean;
    customerEmotion?: string;
  } = {}
): {
  processedText: string;
  voiceSettings: ReturnType<typeof getVoiceAdjustments>;
} {
  let processedText = text;
  
  if (options.convertToColloquial !== false) {
    processedText = convertToTehrani(processedText);
  }
  
  if (options.addFillers) {
    processedText = addNaturalFillers(processedText);
  }
  
  const voiceSettings = getVoiceAdjustments(options.customerEmotion || 'neutral');
  
  return {
    processedText,
    voiceSettings,
  };
}
