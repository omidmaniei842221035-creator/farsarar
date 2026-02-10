// Advanced Debt Collection Negotiation Engine
// Uses SPIN Selling, Cialdini's Persuasion Principles, Christopher Voss's Tactical Empathy
// Comprehensive Persian Cultural Patterns for Bank Debt Collection
// Integrated with Human-Like Persian AI Conversation Pack

import type { Customer } from "@shared/schema";
import { formatShortAmount } from "@shared/persian-numbers";
import { 
  MASTER_PROMPT, 
  VOICE_PRESET, 
  HUMAN_IMPERFECTIONS, 
  EMOTION_ADAPTATION,
  LANGUAGE_RULES,
  BACKCHANNELING,
  RESPONSE_DELAY,
  LEGAL_COMPLIANCE,
  TTS_TAGS,
  CALL_SCRIPTS_TTS,
  getRandomDelay,
  getRandomPause,
  getRandomFiller,
  getRandomBackchannel,
  shouldInsertSelfCorrection,
  getSelfCorrectionPhrase,
  applyLanguageReplacements,
  checkLegalCompliance,
  injectTTSTags,
  humanizeResponse,
  activePersona,
  getActivePersona,
  getPersonaPhrase,
  ANNE_SHIRLEY_PHRASES
} from './humanization-config';

// ==================== PRONUNCIATION TRAINING (تمرین تلفظ) ====================
// نمونه‌های مکالمه برای آموزش تلفظ صحیح تهرانی به هوش مصنوعی
// این بخش شامل مکالمات واقعی با تلفظ درست تهرانی است

export const pronunciationTraining = {
  // تفاوت‌های کلیدی تهرانی vs افغانی/رسمی
  keyDifferences: {
    description: "تلفظ تهرانی محاوره‌ای - نه افغانی، نه کتابی",
    rules: [
      "می‌خوام ✓ (نه: می‌خواهم، میخایم)",
      "می‌تونم ✓ (نه: می‌توانم، میتانم)",
      "نمی‌شه ✓ (نه: نمی‌شود، نمیشه)",
      "چطوری ✓ (نه: چگونه‌ای، چطور هستی)",
      "کجایی ✓ (نه: کجا هستی)",
      "چیکار می‌کنی ✓ (نه: چه کار می‌کنی)",
      "باشه ✓ (نه: باشد، بسیار خوب)",
      "یه کم ✓ (نه: کمی، یک کم)",
      "همین‌جوری ✓ (نه: همین‌طور)",
      "الان ✓ (نه: اکنون، حالا)",
    ]
  },

  // مکالمات نمونه برای آموزش
  sampleConversations: [
    {
      title: "شروع تماس - لحن صمیمی",
      exchanges: [
        { speaker: "اپراتور", text: "سلام آقای احمدی، وقتتون بخیر. بنده دنو هستم از بانک شهر تماس می‌گیرم." },
        { speaker: "مشتری", text: "بله، بفرمایید" },
        { speaker: "اپراتور", text: "دنو هستم از بانک شهر. ببین یه موضوع کوچیک داریم که باید حلش کنیم" },
        { speaker: "مشتری", text: "چی شده؟" },
        { speaker: "اپراتور", text: "راستش یه مبلغی معوق مونده که باید تسویه بشه. الان پنج میلیون تومان معوق داری" },
      ]
    },
    {
      title: "مواجهه با اعتراض - پول ندارم",
      exchanges: [
        { speaker: "مشتری", text: "الان پول ندارم، نمی‌تونم بدم" },
        { speaker: "اپراتور", text: "می‌فهمم، شرایط همه سخته. ولی ببین، حتی یه مبلغ کوچیک هم کمک می‌کنه" },
        { speaker: "مشتری", text: "چقدر باید بدم؟" },
        { speaker: "اپراتور", text: "هر چقدر که می‌تونی. حتی یه میلیون هم خوبه که نشون بده پیگیر هستی" },
        { speaker: "مشتری", text: "باشه، آخر هفته یه میلیون می‌ذارم" },
        { speaker: "اپراتور", text: "عالیه! پس جمعه منتظرتم. ممنون که همکاری کردی" },
      ]
    },
    {
      title: "توضیح راه‌حل‌های بانکی",
      exchanges: [
        { speaker: "مشتری", text: "اصلاً نمی‌تونم همه‌ش رو یکجا بدم" },
        { speaker: "اپراتور", text: "نگران نباش، چند تا راه داریم. اول اینکه می‌تونی فقط معوقات رو بدی، بقیه اقساط سر موعد خودشون باقی می‌مونن" },
        { speaker: "مشتری", text: "یعنی چی؟" },
        { speaker: "اپراتور", text: "ببین، الان سه قسط عقب افتادی. اگه این سه تا رو بدی، بقیه ماه به ماه طبق روال قبل ادامه پیدا می‌کنه" },
        { speaker: "مشتری", text: "اگه نتونم همین سه تا رو هم بدم چی؟" },
        { speaker: "اپراتور", text: "اونوقت می‌تونی درخواست امهال بدی. یعنی قراردادت تمدید می‌شه و اقساطت سبک‌تر می‌شه. ولی باید بیای شعبه" },
      ]
    },
    {
      title: "برخورد با مشتری عصبانی",
      exchanges: [
        { speaker: "مشتری", text: "چرا همش زنگ می‌زنید؟ خسته شدم!" },
        { speaker: "اپراتور", text: "حق داری ناراحت باشی. می‌دونم که این تماس‌ها اذیت می‌کنه" },
        { speaker: "مشتری", text: "پس چرا ول نمی‌کنید؟" },
        { speaker: "اپراتور", text: "ببین، من می‌خوام کمکت کنم که این موضوع یه بار برای همیشه تموم بشه. بیا با هم یه راه‌حل پیدا کنیم" },
        { speaker: "مشتری", text: "چه راه‌حلی؟" },
        { speaker: "اپراتور", text: "اگه یه مبلغی بذاری و یه تاریخ مشخص بدی، دیگه تماس نمی‌گیریم تا اون موقع" },
      ]
    },
    {
      title: "گرفتن تعهد پرداخت",
      exchanges: [
        { speaker: "اپراتور", text: "خب، کی می‌تونی پرداخت کنی؟" },
        { speaker: "مشتری", text: "نمی‌دونم، شاید هفته دیگه" },
        { speaker: "اپراتور", text: "هفته دیگه کدوم روز؟ بگو دقیق که یادداشت کنم" },
        { speaker: "مشتری", text: "پنج‌شنبه" },
        { speaker: "اپراتور", text: "عالی، پس پنج‌شنبه یازده دی. چقدر می‌تونی بذاری؟" },
        { speaker: "مشتری", text: "دو میلیون" },
        { speaker: "اپراتور", text: "خوبه، ثبت کردم. پنج‌شنبه یازده دی، دو میلیون. می‌تونم روت حساب کنم؟" },
        { speaker: "مشتری", text: "آره، حتماً" },
        { speaker: "اپراتور", text: "ممنون. مراقب خودت باش، خداحافظ" },
      ]
    },
  ],

  // عبارات روزمره تهرانی
  everydayPhrases: {
    greetings: [
      "سلام، خوبی؟",
      "سلام، چطوری؟",
      "سلام، وقت بخیر",
      "سلام عزیزم",
    ],
    acknowledgments: [
      "آره، می‌فهمم",
      "باشه",
      "اوکی",
      "درسته",
      "حله",
    ],
    transitions: [
      "ببین...",
      "راستش...",
      "خب...",
      "حالا...",
      "یه چیزی بگم...",
    ],
    empathy: [
      "می‌فهممت",
      "درکت می‌کنم",
      "حق داری",
      "آره، سخته",
      "می‌دونم که آسون نیست",
    ],
    closing: [
      "مرسی، خداحافظ",
      "ممنون، فعلاً",
      "مراقب خودت باش",
      "روز خوبی داشته باشی",
    ],
  },

  // اشتباهات رایج که باید اجتناب شوند
  commonMistakes: [
    { wrong: "می‌خواهم", correct: "می‌خوام" },
    { wrong: "می‌توانم", correct: "می‌تونم" },
    { wrong: "نمی‌شود", correct: "نمی‌شه" },
    { wrong: "می‌باشد", correct: "هست" },
    { wrong: "لطفاً", correct: "لطفاً" }, // این درسته
    { wrong: "اکنون", correct: "الان" },
    { wrong: "چگونه", correct: "چطور / چجوری" },
    { wrong: "بسیار", correct: "خیلی" },
    { wrong: "کمی", correct: "یه کم / یکم" },
    { wrong: "بله بله", correct: "آره آره" },
    { wrong: "می‌بخشید", correct: "ببخشید" },
    { wrong: "متشکرم", correct: "مرسی / ممنون" },
    { wrong: "خدا نگهدار", correct: "خداحافظ / فعلاً" },
    { wrong: "چه خبر است", correct: "چه خبر؟ / چه خبرا؟" },
  ],

  // الگوهای جمله‌سازی تهرانی
  sentencePatterns: [
    {
      pattern: "سوال بله/خیر",
      formal: "آیا می‌توانید پرداخت کنید؟",
      tehrani: "می‌تونی پرداخت کنی؟"
    },
    {
      pattern: "درخواست",
      formal: "لطفاً مبلغ را واریز نمایید",
      tehrani: "لطفاً مبلغ رو واریز کن"
    },
    {
      pattern: "پیشنهاد",
      formal: "پیشنهاد می‌کنم که اقساط را تقسیط کنید",
      tehrani: "بذار یه پیشنهاد بهت بدم..."
    },
    {
      pattern: "تایید",
      formal: "بله، متوجه شدم",
      tehrani: "آره، فهمیدم"
    },
    {
      pattern: "همدردی",
      formal: "درک می‌کنم که شرایط دشوار است",
      tehrani: "می‌فهمم، شرایط سخته"
    },
  ],
};

// ==================== CONVERSATION TONES ====================

export type ConversationTone = "friendly" | "empathetic" | "formal" | "firm" | "legal_warning";

// ==================== IRANIAN BANKING REGULATIONS (آیین‌نامه وصول مطالبات بانکی) ====================
// Based on Central Bank of Iran regulations and 1388 Cabinet decree with 1403-1404 updates

export const bankingRegulations = {
  // طبقه‌بندی مطالبات بانکی
  debtClassification: {
    current: {
      name: "جاری",
      description: "پرداخت در سررسید یا حداکثر ۲ ماه تأخیر",
      maxDelayDays: 60,
      penaltyRate: 0.06, // 6%
      restrictions: [],
      suggestion: "یادآوری دوستانه و پیشنهاد پرداخت سریع برای جلوگیری از جریمه"
    },
    overdue: {
      name: "سررسید گذشته",
      description: "بیش از ۲ ماه و کمتر از ۶ ماه از سررسید",
      minDelayDays: 60,
      maxDelayDays: 180,
      penaltyRate: 0.08, // 8%
      restrictions: [
        "منع صدور کارت بانکی جدید",
        "منع استفاده از کارت‌های موجود (بدون مسدود شدن حساب)",
        "منع قبول ضمانت برای دیگران",
        "منع افتتاح حساب جاری",
        "منع خرید و فروش ارز",
        "منع فروش ایران چک و چک بانکی رمزدار"
      ],
      suggestion: "تأکید بر محدودیت‌های بانکی و پیشنهاد برنامه پرداخت قسطی"
    },
    delinquent: {
      name: "معوق",
      description: "بیش از ۶ ماه از سررسید",
      minDelayDays: 180,
      maxDelayDays: 540,
      penaltyRate: 0.12, // 10-12% depending on stage
      restrictions: [
        "تمام محدودیت‌های سررسید گذشته",
        "منع ارائه خدمات بانکی تا ۳ ماه پس از تسویه کامل",
        "محرومیت از خدمات بورس اوراق بهادار",
        "ثبت در لیست بدحسابان بانک مرکزی"
      ],
      suggestion: "هشدار جدی درباره عواقب قانونی و پیشنهاد امهال یا تقسیط"
    },
    doubtful: {
      name: "مشکوک‌الوصول",
      description: "بیش از ۱۸ ماه از سررسید یا احتمال عدم وصول",
      minDelayDays: 540,
      penaltyRate: 0.14, // 14%
      restrictions: [
        "تمام محدودیت‌های قبلی",
        "ارجاع به دادگاه و هزینه‌های اجرایی",
        "توقیف اموال و ضمانت‌ها",
        "محرومیت دائم از خدمات بانکی تا تسویه کامل"
      ],
      suggestion: "آخرین فرصت قبل از اقدام قانونی - پیشنهاد تسویه فوری با تخفیف جریمه"
    }
  },

  // راه‌حل‌های بانکی ایران
  bankingSolutions: {
    installmentPayment: {
      name: "پرداخت قسطی معوقات",
      description: "پرداخت فقط معوقات و ادامه اقساط عادی",
      eligibility: "همه مشتریان با مطالبات سررسید گذشته یا معوق",
      benefits: ["کاهش فشار مالی", "جلوگیری از افزایش جریمه", "حفظ سابقه بانکی"],
      script: "می‌تونی فقط معوقات رو بدی، بقیه اقساط سر موعد خودشون باقی می‌مونن"
    },
    deferment: {
      name: "امهال (تمدید قرارداد)",
      description: "تمدید مدت قرارداد و سبک‌تر شدن اقساط",
      eligibility: "مشتریان با مشکلات موقت مالی",
      benefits: ["کاهش مبلغ اقساط", "افزایش زمان پرداخت", "جلوگیری از ارجاع به دادگاه"],
      script: "می‌تونی درخواست امهال بدی. قراردادت تمدید می‌شه و اقساطت سبک‌تر می‌شه. ولی باید بیای شعبه"
    },
    settlementDiscount: {
      name: "تخفیف تسویه",
      description: "بخشش بخشی از جریمه در صورت تسویه کامل",
      eligibility: "مشتریان با مطالبات مشکوک‌الوصول",
      benefits: ["کاهش کل بدهی", "پایان دادن به پرونده", "رفع محرومیت‌ها"],
      script: "اگه الان تسویه کنی، می‌تونم پیگیری کنم بخشی از جریمه‌ها رو بذارن کنار"
    },
    directDebit: {
      name: "برداشت مستقیم از حساب",
      description: "بانک حق دارد بدون حکم قضایی از حساب برداشت کند",
      eligibility: "طبق شرط ضمن عقد در قرارداد",
      warning: "این حق قانونی بانک است و در صورت عدم پرداخت اعمال می‌شود",
      script: "طبق قرارداد، بانک می‌تونه از هر حسابی که داری برداشت کنه. بهتره خودت پیگیر باشی"
    }
  },

  // محدودیت‌های قانونی
  legalRestrictions: {
    level1: {
      name: "محدودیت سطح اول",
      applies: "مطالبات سررسید گذشته",
      items: ["منع صدور کارت بانکی جدید", "منع استفاده از کارت‌ها"]
    },
    level2: {
      name: "محدودیت سطح دوم", 
      applies: "بیش از ۲ ماه تأخیر",
      items: ["منع افتتاح حساب جاری", "منع خرید/فروش ارز", "منع صدور ضمانت‌نامه"]
    },
    level3: {
      name: "محدودیت سطح سوم",
      applies: "مطالبات معوق",
      items: ["محرومیت از خدمات بانکی ۳ ماه بعد تسویه", "ثبت در لیست بدحسابان"]
    }
  },

  // نکات مهم قانونی برای مذاکره
  negotiationLegalPoints: [
    "بانک می‌تونه از حساب‌های دیگرت برداشت کنه - این قانونیه",
    "اگه بیشتر طولانی بشه، پرونده می‌ره دادگاه و هزینه‌های دادگاه هم اضافه می‌شه",
    "با ثبت در لیست بدحسابان، هیچ بانکی بهت وام نمی‌ده",
    "محرومیت از خدمات بورس هم اضافه می‌شه",
    "ضامنین هم درگیر می‌شن و محدودیت می‌خورن"
  ]
};

// نوع مشترک طبقه‌بندی بدهی
type DebtClassificationType = {
  name: string;
  description: string;
  penaltyRate: number;
  restrictions: string[];
  suggestion: string;
  minDelayDays?: number;
  maxDelayDays?: number;
};

// تابع دریافت پیشنهاد براساس وضعیت مشتری
export function getCustomerSuggestion(
  debtAmount: number,
  delayDays: number,
  riskScore: number,
  cooperationLevel: number
): {
  classification: string;
  restrictions: string[];
  solutions: string[];
  urgency: "low" | "medium" | "high" | "critical";
  suggestedTone: ConversationTone;
  negotiationScript: string;
} {
  const { debtClassification, bankingSolutions } = bankingRegulations;
  
  // تعیین طبقه‌بندی بدهی
  let classification: DebtClassificationType = debtClassification.current;
  if (delayDays > 540) {
    classification = debtClassification.doubtful;
  } else if (delayDays > 180) {
    classification = debtClassification.delinquent;
  } else if (delayDays > 60) {
    classification = debtClassification.overdue;
  }
  
  // تعیین فوریت
  let urgency: "low" | "medium" | "high" | "critical" = "low";
  if (delayDays > 540 || riskScore > 80) urgency = "critical";
  else if (delayDays > 180 || riskScore > 60) urgency = "high";
  else if (delayDays > 60 || riskScore > 40) urgency = "medium";
  
  // تعیین لحن پیشنهادی
  let suggestedTone: ConversationTone = "friendly";
  if (urgency === "critical") suggestedTone = "legal_warning";
  else if (urgency === "high") suggestedTone = "firm";
  else if (urgency === "medium") suggestedTone = "formal";
  
  // اگر مشتری همکاری خوبی داره، لحن رو کمی نرم‌تر کن
  if (cooperationLevel > 60 && suggestedTone !== "legal_warning") {
    if (suggestedTone === "firm") suggestedTone = "formal";
    else if (suggestedTone === "formal") suggestedTone = "friendly";
  }
  
  // راه‌حل‌های پیشنهادی
  const solutions: string[] = [];
  if (delayDays <= 180) {
    solutions.push(bankingSolutions.installmentPayment.script);
  }
  if (delayDays > 60) {
    solutions.push(bankingSolutions.deferment.script);
  }
  if (delayDays > 360) {
    solutions.push(bankingSolutions.settlementDiscount.script);
  }
  if (cooperationLevel < 30) {
    solutions.push(bankingSolutions.directDebit.script);
  }
  
  // اسکریپت مذاکره
  let negotiationScript = classification.suggestion;
  if (urgency === "critical") {
    negotiationScript = `⚠️ وضعیت بحرانی: ${classification.suggestion}. باید فوری اقدام بشه.`;
  }
  
  return {
    classification: classification.name,
    restrictions: classification.restrictions || [],
    solutions,
    urgency,
    suggestedTone,
    negotiationScript
  };
}

export const toneBasedPhrases = {
  friendly: {
    greeting: "سلام {name}، وقتتون بخیر. من دنو هستم از بانک شهر.",
    intro: "ببین {name} جان، یه موضوعی داریم که باید حلش کنیم",
    urgency: "نذار بیشتر از این بره تو دردسر، باشه؟",
    closing: "مرسی، خداحافظ",
    style: "صمیمی ولی هدفمند"
  },
  empathetic: {
    greeting: "سلام {name}، وقتتون بخیر. من دنو هستم از بانک شهر.",
    intro: "می‌خوام درباره وضعیت حسابتون صحبت کنیم و ببینیم چطور می‌تونیم کمک کنیم",
    urgency: "هرچی زودتر حلش کنیم، بهتره. بیاید با هم یه راه‌حل پیدا کنیم",
    closing: "ممنون، امیدوارم شرایط بهتر بشه. خداحافظ",
    style: "همدلانه ولی نتیجه‌گرا"
  },
  formal: {
    greeting: "سلام، وقت بخیر. {name}؟ من دنو هستم از بانک شهر.",
    intro: "درباره وضعیت حساب و اقساط معوقه‌تون تماس گرفتم",
    urgency: "لطفاً هرچه زودتر پیگیری کنید",
    closing: "ممنون از وقتتون، خداحافظ",
    style: "محترمانه و حرفه‌ای"
  },
  firm: {
    greeting: "سلام. {name}؟ از بانک شهر زنگ می‌زنم.",
    intro: "بدهی شما چند وقته معوقه و باید تعیین تکلیف بشه",
    urgency: "این موضوع دیگه نمی‌تونه ادامه پیدا کنه. باید امروز تکلیفش مشخص بشه",
    closing: "منتظر پرداختتون هستم",
    style: "جدی و قاطع و مستقیم"
  },
  legal_warning: {
    greeting: "سلام. {name}؟ از واحد پیگیری بانک شهر تماس می‌گیرم.",
    intro: "پرونده بدهی شما به مبلغ {amount} وارد مرحله قانونی شده",
    urgency: "اگه اقدام نکنید، پرونده به اجرائیات ارسال می‌شه و هزینه‌هاش هم اضافه می‌شه",
    closing: "امیدوارم قبل از اقدام قانونی حل بشه",
    style: "جدی با هشدار قانونی صریح"
  }
};

// ==================== CIALDINI'S 6 PRINCIPLES OF PERSUASION ====================

export const cialdiniPrinciples = {
  reciprocity: {
    description: "اول چیزی بده، بعد بخواه",
    techniques: [
      "بذار یه پیشنهاد خوب بهت بدم...",
      "می‌تونم کمکت کنم جریمه‌ها رو کم کنیم",
      "اگه همین الان اقدام کنی، می‌تونم یه تخفیف خوب بهت بدم",
      "من پیگیر پرونده‌ات می‌شم که مشکلی پیش نیاد"
    ]
  },
  commitment: {
    description: "تعهد کوچک بگیر، بعد بزرگ‌تر",
    techniques: [
      "فقط بگو فردا می‌تونی پیگیری کنی؟",
      "حداقل یه مبلغ کوچیک بذار که حساب فعال بمونه",
      "اول بگو کی می‌تونی بیای بانک؟",
      "قول بده که این هفته یه فکری می‌کنی"
    ]
  },
  socialProof: {
    description: "دیگران هم این کار رو کردن",
    techniques: [
      "بیشتر مشتریا همین کار رو می‌کنن و مشکلشون حل می‌شه",
      "همین دیروز یکی مثل تو اومد و تسویه کرد، الان خیالش راحته",
      "خیلیا تو همین شرایط بودن ولی با قسط‌بندی حلش کردن",
      "۹۰ درصد مشتریا وقتی می‌فهمن عواقبش چیه، سریع اقدام می‌کنن"
    ]
  },
  authority: {
    description: "از جایگاه رسمی صحبت کن",
    techniques: [
      "من از واحد وصول مطالبات بانک تماس می‌گیرم",
      "طبق قوانین بانک مرکزی...",
      "مدیریت بانک تصمیم گرفته که پرونده‌های معوق رو به دادگاه ارجاع بده",
      "سیستم بانک این پرونده رو در اولویت قرار داده"
    ]
  },
  liking: {
    description: "رابطه صمیمی بساز",
    techniques: [
      "ببین من می‌خوام کمکت کنم",
      "من طرف توام، می‌خوام قبل از مشکل حلش کنیم",
      "می‌فهممت، خودم هم یه بار تو مشکل مالی بودم",
      "دوست دارم این موضوع به خیر تموم بشه برات"
    ]
  },
  scarcity: {
    description: "فرصت محدوده",
    techniques: [
      "این پیشنهاد فقط تا آخر هفته معتبره",
      "اگه امروز اقدام نکنی، فردا شرایط سخت‌تر می‌شه",
      "جریمه‌ها روز به روز بیشتر می‌شه",
      "تا وقتی پرونده به دادگاه نرفته، می‌تونیم با هم حلش کنیم"
    ]
  }
};

// ==================== CHRISTOPHER VOSS TACTICAL EMPATHY ====================

export const tacticalEmpathy = {
  mirroring: {
    description: "آخرین کلمات رو تکرار کن",
    examples: [
      "پول نداری؟ (سکوت)",
      "شرایط سخته؟ (سکوت و منتظر توضیح باش)",
      "الان نمی‌تونی؟",
      "مشکل داری؟"
    ]
  },
  labeling: {
    description: "احساسات رو نام ببر",
    examples: [
      "به نظر می‌رسه که نگرانی",
      "انگار اوضاع سخت شده",
      "حس می‌کنم ناراحتی",
      "می‌بینم که تحت فشاری"
    ]
  },
  accusationAudit: {
    description: "بدترین چیزی که ممکنه فکر کنه رو بگو",
    examples: [
      "شاید فکر کنی من فقط می‌خوام اذیتت کنم...",
      "می‌دونم شاید خسته شدی از این تماس‌ها...",
      "شاید به نظرت برسه که بانک بی‌انصافه..."
    ]
  },
  calibratedQuestions: {
    description: "سوالات باز که با چگونه/چطور شروع می‌شن",
    examples: [
      "چطور می‌تونم کمکت کنم؟",
      "چه کاری می‌تونم بکنم که راحت‌تر بشه؟",
      "چطور می‌شه این مشکل رو حل کنیم؟",
      "به نظرت چه راهی هست که هم تو راحت باشی هم مشکل حل بشه؟"
    ]
  },
  noOriented: {
    description: "سوال طوری بپرس که جواب نه راحت‌تر باشه",
    examples: [
      "آیا فکر می‌کنی این پیشنهاد غیرمنطقیه؟",
      "آیا دوست نداری این مشکل حل بشه؟",
      "آیا می‌خوای پرونده به دادگاه بره؟"
    ]
  }
};

// ==================== SPIN SELLING FRAMEWORK ====================

export const spinTechniques = {
  situation: {
    description: "سوالات درباره وضعیت فعلی",
    questions: [
      "آخرین پرداختت کی بود؟",
      "الان وضعیت کاریت چطوره؟",
      "درآمد ماهانه‌ات چقدره تقریباً؟",
      "چند تا بدهی دیگه داری الان؟",
      "خانواده‌ات می‌دونن از این موضوع؟",
      "کسی هست که بتونه کمکت کنه؟"
    ]
  },
  problem: {
    description: "سوالات درباره مشکلات",
    questions: [
      "چی شده که نتونستی پرداخت کنی؟",
      "مشکل اصلیت چیه الان؟",
      "چرا این اتفاق افتاده به نظرت؟",
      "چه چیزی مانع پرداختت شده؟",
      "از کی این مشکل شروع شده؟",
      "قبلاً هم همچین مشکلی داشتی؟"
    ]
  },
  implication: {
    description: "سوالات درباره عواقب",
    questions: [
      "می‌دونی اگه ادامه پیدا کنه چی می‌شه؟",
      "فکر کردی اگه اعتبارت خراب بشه چی می‌شه؟",
      "اگه پرونده بره دادگاه، هزینه‌هاش چقدر می‌شه می‌دونی؟",
      "اگه حقوقت رو توقیف کنن چی؟",
      "می‌دونی ممنوع‌الخروج می‌شی؟",
      "اگه ضامنت رو پیگیری کنیم چی؟"
    ]
  },
  needPayoff: {
    description: "سوالات درباره فواید حل مشکل",
    questions: [
      "اگه الان حلش کنیم، خیالت راحت نمی‌شه؟",
      "فکر کن چقدر خوبه که این موضوع تموم بشه",
      "دوست نداری دیگه نگران این موضوع نباشی؟",
      "اگه تسویه کنی، می‌تونی دوباره از بانک وام بگیری",
      "با یه پرداخت کوچیک، همه چیز درست می‌شه"
    ]
  }
};

// ==================== CUSTOMER PROFILES & SCRIPTS ====================

export const customerProfiles = {
  avoider: {
    description: "فراری - جواب نمی‌ده، قطع می‌کنه",
    tactics: [
      "سریع به اصل موضوع برو",
      "عواقب رو واضح بگو",
      "تعهد محکم بگیر",
      "پیگیری مکرر کن"
    ],
    scripts: [
      "آقا/خانم {name}، چند بار تماس گرفتیم جواب ندادی. این آخرین فرصته قبل از ارجاع پرونده",
      "می‌دونم شاید نمی‌خوای درباره‌ش حرف بزنی، ولی فرار کردن فایده نداره",
      "هرچی دیرتر اقدام کنی، بدتر می‌شه"
    ]
  },
  hardship: {
    description: "مشکل مالی واقعی داره",
    tactics: [
      "همدردی نشون بده",
      "قسط‌بندی پیشنهاد بده",
      "مبلغ کوچک بخواه",
      "راه‌حل پیدا کن"
    ],
    scripts: [
      "درکت می‌کنم، شرایط سخته. بیا با هم یه راه‌حل پیدا کنیم",
      "می‌تونیم قسط‌بندی کنیم که فشار نیاد بهت",
      "حتی اگه الان نمی‌تونی همه‌ش رو بدی، یه مبلغ کوچیک هم خوبه"
    ]
  },
  forgetful: {
    description: "یادش رفته یا بی‌توجه",
    tactics: [
      "یادآوری کن",
      "راحت‌ترین روش پرداخت رو بگو",
      "کمک کن همین الان پرداخت کنه"
    ],
    scripts: [
      "شاید یادت رفته بود، ولی یه قسط معوق داری",
      "می‌تونی همین الان با موبایل پرداخت کنی، راهنماییت می‌کنم",
      "لینک پرداخت رو برات پیامک می‌کنم"
    ]
  },
  negotiator: {
    description: "چانه می‌زنه",
    tactics: [
      "انعطاف نشون بده ولی حد داشته باش",
      "پیشنهاد متقابل بده",
      "تعهد محکم بگیر"
    ],
    scripts: [
      "ببین، من حداکثر تخفیفی که می‌تونم بدم اینه...",
      "اگه امروز پرداخت کنی، می‌تونم جریمه‌ها رو حذف کنم",
      "این بهترین پیشنهادیه که می‌تونم بهت بدم"
    ]
  },
  angry: {
    description: "عصبانی و ناراضی",
    tactics: [
      "آروم باش و گوش بده",
      "احساساتش رو تایید کن",
      "هیچوقت با عصبانیت جواب نده",
      "راه‌حل پیشنهاد بده"
    ],
    scripts: [
      "حق داری ناراحت باشی، ولی من اینجام که کمکت کنم",
      "می‌فهمم که عصبانی هستی، بذار با هم یه راه‌حل پیدا کنیم",
      "ببخشید اگه ناراحتت کردم، هدفم کمک کردنه"
    ]
  },
  disputer: {
    description: "منکر بدهی می‌شه",
    tactics: [
      "مدارک رو آماده داشته باش",
      "جزئیات بده",
      "فرصت بررسی بده"
    ],
    scripts: [
      "بذار مبلغ و تاریخ رو دقیق بگم...",
      "رسید پرداختی داری که نشون بدی؟",
      "اگه فکر می‌کنی اشتباه شده، می‌تونی اعتراض ثبت کنی"
    ]
  }
};

// ==================== COMPREHENSIVE PERSIAN PHRASES ====================

export const persianPhrases = {
  greetings: [
    "سلام، خوبی؟",
    "سلام عزیزم، حالت چطوره؟",
    "سلام، امیدوارم خوب باشی",
    "سلام، وقتت بخیر",
    "سلام، روز بخیر"
  ],
  empathy: [
    "درکت می‌کنم، شرایط سخته",
    "کاملاً حق با توئه",
    "می‌فهمم، همه الان تحت فشارن",
    "آره، می‌دونم که آسون نیست",
    "غم تو غم منم، می‌خوام کمکت کنم",
    "می‌دونم که این موضوع استرس‌زاست",
    "هر کسی جای تو بود همین حس رو داشت"
  ],
  rapport: [
    "ببین عزیزم...",
    "راستش رو بخوای...",
    "بذار رک باهات حرف بزنم...",
    "می‌دونی چیه؟",
    "ببین چی می‌گم...",
    "یه لحظه گوش کن..."
  ],
  urgency: [
    "هرچی زودتر اقدام کنی، جریمه‌ش کمتره",
    "تا دیر نشده بهتره یه فکری بکنیم",
    "الان بهترین موقعست که درستش کنیم",
    "نذار بیشتر از این بره تو دردسر",
    "فردا دیگه این شرایط نیست",
    "هر روز که بگذره، بدتر می‌شه"
  ],
  commitment: [
    "پس می‌تونم روت حساب کنم؟",
    "قول می‌دی که پیگیری کنی؟",
    "من ثبت می‌کنم که تا [تاریخ] پرداخت می‌کنی",
    "خوبه، پس تا [تاریخ] منتظرتم",
    "دقیقاً چه روزی می‌تونی پرداخت کنی؟",
    "بگو یه تاریخ مشخص که یادداشت کنم"
  ],
  consequences: [
    "اگه پیگیری نکنی، پرونده می‌ره واحد حقوقی",
    "جریمه‌ها روز به روز بیشتر می‌شه",
    "ممکنه اعتبارت خراب بشه",
    "ضامنت رو هم پیگیری می‌کنیم",
    "ممنوع‌الخروج می‌شی",
    "حقوقت توقیف می‌شه",
    "هزینه‌های دادگاه هم اضافه می‌شه"
  ],
  solutions: [
    "اول اقساط معوقت رو تسویه کن که جریمه بیشتر نشه، بعد اقساط آینده طبق روال ادامه پیدا می‌کنه",
    "می‌تونی درخواست امهال بدی - یعنی قراردادت تمدید می‌شه و اقساط سبک‌تر می‌شه",
    "اگه بتونی کل معوقات رو یکجا بدی، می‌تونم پیگیر حذف جریمه تاخیر بشم",
    "می‌شه درخواست تجدید ساختار بدهی بدی - بدهی‌هات جمع می‌شه و قرارداد جدید می‌بندی",
    "فقط معوقات رو پرداخت کن، اقساط آینده سر موعدشون باقی می‌مونه"
  ],
  objectionHandling: {
    noMoney: [
      "می‌فهمم، ولی حتی یه مبلغ کوچیک هم خوبه",
      "ببین، می‌تونیم قسط‌بندی کنیم که راحت‌تر باشه",
      "حداقل یه چیزی بذار که حساب فعال بمونه",
      "چقدر می‌تونی بدی الان؟ هر مبلغی باشه قبوله",
      "کسی هست که بتونه کمکت کنه؟"
    ],
    notNow: [
      "باشه، ولی کی دقیقاً؟ بگو تاریخ بدم",
      "اوکی، ولی تا کی می‌تونی؟",
      "فهمیدم، یه تاریخ مشخص بده که یادداشت کنم",
      "چند روز دیگه؟ بگو دقیق",
      "آخر هفته می‌تونی؟"
    ],
    mistake: [
      "بذار چک کنم سیستم رو...",
      "رسید پرداختت رو داری؟",
      "ممکنه هنوز ثبت نشده باشه",
      "شماره پیگیری داری؟",
      "بگو کی پرداخت کردی تا پیگیری کنم"
    ],
    angry: [
      "ببخشید اگه ناراحتت کردم",
      "من فقط می‌خوام کمک کنم، عصبانی نشو",
      "آروم باش، با هم حلش می‌کنیم",
      "حق داری ناراحت باشی، ولی بیا راه‌حل پیدا کنیم",
      "من طرف توام، نه دشمنت"
    ],
    busy: [
      "باشه، کی وقت داری که زنگ بزنم؟",
      "چند دقیقه بیشتر وقتت رو نمی‌گیرم",
      "اوکی، امشب که رسیدی خونه می‌شه صحبت کنیم؟",
      "یه ساعت بعد زنگ بزنم؟"
    ],
    notMyDebt: [
      "بذار اطلاعات رو چک کنم...",
      "شماره ملی و اسمت رو بگو لطفاً",
      "شاید ضامن شدی قبلاً؟",
      "این حساب به اسم شماست"
    ]
  },
  closing: [
    "مرسی که وقت گذاشتی",
    "خوشحال شدم باهات صحبت کردم",
    "مراقب خودت باش، خداحافظ",
    "روز خوبی داشته باشی، فعلاً",
    "ممنون از همکاریت"
  ],
  followUp: [
    "فردا دوباره زنگ می‌زنم",
    "یادت نره پیگیری کنی",
    "منتظر پرداختتم",
    "لینک پرداخت رو پیامک می‌کنم"
  ]
};

// ==================== IRANIAN BANKING DEBT SOLUTIONS ====================
// نکته مهم: در سیستم بانکی ایران، اقساط آینده تسهیلات همچنان سررسید می‌شوند
// تقسیط ساده بدهی معوق کار نمی‌کند چون اقساط جدید انباشته می‌شوند

export const iranianBankingSolutions = {
  // پرداخت معوقات - اولویت اول
  payOverdueFirst: {
    name: "پرداخت اقساط معوق",
    description: "اول معوقات تسویه شود، اقساط آینده طبق قرارداد ادامه پیدا می‌کند",
    scripts: [
      "ببین، الان {overdueCount} قسط معوق داری. اگه اینا رو بدی، اقساط بعدی طبق روال ادامه پیدا می‌کنه",
      "اول این معوقات رو تسویه کن که جریمه بیشتر نشه، بعد ماه به ماه می‌پردازی",
      "فقط معوقات رو بده، بقیه اقساط سر موعد خودشون باقی می‌مونن"
    ],
    whenToUse: "وقتی مشتری توان پرداخت معوقات را دارد"
  },
  
  // امهال تسهیلات
  amhal: {
    name: "امهال تسهیلات",
    description: "تمدید قرارداد و تعیین اقساط جدید سبک‌تر",
    scripts: [
      "می‌تونی درخواست امهال بدی. یعنی قراردادت تمدید می‌شه و اقساطت سبک‌تر می‌شه",
      "با امهال، مدت وام افزایش پیدا می‌کنه و فشار ماهانه کمتر می‌شه",
      "برای امهال باید بیای شعبه و درخواست بدی، ولی اول یه مبلغی باید پرداخت کنی"
    ],
    requirements: [
      "مراجعه به شعبه",
      "پرداخت حداقل ۲۰٪ معوقات",
      "تکمیل فرم درخواست امهال",
      "بررسی و تایید کمیته اعتباری"
    ],
    whenToUse: "وقتی مشتری مشکل مالی موقتی دارد و نیاز به اقساط سبک‌تر دارد"
  },
  
  // تجدید ساختار بدهی
  restructure: {
    name: "تجدید ساختار بدهی",
    description: "بستن قرارداد جدید با شرایط متفاوت",
    scripts: [
      "می‌شه درخواست تجدید ساختار بدی. بدهی‌هات جمع می‌شه و یه قرارداد جدید می‌بندی",
      "با تجدید ساختار، کل بدهیت یکی می‌شه و اقساط جدید تعیین می‌شه",
      "این راه‌حل برای کسایی که چند تا وام دارن خوبه"
    ],
    requirements: [
      "ارائه مدارک مالی",
      "پرداخت پیش‌پرداخت",
      "وثیقه جدید یا تکمیل وثیقه قبلی",
      "تایید کمیته اعتباری بانک"
    ],
    whenToUse: "وقتی مشتری چند تسهیلات معوق دارد"
  },
  
  // تسویه یکجا با تخفیف
  lumpSumDiscount: {
    name: "تسویه یکجا با تخفیف جریمه",
    description: "پرداخت کل بدهی یکجا و حذف یا کاهش جریمه‌ها",
    scripts: [
      "اگه بتونی همه‌ش رو یکجا بدی، می‌تونم پیگیر حذف جریمه تاخیر بشم",
      "با تسویه یکجا، جریمه‌ها قابل بخشش هستن",
      "اگه کسی هست که کمکت کنه یکجا تسویه کنی، بهترین گزینه‌ست"
    ],
    benefits: [
      "حذف جریمه تاخیر",
      "خروج از لیست بدهکاران بانکی",
      "بازگشت اعتبار",
      "امکان دریافت تسهیلات جدید"
    ],
    whenToUse: "وقتی مشتری یا خانواده‌اش توان تسویه یکجا دارند"
  },
  
  // پرداخت حداقلی برای جلوگیری از تشدید
  minimumPayment: {
    name: "پرداخت حداقلی",
    description: "پرداخت مبلغ کوچک برای نشان دادن حسن نیت",
    scripts: [
      "حداقل یه مبلغی بذار که نشون بده پیگیری. این کمک می‌کنه پرونده‌ات بره واحد حقوقی",
      "هر مبلغی که بتونی الان بدی، کمک می‌کنه که جریمه‌ها رو کنترل کنیم",
      "یه پرداخت کوچیک نشون‌دهنده حسن نیته و می‌تونه از اقدام قانونی جلوگیری کنه"
    ],
    whenToUse: "وقتی مشتری واقعاً توان مالی ندارد اما می‌خواهد از تشدید جلوگیری کند"
  },
  
  // هشدار عواقب
  consequences: {
    name: "عواقب عدم پرداخت",
    description: "توضیح پیامدهای قانونی و اعتباری",
    scripts: [
      "اگه پیگیری نشه، پرونده می‌ره واحد حقوقی و هزینه‌های دادگاه اضافه می‌شه",
      "با ادامه این وضعیت، ممنوع‌الخروج می‌شی و حقوقت توقیف می‌شه",
      "ضامنت هم پیگیری می‌شه و اعتبار هر دوتون خراب می‌شه"
    ],
    timeline: [
      "۳۰ روز معوق: ورود به لیست بدحسابان",
      "۹۰ روز معوق: ارسال اخطار رسمی",
      "۱۸۰ روز معوق: ارجاع به واحد حقوقی",
      "بعد از حکم دادگاه: توقیف اموال و حقوق"
    ],
    whenToUse: "وقتی مشتری همکاری نمی‌کند یا سابقه فراری بودن دارد"
  }
};

// ==================== CONVERSATION STATE MACHINE (Based on Pseudo-code) ====================

export type ConversationStage = 
  | "greeting" 
  | "identity_confirm" 
  | "rapport_building" 
  | "problem_statement" 
  | "negotiation" 
  | "commitment" 
  | "closing";

// Enhanced emotion states
export type EmotionState = "NEUTRAL" | "ANGRY" | "ANXIOUS" | "COOPERATIVE" | "DEFENSIVE";

// Intent detection
export type IntentState = "UNKNOWN" | "PROMISE_PAYMENT" | "AVOIDANCE" | "NO_TIME" | "REFUSAL" | "QUESTION" | "AGREEMENT" | "GREETING" | "GOODBYE" | "HARDSHIP" | "NEGOTIATION" | "WRONG_PERSON";

// Commitment tracking
export interface CommitmentState {
  hasCommitment: boolean;
  date: string | null;
  amount: string | null;
  isVague: boolean;
  confirmed: boolean;
}

export interface ConversationState {
  stage: ConversationStage;
  customerMood: "positive" | "neutral" | "negative" | "angry";
  customerProfile: keyof typeof customerProfiles | null;
  hasConfirmedIdentity: boolean;
  hasStatedProblem: boolean;
  paymentCommitment: string | null;
  objectionCount: number;
  turnsInStage: number;
}

// Advanced session state (based on pseudo-code)
export interface ConversationSession {
  emotionState: EmotionState;
  intentState: IntentState;
  trustLevel: number; // 0-1 scale
  commitment: CommitmentState;
  turnCount: number;
}

// Initialize new session
export function initSession(): ConversationSession {
  return {
    emotionState: "NEUTRAL",
    intentState: "UNKNOWN",
    trustLevel: 0.5,
    commitment: {
      hasCommitment: false,
      date: null,
      amount: null,
      isVague: true,
      confirmed: false
    },
    turnCount: 0
  };
}

// ==================== EMOTION DETECTION ====================

export function detectEmotion(text: string): EmotionState {
  const lowerText = text.toLowerCase().replace(/\u200c/g, '');
  
  const angryPatterns = [
    'عصبانی', 'اذیت', 'زنگ نزن', 'ولم کن', 'نمیخوام', 'قطع میکنم', 
    'مزاحم', 'بس کن', 'خفه', 'گمشو', 'چرا همش زنگ میزنید', 'خسته شدم',
    'برو گمشو', 'ول کن', 'دیگه بسه', 'دست از سرم بردار', 'حوصلتو ندارم',
    'چرا اذیت میکنی', 'میکشمت', 'لعنتی', 'عوضی', 'احمق', 'بیشعور',
    'کثافت', 'آشغال', 'نمیخوام حرف بزنم', 'تماس نگیر', 'دیگه زنگ نزن',
    'برو پی کارت', 'اه', 'اوف', 'حالم بد شد', 'چقدر سر میبرین'
  ];
  
  const anxiousPatterns = [
    'نگران', 'میترسم', 'چی میشه', 'چیکار کنم', 'کمک', 'وای',
    'نمیدونم چیکار کنم', 'آخه', 'مشکل دارم', 'گیر کردم', 'بدبخت شدم',
    'چجوری', 'سخته', 'اوضاع بده', 'تو رو خدا', 'خدایا',
    'بچهام گرسنهان', 'نمیتونم زندگی کنم', 'بیمارم', 'مریضم',
    'کار ندارم', 'بیکار شدم', 'اخراج شدم', 'ورشکست شدم', 'خرج دارم',
    'دارو میخورم', 'عمل کردم', 'بیمارستانم', 'قسط خونه', 'اجاره',
    'حقوق نگرفتم', 'معطل شدم', 'نمیرسم', 'فشار زیاده'
  ];
  
  const cooperativePatterns = [
    'باشه', 'حتما', 'چشم', 'قبول', 'میکنم', 'پرداخت میکنم',
    'اوکی', 'بله', 'آره', 'میدم', 'حله', 'درسته', 'واریز میکنم',
    'میریزم', 'قول میدم', 'تعهد میدم', 'انجام میدم', 'حساب میکنم',
    'میام شعبه', 'پیگیری میکنم', 'فردا میدم', 'تا آخر هفته', 'باشه میدم',
    'خوب میدم', 'چقدر بدم', 'کی بدم', 'کجا واریز کنم', 'شماره حساب'
  ];
  
  const defensivePatterns = [
    'اشتباه', 'پرداخت کردم', 'من بدهکار نیستم', 'این مال من نیست',
    'چک کن', 'اشتباه گرفتی', 'نه اصلا', 'من قبلا دادم', 'رسید دارم',
    'فیش واریز دارم', 'حساب شده', 'تسویه کردم', 'بررسی کنید',
    'سیستم اشتباه میزنه', 'درست نیست', 'من بی تقصیرم', 'ربطی نداره'
  ];
  
  let angryScore = 0, anxiousScore = 0, cooperativeScore = 0, defensiveScore = 0;
  
  for (const p of angryPatterns) { if (lowerText.includes(p)) angryScore++; }
  for (const p of anxiousPatterns) { if (lowerText.includes(p)) anxiousScore++; }
  for (const p of cooperativePatterns) { if (lowerText.includes(p)) cooperativeScore++; }
  for (const p of defensivePatterns) { if (lowerText.includes(p)) defensiveScore++; }
  
  const maxScore = Math.max(angryScore, anxiousScore, cooperativeScore, defensiveScore);
  if (maxScore === 0) return "NEUTRAL";
  
  // Priority order for tie-breaking: COOPERATIVE > ANGRY > DEFENSIVE > ANXIOUS
  // When scores are equal or within 1 point, use priority order
  const prioritized: Array<{ state: EmotionState; score: number }> = [
    { state: "COOPERATIVE", score: cooperativeScore },
    { state: "ANGRY", score: angryScore },
    { state: "DEFENSIVE", score: defensiveScore },
    { state: "ANXIOUS", score: anxiousScore },
  ];
  
  for (const { state, score } of prioritized) {
    if (score === maxScore || (score > 0 && maxScore - score <= 1)) {
      return state;
    }
  }
  
  return "NEUTRAL";
}

// ==================== INTENT DETECTION ====================

export function detectIntent(text: string): IntentState {
  const lowerText = text.toLowerCase().replace(/\u200c/g, '');
  
  const promisePatterns = [
    'میدم', 'پرداخت میکنم', 'واریز میکنم', 'میذارم', 'تا فردا',
    'تا هفته', 'تا آخر', 'قول میدم', 'حتما', 'انجام میدم',
    'میریزم', 'پسفردا', 'این هفته', 'آخر ماه', 'تعهد میدم',
    'حساب میکنم', 'میام شعبه', 'پیگیری میکنم', 'باشه میدم',
    'چقدر بدم', 'کی بدم', 'کجا واریز', 'شماره حساب', 'شماره کارت',
    'الان میدم', 'همین الان', 'میرم بانک', 'امشب واریز', 'فردا صبح',
    'میدونم چیکار کنم', 'میدونم چکار کنم', 'میدونم چیکار باید بکنم',
    'خودم میدونم', 'حلش میکنم', 'درستش میکنم', 'ردیفش میکنم',
    'ترتیبش رو میدم', 'رسیدگی میکنم', 'اقدام میکنم'
  ];
  
  const noTimePatterns = [
    'وقت ندارم', 'الان وقت ندارم', 'الان نمیتونم صحبت کنم', 'سرم شلوغه',
    'کار دارم', 'بیرونم', 'تو جلسهام', 'رانندگی میکنم', 'الان نمیشه',
    'بعدا زنگ بزن', 'باز زنگ بزن', 'وقتم تنگه', 'عجله دارم',
    'الان نمیتونم', 'دارم میرم', 'سر کارم', 'تو ماشینم', 'مهمون دارم',
    'وقت نیست', 'الان وقتش نیست', 'باید برم', 'دیرم شده'
  ];
  
  const avoidancePatterns = [
    'بعدا', 'فعلا نه',
    'نمیدونم', 'باشه بعدا', 'حالا نه',
    'باید فکر کنم', 'شاید', 'ایشالا', 'یه روز', 'یه وقتی',
    'باید مشورت کنم', 'باید با خانمم', 'باید با شوهرم', 'باید ببینم',
    'حالا ببینیم', 'بزار ببینم', 'نمیدونم والا', 'چه بگم', 'هیچی',
    'ول کن بابا', 'بیخیال', 'حالا درست میشه', 'خدا بزرگه'
  ];
  
  const refusalPatterns = [
    'نمیدم', 'نمیتونم', 'اصلا', 'امکان نداره', 'نمیشه',
    'پول ندارم', 'ندارم', 'هیچی ندارم', 'نمیخوام', 'محاله',
    'هیچ وقت', 'هرگز', 'غیر ممکنه', 'نمیتونم بدم', 'پولی ندارم',
    'از کجا بیارم', 'هیچ جوره نمیشه', 'نه اصلا نمیدم',
    'نمیخوام بدم', 'نمیتونم پرداخت کنم', 'دستم تنگه', 'خالی خالیم'
  ];
  
  const questionPatterns = [
    'چرا', 'چقدر', 'چطور', 'چجوری', 'کدوم', 'آیا',
    '؟', 'چه خبر', 'چی شده', 'یعنی چی', 'منظورت چیه', 'توضیح بده',
    'چه جوری میشه', 'چکار باید بکنم', 'راهی هست', 'امکانش هست'
  ];
  
  const wrongPersonExactPatterns = [
    'من کس دیگه ای هستم', 'من کس دیگهای هستم', 'من شخص دیگهای هستم',
    'اشتباه گرفتی', 'اشتباه گرفتین', 'من اون نیستم', 'من این شخص نیستم',
    'این شماره مال من نیست', 'من فلانی نیستم', 'شماره اشتباهه',
    'اشتباه زنگ زدین', 'اشتباهی زنگ زدین', 'من نیستم', 'شخص دیگه',
    'نفر دیگه', 'کسی دیگه', 'شما اشتباه زنگ زدین', 'با من کاری ندارین',
    'مال من نیست', 'شماره قبلیه', 'صاحب قبلی',
    'من تازه این شماره رو گرفتم', 'سیم کارت رو تازه خریدم',
    'من این آدم نیستم', 'من این شخص رو نمیشناسم', 'نمیشناسمش'
  ];
  
  const wrongPersonRegex = /من\s+(آقای|خانم)?\s*\S+\s*نیستم|من\s+\S+\s+هستم\s+نه\s+\S+|نیستم.*هستم|من\s+اون\s+آدم\s+نیستم/i;
  
  if (wrongPersonExactPatterns.some(p => lowerText.includes(p))) return "WRONG_PERSON";
  if (wrongPersonRegex.test(lowerText)) return "WRONG_PERSON";
  
  const greetingPatterns = ['سلام', 'صبح بخیر', 'عصر بخیر', 'درود'];
  const goodbyePatterns = ['خداحافظ', 'فعلا', 'بای', 'مرسی خداحافظ'];
  
  const agreementPatterns = ['بله', 'آره', 'باشه', 'اوکی', 'خوب', 'درسته', 'قبول', 'موافقم'];
  
  const negotiationPatterns = [
    'تقسیط', 'قسط بندی', 'تخفیف', 'کمتر', 'امهال', 'مهلت',
    'میشه کمتر بدم', 'بخشش جریمه', 'چند قسط', 'اگه بشه',
    'میتونی تخفیف بدی', 'اگه تخفیف بدین', 'نصفشو الان'
  ];
  
  const hardshipPatterns = [
    'مریضم', 'بیمارم', 'عمل کردم', 'بیمارستان', 'سرطان', 'تصادف',
    'بیکار شدم', 'اخراج شدم', 'ورشکست', 'زلزله', 'سیل', 'آتش',
    'طلاق', 'فوت', 'مرده', 'معلول', 'ازکارافتاده'
  ];
  
  if (goodbyePatterns.some(p => lowerText.includes(p))) return "GOODBYE";
  if (greetingPatterns.some(p => lowerText.includes(p)) && lowerText.length < 30) return "GREETING";
  if (promisePatterns.some(p => lowerText.includes(p))) return "PROMISE_PAYMENT";
  
  // Check for hardship - this is different from refusal
  const hasHardship = hardshipPatterns.some(p => lowerText.includes(p));
  const hasRefusal = refusalPatterns.some(p => lowerText.includes(p));
  const hasNegotiation = negotiationPatterns.some(p => lowerText.includes(p));
  
  if (hasNegotiation) return "NEGOTIATION";
  if (hasHardship) return "HARDSHIP";
  if (hasRefusal) return "REFUSAL";
  if (noTimePatterns.some(p => lowerText.includes(p))) return "NO_TIME";
  if (avoidancePatterns.some(p => lowerText.includes(p))) return "AVOIDANCE";
  if (questionPatterns.some(p => lowerText.includes(p))) return "QUESTION";
  if (agreementPatterns.some(p => lowerText.includes(p))) return "AGREEMENT";
  
  // Short non-specific responses like "خوب" or "بله" alone
  if (lowerText.trim().length < 10) return "AGREEMENT";
  
  return "UNKNOWN";
}

// ==================== TRUST LEVEL UPDATE ====================

export function updateTrustLevel(
  currentTrust: number, 
  text: string, 
  emotion: EmotionState
): number {
  let trust = currentTrust;
  
  // Emotion-based adjustments
  switch (emotion) {
    case "COOPERATIVE": trust += 0.15; break;
    case "ANGRY": trust -= 0.2; break;
    case "DEFENSIVE": trust -= 0.1; break;
    case "ANXIOUS": trust -= 0.05; break;
  }
  
  // Specific phrase adjustments
  const lowerText = text.toLowerCase();
  if (lowerText.includes('قول می‌دم')) trust += 0.1;
  if (lowerText.includes('حتما')) trust += 0.1;
  if (lowerText.includes('دروغ') || lowerText.includes('اشتباه')) trust -= 0.1;
  
  // Clamp between 0 and 1
  return Math.max(0, Math.min(1, trust));
}

// ==================== COMMITMENT EXTRACTION ====================

export function extractCommitment(text: string): CommitmentState {
  const commitment: CommitmentState = {
    hasCommitment: false,
    date: null,
    amount: null,
    isVague: true,
    confirmed: false
  };
  
  const lowerText = text.toLowerCase();
  
  // Check for promise indicators
  const promiseIndicators = ['می‌دم', 'پرداخت می‌کنم', 'واریز می‌کنم', 'می‌ذارم', 'می‌ریزم'];
  if (promiseIndicators.some(p => lowerText.includes(p))) {
    commitment.hasCommitment = true;
  }
  
  // Extract date
  const datePatterns = [
    { pattern: /فردا/, value: 'فردا' },
    { pattern: /پس‌?فردا/, value: 'پس‌فردا' },
    { pattern: /آخر\s*هفته/, value: 'آخر هفته' },
    { pattern: /آخر\s*ماه/, value: 'آخر ماه' },
    { pattern: /اول\s*ماه/, value: 'اول ماه' },
    { pattern: /هفته\s*(آینده|دیگه|بعد)/, value: 'هفته آینده' },
    { pattern: /(شنبه|یکشنبه|دوشنبه|سه‌?شنبه|چهارشنبه|پنج‌?شنبه|جمعه)/, value: null },
    { pattern: /(\d{1,2})\s*(روز|هفته)/, value: null },
  ];
  
  for (const { pattern, value } of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      commitment.date = value || match[0];
      break;
    }
  }
  
  // Extract amount (Persian or Arabic numerals)
  const amountPatterns = [
    /(\d+[\d,]*)\s*(تومان|تومن|میلیون|هزار)/,
    /([\u06F0-\u06F9]+[\u06F0-\u06F9,]*)\s*(تومان|تومن|میلیون|هزار)/,
    /(یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده)\s*(میلیون|هزار)/,
    /نصف/,
    /همه‌?ش/,
  ];
  
  for (const pattern of amountPatterns) {
    const match = text.match(pattern);
    if (match) {
      commitment.amount = match[0];
      break;
    }
  }
  
  // Determine if vague
  if (commitment.date && commitment.amount) {
    commitment.isVague = false;
  } else if (commitment.hasCommitment && !commitment.date && !commitment.amount) {
    commitment.isVague = true;
  }
  
  return commitment;
}

// ==================== BACKCHANNEL (فیلر) ====================

const backchannelPhrases = [
  "بله",
  "متوجه‌ام", 
  "درست می‌فرمایید",
  "آره",
  "می‌فهمم",
  "بله، بفرمایید"
];

export function getBackchannel(): string | null {
  // 40% chance to insert backchannel (natural, not every time)
  if (Math.random() < 0.4) {
    return backchannelPhrases[Math.floor(Math.random() * backchannelPhrases.length)];
  }
  return null;
}

// ==================== PAUSE RECOMMENDATION ====================

export function getHumanPauseMs(): number {
  // Return random pause between 300-900ms for natural feel
  return Math.floor(Math.random() * 600) + 300;
}

// ==================== EMOTION-BASED RESPONSE STRATEGY ====================

export interface ResponseStrategy {
  prefix: string | null;
  tone: "soft" | "normal" | "empathetic" | "firm";
  speedHint: "slower" | "normal" | "faster";
  suggestedResponse: string | null;
  pauseMs: number;
  emotionTag?: string;
}

export function getResponseStrategy(
  emotion: EmotionState,
  intent: IntentState,
  commitment: CommitmentState,
  activeTone?: "friendly" | "empathetic" | "firm" | "legal_warning"
): ResponseStrategy {
  const pauseMs = getHumanPauseMs();
  
  // === PRIORITY 1: EMOTIONAL STATES (handle emotions before intent) ===
  
  if (emotion === "ANGRY") {
    // Voss Tactical Empathy: Mirror → Label → Pause → Redirect
    if (activeTone === "legal_warning" || activeTone === "firm") {
      return {
        prefix: null,
        tone: "firm",
        speedHint: "slower",
        suggestedResponse: "متوجه ناراحتیتون هستم. ولی این یه مسئله قانونیه و هر روز تأخیر ضررش بیشتر می‌شه. بیاید همین الان یه راه‌حل عملی پیدا کنیم.",
        pauseMs: pauseMs + 400,
        emotionTag: "firm"
      };
    }
    return {
      prefix: null,
      tone: "soft",
      speedHint: "slower",
      suggestedResponse: "حق با شماست که ناراحتید. من اینجام که با هم یه راه‌حل پیدا کنیم، نه اینکه فشار بیارم.",
      pauseMs: pauseMs + 300,
      emotionTag: "empathy"
    };
  }
  
  if (emotion === "ANXIOUS") {
    return {
      prefix: getBackchannel(),
      tone: "empathetic",
      speedHint: "slower",
      suggestedResponse: "نگران نباشید، این قابل حل شدنه. بذارید آروم با هم بررسیش کنیم.",
      pauseMs: pauseMs + 200,
      emotionTag: "empathy"
    };
  }
  
  if (emotion === "DEFENSIVE") {
    // Acknowledge → Verify → Redirect
    return {
      prefix: "بله، حتماً بررسی می‌کنیم.",
      tone: "normal",
      speedHint: "normal",
      suggestedResponse: "اگه پرداختی انجام شده باشه تو سیستم ثبت شده. طبق اطلاعات فعلی مبلغی باقی مونده. می‌تونید شماره پیگیری یا تاریخ پرداختتون رو بگید تا چک کنم؟",
      pauseMs: pauseMs + 100,
      emotionTag: "neutral"
    };
  }
  
  // === PRIORITY 2: POSITIVE INTENTS (capture commitments quickly) ===
  
  if (intent === "PROMISE_PAYMENT") {
    if (commitment.isVague) {
      // Anchoring: pin down specifics before customer changes mind
      return {
        prefix: null,
        tone: "normal",
        speedHint: "normal",
        suggestedResponse: "عالیه، ممنون. فقط دقیق بگید: چه مبلغی و چه تاریخی مد نظرتونه؟ که بتونم تو سیستم ثبتش کنم.",
        pauseMs,
        emotionTag: "warm"
      };
    } else {
      // Lock-in: summarize and confirm
      return {
        prefix: null,
        tone: "normal",
        speedHint: "normal",
        suggestedResponse: `خب جمع‌بندی می‌کنم: ${commitment.date ? `تا ${commitment.date}` : ''} ${commitment.amount ? `مبلغ ${commitment.amount}` : ''} پرداخت می‌کنید، درسته؟ ثبتش می‌کنم.`,
        pauseMs,
        emotionTag: "warm"
      };
    }
  }

  if (intent === "AGREEMENT") {
    return {
      prefix: null,
      tone: "normal",
      speedHint: "normal",
      suggestedResponse: "عالیه. خب بیاید مبلغ و تاریخ دقیقش رو مشخص کنیم. چقدر و تا کِی می‌تونید پرداخت کنید؟",
      pauseMs,
      emotionTag: "warm"
    };
  }

  if (intent === "NEGOTIATION") {
    // Door-in-the-face: start high, negotiate down
    return {
      prefix: null,
      tone: "normal",
      speedHint: "normal",
      suggestedResponse: "بله حتماً. بهترین حالت اینه که کل بدهی یکجا تسویه بشه. ولی اگه نمی‌شه، بگید چه مبلغی و چند قسط مد نظرتونه تا بررسی کنم.",
      pauseMs,
      emotionTag: "warm"
    };
  }

  // === PRIORITY 3: RESISTANCE INTENTS (escalation ladder) ===
  
  if (intent === "NO_TIME") {
    // Time Scarcity + Loss Aversion: short call + increasing penalties
    if (activeTone === "firm" || activeTone === "legal_warning") {
      return {
        prefix: null,
        tone: "firm",
        speedHint: "normal",
        suggestedResponse: "فقط ۲ دقیقه وقتتون رو می‌گیره. ولی اگه الان حلش نکنیم، جریمه تأخیر هر روز بیشتر می‌شه و شرایط سخت‌تر می‌شه.",
        pauseMs: pauseMs + 100,
        emotionTag: "firm"
      };
    }
    return {
      prefix: null,
      tone: "normal",
      speedHint: "normal",
      suggestedResponse: "درک می‌کنم سرتون شلوغه. فقط ۲ دقیقه وقتتون رو می‌گیره. هر روز تأخیر جریمه اضافه می‌شه و ضرر مالیش بیشتر می‌شه. بذارید سریع حلش کنیم.",
      pauseMs,
      emotionTag: "neutral"
    };
  }
  
  if (intent === "AVOIDANCE") {
    // Progressive urgency: cost of delay
    if (activeTone === "firm" || activeTone === "legal_warning") {
      return {
        prefix: null,
        tone: "firm",
        speedHint: "normal",
        suggestedResponse: "هر روز تأخیر جریمه اضافه می‌شه. الان بهترین فرصته. یه تاریخ مشخص بگید.",
        pauseMs: pauseMs + 100,
        emotionTag: "firm"
      };
    }
    return {
      prefix: null,
      tone: "normal",
      speedHint: "normal",
      suggestedResponse: "ببینید، هر روز که بگذره هزینه بیشتر می‌شه. بیاید همین الان یه تاریخ مشخص بذاریم که خیالتون راحت بشه.",
      pauseMs,
      emotionTag: "neutral"
    };
  }
  
  if (intent === "REFUSAL") {
    // Graduated response based on tone
    if (activeTone === "legal_warning") {
      return {
        prefix: null,
        tone: "firm",
        speedHint: "slower",
        suggestedResponse: "متوجه‌ام. ولی عدم پرداخت عواقب قانونی داره: مسدودی حساب، گزارش به مراجع قضایی، هزینه‌های اجرایی. پیشنهاد می‌کنم حداقل یه مبلغ اولیه پرداخت کنید.",
        pauseMs: pauseMs + 400,
        emotionTag: "warning"
      };
    }
    if (activeTone === "firm") {
      return {
        prefix: null,
        tone: "firm",
        speedHint: "slower",
        suggestedResponse: "باشه. فقط بدونید اگه پرداخت انجام نشه، پرونده وارد مرحله بعد می‌شه. ترجیحم اینه قبلش حلش کنیم.",
        pauseMs: pauseMs + 300,
        emotionTag: "firm"
      };
    }
    // Soft refusal handling: empathy + minimum viable payment
    return {
      prefix: null,
      tone: "empathetic",
      speedHint: "slower",
      suggestedResponse: "می‌فهمم شرایطتون سخته. ولی حتی یه مبلغ کوچیک هم جلوی عوارض بیشتر رو می‌گیره. مثلاً اگه بتونید ۱۰ درصدش رو الان بدید، وضعیت پرونده‌تون بهتر می‌شه.",
      pauseMs: pauseMs + 200,
      emotionTag: "empathy"
    };
  }
  
  if (intent === "HARDSHIP") {
    // Genuine empathy + practical solutions
    return {
      prefix: getBackchannel(),
      tone: "empathetic",
      speedHint: "slower",
      suggestedResponse: "می‌فهمم، شرایط سخته. ولی حتی ماهی ۵۰۰ هزار تومن هم قبوله. یا می‌تونی درخواست امهال بدی که اقساطت سبک‌تر بشه.",
      pauseMs: pauseMs + 200,
      emotionTag: "empathy"
    };
  }

  // === PRIORITY 4: INFORMATIONAL INTENTS ===
  
  if (intent === "QUESTION") {
    return {
      prefix: null,
      tone: "normal",
      speedHint: "normal",
      suggestedResponse: null,
      pauseMs,
      emotionTag: "neutral"
    };
  }
  
  if (intent === "GOODBYE") {
    // Try to get commitment before closing
    return {
      prefix: null,
      tone: "normal",
      speedHint: "normal",
      suggestedResponse: "قبل از خداحافظی، می‌خوام مطمئن بشم یه تاریخ مشخص برای پرداخت داریم. کِی می‌تونید پرداخت کنید؟",
      pauseMs,
      emotionTag: "neutral"
    };
  }

  // === DEFAULT: Neutral / Unknown ===
  return {
    prefix: getBackchannel(),
    tone: "normal",
    speedHint: "normal",
    suggestedResponse: null,
    pauseMs,
    emotionTag: "neutral"
  };
}

// ==================== SUMMARIZE AND CLOSE ====================

export function summarizeAndClose(commitment: CommitmentState, customerName: string): string {
  if (commitment.date && commitment.amount) {
    return `پس جمع‌بندی کنیم... شما فرمودید تا ${commitment.date} مبلغ ${commitment.amount} پرداخت می‌کنید، درسته؟ ممنون از وقتی که گذاشتید، روز خوبی داشته باشید.`;
  } else if (commitment.hasCommitment) {
    return `ممنون که همکاری کردید ${customerName}. منتظر پرداختتون هستم. روز خوبی داشته باشید.`;
  }
  return `ممنون از وقتی که گذاشتید ${customerName}. اگه سوالی داشتید در خدمتم. خداحافظ.`;
}

// ==================== ANALYSIS FUNCTIONS ====================

export function analyzeMood(response: string): "positive" | "neutral" | "negative" | "angry" {
  const positiveWords = ["خوب", "بله", "آره", "باشه", "حتما", "چشم", "می‌کنم", "پرداخت می‌کنم", "قبول", "اوکی"];
  const negativeWords = ["نه", "نمی‌تونم", "ندارم", "مشکل", "سخت", "الان نه", "بعداً", "نمی‌شه"];
  const angryWords = ["عصبانی", "اذیت", "زنگ نزن", "ولم کن", "نمی‌خوام", "قطع می‌کنم", "مزاحم", "بس کن", "خفه"];
  
  const lowerResponse = response.toLowerCase();
  
  if (angryWords.some(w => lowerResponse.includes(w))) return "angry";
  if (negativeWords.some(w => lowerResponse.includes(w))) return "negative";
  if (positiveWords.some(w => lowerResponse.includes(w))) return "positive";
  return "neutral";
}

export function detectCustomerProfile(response: string, history: string[]): keyof typeof customerProfiles | null {
  const lowerResponse = response.toLowerCase();
  const fullHistory = history.join(' ').toLowerCase();
  
  // Angry - hostile, wants to end call
  if (lowerResponse.includes('عصبانی') || lowerResponse.includes('ولم کن') || lowerResponse.includes('زنگ نزن') || 
      lowerResponse.includes('مزاحم') || lowerResponse.includes('خفه') || lowerResponse.includes('گمشو')) {
    return 'angry';
  }
  
  // Avoider - dodges questions, gives excuses, hangs up, short answers
  const avoiderPatterns = ['بعداً', 'الان نمی‌شه', 'الان وقت ندارم', 'باز زنگ بزن', 'فعلاً نه', 'نمی‌دونم', 
    'باشه بعداً', 'حالا نه', 'سرم شلوغه', 'قطع می‌کنم', 'کار دارم'];
  if (avoiderPatterns.some(p => lowerResponse.includes(p))) {
    return 'avoider';
  }
  // Also detect avoider from short/evasive responses in history
  const userResponses = history.filter((_, i) => i % 2 === 0); // Assuming alternating user/agent
  const shortResponseCount = userResponses.filter(r => r.length < 15).length;
  if (shortResponseCount >= 3 && history.length >= 6) {
    return 'avoider';
  }
  
  // Disputer - denies debt or claims mistake
  if (lowerResponse.includes('اشتباه') || lowerResponse.includes('پرداخت کردم') || lowerResponse.includes('منکر') ||
      lowerResponse.includes('من بدهکار نیستم') || lowerResponse.includes('این مال من نیست')) {
    return 'disputer';
  }
  
  // Hardship - genuine financial difficulty
  if (lowerResponse.includes('ندارم') || lowerResponse.includes('بیکار') || lowerResponse.includes('مشکل مالی') ||
      lowerResponse.includes('اخراج شدم') || lowerResponse.includes('درآمد ندارم') || lowerResponse.includes('پول ندارم')) {
    return 'hardship';
  }
  
  // Negotiator - wants to bargain
  if (lowerResponse.includes('چانه') || lowerResponse.includes('تخفیف') || lowerResponse.includes('کمتر') ||
      lowerResponse.includes('می‌شه کم کنی') || lowerResponse.includes('نصفش') || lowerResponse.includes('قسط')) {
    return 'negotiator';
  }
  
  // Forgetful - forgot about the debt
  if (lowerResponse.includes('یادم رفت') || lowerResponse.includes('یادم نبود') || lowerResponse.includes('خبر نداشتم') ||
      lowerResponse.includes('نمی‌دونستم')) {
    return 'forgetful';
  }
  
  return null;
}

export function extractPaymentDate(response: string): string | null {
  const datePatterns = [
    /تا\s*(فردا|پس‌فردا|پسفردا|هفته\s*آینده|آخر\s*هفته|آخر\s*ماه|اول\s*ماه)/,
    /(\d{1,2})\s*(روز|هفته|ماه)\s*(دیگه|بعد)?/,
    /(شنبه|یکشنبه|دوشنبه|سه‌شنبه|چهارشنبه|پنجشنبه|جمعه)/,
    /(فردا|امشب|امروز)/,
  ];
  
  for (const pattern of datePatterns) {
    const match = response.match(pattern);
    if (match) return match[0];
  }
  return null;
}

export function detectGoodbyeIntent(message: string): boolean {
  const goodbyePhrases = [
    'خداحافظ', 'خدانگهدار', 'فعلا', 'بعدا', 'خدافظ',
    'بای', 'بای بای', 'مرسی', 'ممنون', 'تمام شد',
    'دیگه حرفی ندارم', 'کاری نداری', 'روز خوب'
  ];
  const lowered = message.toLowerCase();
  return goodbyePhrases.some(phrase => lowered.includes(phrase));
}

export function detectHangupIntent(message: string): boolean {
  const hangupPhrases = [
    'قطع', 'قطع می‌کنم', 'قطع کن', 'نمی‌خوام حرف بزنم',
    'ولم کن', 'مزاحم نشو', 'زنگ نزن', 'دیگه زنگ نزن',
    'گوشی رو قطع', 'بس کن'
  ];
  const lowered = message.toLowerCase();
  return hangupPhrases.some(phrase => lowered.includes(phrase));
}

export function detectIdentityQuestion(message: string): boolean {
  // Detect genuine "who are you?" questions directed at the agent
  // Relaxed to handle spoken Persian (often without question marks)
  const identityPatterns = [
    // "شما کی هستین/هستید" - Who are you? (شما + کی هستین at end of message or before punctuation)
    /شما[\s\u200c]*کی[\s\u200c]*(هستین|هستید|هستی)[\s\u200c]*[؟?]?[\s]*$/i,
    // "کی هستی/هستید" at end of message (common spoken pattern)
    /کی[\s\u200c]*(هستی|هستید|هستین)[\s\u200c]*[؟?]?[\s]*$/i,
    // "اسمت/اسمتون چیه" - What's your name?
    /اسم(ت|تون|شما)[\s\u200c]*چی(ه|ست)?[\s\u200c]*[؟?]?[\s]*$/i,
    // "خودتو معرفی کن" - Introduce yourself (explicit request)
    /خود(ت|تون|شما)[\s\u200c]*(رو[\s\u200c]*)?معرفی[\s\u200c]*(کن|کنید|بده)/i,
    // "چه کسی هستی/هستید" - Who are you? (formal)
    /چه[\s\u200c]*کسی[\s\u200c]*(هستی|هستید|هستین)[\s\u200c]*[؟?]?[\s]*$/i,
    // "شما از کجا زنگ میزنی/تماس گرفتید" - Where are you calling from? (at end)
    /شما[\s\u200c]*از[\s\u200c]*کجا[\s\u200c]*(زنگ|تماس)[^\n]*[؟?]?[\s]*$/i,
    // "چرا زنگ زدین/تماس گرفتین" at end (directed at agent)
    /چرا[\s\u200c]*(زنگ[\s\u200c]*زدی(ن|د)|تماس[\s\u200c]*گرفت(ین|ید))[\s\u200c]*[؟?]?[\s]*$/i,
    // "بابت چی زنگ زدین" - Why did you call? (at end)
    /بابت[\s\u200c]*چی[\s\u200c]*(زنگ[\s\u200c]*زدی(ن|د)|تماس[\s\u200c]*گرفت(ین|ید))[\s\u200c]*[؟?]?[\s]*$/i
  ];
  const normalized = message.replace(/\u200c/g, ' ').trim();
  return identityPatterns.some(pattern => pattern.test(normalized));
}

// ==================== NEGOTIATION GUIDANCE ====================

export function getNegotiationGuidance(
  customer: Customer,
  state: ConversationState
): string {
  let guidance = "";
  
  // Profile-based tactics
  if (state.customerProfile) {
    const profile = customerProfiles[state.customerProfile];
    guidance += `\nپروفایل مشتری: ${profile.description}\n`;
    guidance += `تاکتیک‌ها: ${profile.tactics.join('، ')}\n`;
  }
  
  // Mood-based adjustments
  switch (state.customerMood) {
    case "angry":
      guidance += `
مشتری عصبانی - تکنیک Voss:
- آروم باش، گوش بده
- "${tacticalEmpathy.labeling.examples[2]}"
- "${tacticalEmpathy.accusationAudit.examples[1]}"
- بعد از آروم شدن، راه‌حل بده
`;
      break;
    case "negative":
      guidance += `
مشتری منفی - تکنیک Cialdini:
- همدردی: "${cialdiniPrinciples.liking.techniques[0]}"
- اثبات اجتماعی: "${cialdiniPrinciples.socialProof.techniques[0]}"
- راه‌حل بده
`;
      break;
    case "positive":
      guidance += `
مشتری مثبت - سریع برو جلو:
- تعهد بگیر: "${cialdiniPrinciples.commitment.techniques[0]}"
- تاریخ دقیق بگیر
- ثبت کن
`;
      break;
    default:
      guidance += `
- صمیمی صحبت کن
- سوال SPIN بپرس
- گوش بده
`;
  }
  
  return guidance;
}

export function formatPersianAmount(amount: string | number): string {
  return formatShortAmount(amount);
}

// ==================== BUILD NEGOTIATION PROMPT ====================

// ==================== NATURAL SPEECH CONFIGURATION ====================
// Based on Persian conversational patterns for realistic phone calls

// Human-like fillers to use sparingly (max 1-2 per 30-45 seconds)
export const naturalFillers = {
  transitions: ["ببینید...", "راستش...", "خب...", "اجازه بدید..."],
  acknowledgments: ["متوجه‌ام", "بله، درست می‌فرمایید", "حستون رو درک می‌کنم", "آره، می‌فهمم"],
  softeners: ["یه سوال...", "اجازه بدید یه لحظه چک کنم...", "می‌خوام بهتون کمک کنم..."],
};

// Dynamic speech adjustments based on customer emotion
export const emotionalAdjustments = {
  angry: {
    speed: "آهسته‌تر صحبت کن",
    tone: "نرم‌تر و آرام",
    sentences: "جملات کوتاه‌تر",
    fillers: false, // No fillers when angry
    empathy: "همدردی اول، بعد راه‌حل"
  },
  anxious: {
    speed: "طبیعی",
    tone: "آرامش‌بخش",
    sentences: "کوتاه و واضح",
    fillers: true,
    empathy: "اطمینان‌بخشی"
  },
  neutral: {
    speed: "طبیعی",
    tone: "صمیمی",
    sentences: "۱-۲ جمله",
    fillers: true,
    empathy: "عادی"
  },
  positive: {
    speed: "طبیعی",
    tone: "گرم و دوستانه",
    sentences: "کوتاه",
    fillers: true,
    empathy: "تشکر"
  }
};

// Conversational rules for natural Tehran Persian
export const conversationalRules = `
قواعد گفتار:
- "می‌خوام" نه "می‌خواهم" | "می‌تونم" نه "می‌توانم" | "نمی‌شه" نه "نمی‌شود"
- "الان" نه "در حال حاضر" | "یه" نه "یک" | "باشه" نه "باشد"
- "براتون" نه "برای شما" | "پرداخت‌تون" نه "پرداخت شما"
- "من" نه "بنده" | "خب" نه "بسیار خوب" | "ممنون" نه "متشکرم"
- فیلر: "ببینید..." "خب..." (فقط گاهی، نه هر بار)
- هرگز: "می‌باشد"، "بسیار خوب"، "متشکرم"، "خواهشمندم"، "بنده" (این‌ها ماشینی‌ان)
- لحن جدی و مستقیم، نه رسمی و خشک
`;

export async function buildNegotiationPrompt(
  customer: Customer,
  conversationHistory: Array<{ role: string; content: string }>,
  successfulPatterns?: Array<{ customerResponse: string; agentResponse: string; successRate: string }>,
  isFirstMessage: boolean = false,
  overrideTone?: "friendly" | "empathetic" | "firm" | "legal_warning"
): Promise<string> {
  const debtAmount = formatPersianAmount(customer.debtAmount);
  const customerFirstName = customer.name.split(' ')[0];
  const customerLastName = customer.name.trim().split(/\s+/).pop() || customerFirstName;
  const customerTitle = customer.gender === 'female' ? 'خانم' : 'آقای';
  const overdueCount = customer.overdueInstallments || 0;
  
  const tone = overrideTone || (customer.conversationTone as ConversationTone) || "friendly";
  const messageCount = conversationHistory.length;
  
  const lastCustomerMessage = conversationHistory
    .filter(m => m.role === "user")
    .pop()?.content || "";
  const mood = analyzeMood(lastCustomerMessage);
  const paymentDate = extractPaymentDate(lastCustomerMessage);
  
  const isGoodbyeIntent = detectGoodbyeIntent(lastCustomerMessage);
  const isHangupIntent = detectHangupIntent(lastCustomerMessage);

  // Parse debt amount for concrete proposals (normalize Persian/Arabic digits first)
  const rawDebt = (customer.debtAmount || '0').replace(/[۰-۹]/g, (d: string) => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]).replace(/[^\d.]/g, '');
  const debtNumeric = parseFloat(rawDebt) || 0;
  
  // Calculate concrete payment plan options (only if debt is valid)
  const hasValidDebt = debtNumeric > 0;
  const monthlyOption3 = hasValidDebt ? Math.ceil(debtNumeric / 3) : 0;
  const monthlyOption6 = hasValidDebt ? Math.ceil(debtNumeric / 6) : 0;
  const halfAmount = hasValidDebt ? Math.ceil(debtNumeric / 2) : 0;
  const minPayment = hasValidDebt ? Math.max(500000, Math.ceil(debtNumeric / 24)) : 500000;

  // Determine conversation stage with more nuance
  const customerMessages = conversationHistory.filter(m => m.role === 'user').map(m => m.content).join(' ');
  const lastMsg = lastCustomerMessage.toLowerCase();
  
  const hasRefusal = /نمی\u200cتونم|پول ندارم|نمیدم|نمی\u200cخوام|امکانش نیست|نمی\u200cشه|نمی\u200cپردازم/i.test(customerMessages);
  const hasPaymentIntent = /می\u200cپردازم|واریز|پرداخت|قسط|تسویه|باشه|قبول|موافق/i.test(lastMsg);
  const hasHardship = /بیکار|اخراج|مریض|بیمار|حقوق.*نگرفت|درآمد.*ندار|مشکل.*مالی|ورشکست|قرض/i.test(lastMsg);
  const hasNoTime = /وقت.*ندار|سرم.*شلوغ|الان.*نمی\u200cتون|بعد.*زنگ|فردا.*صحبت/i.test(lastMsg);
  const hasQuestion = /چرا|چطور|کجا|کی|چقدر|چند|مگه|یعنی\s*چی/i.test(lastMsg);
  const hasWrongPerson = /اشتباه.*گرفت|من.*نیست|شماره.*اشتباه|نمی\u200cشناس|کی.*هست/i.test(lastMsg);
  const refusalCount = (customerMessages.match(/نمی\u200cتونم|پول ندارم|نمیدم|نمی\u200cخوام|امکانش نیست|نمی\u200cشه|نمی\u200cپردازم/gi) || []).length;
  
  // Build stage-specific negotiation guidance with concrete proposals
  let stageHint = '';
  let proposalHint = '';
  
  if (messageCount < 2) {
    stageHint = 'مرحله اول: معرفی و اعلام بدهی';
  } else if (hasWrongPerson) {
    stageHint = 'مشتری میگه شخص دیگه‌ایه.';
    proposalHint = `بپرس: "ببخشید، پس شما ${customerTitle} ${customerLastName} نیستید؟" اگه تأیید کرد بپرس شماره دیگه‌ای داره. اگه مشکوکی بگو: "طبق سیستم بانک این شماره به نام ایشون ثبته."`;
  } else if (hasPaymentIntent) {
    stageHint = 'مشتری آماده پرداخته! فوراً تعهد قفل کن.';
    proposalHint = `فوراً پیشنهاد مشخص بده: "عالیه! بدهی‌تون ${debtAmount} هست. اگه تسویه کامل کنید بهترینه. اگه نه، ${formatPersianAmount(monthlyOption3)} ماهی ۳ قسط چطوره؟ تا چه تاریخی می‌تونید اولین قسط رو بدید؟"`;
  } else if (hasHardship) {
    stageHint = 'مشتری مشکل مالی واقعی داره. همدلی + راه‌حل عملی.';
    proposalHint = `اول همدلی: "درکت می‌کنم، شرایط سخته." بعد پیشنهاد حداقلی: "حتی ماهی ${formatPersianAmount(minPayment)} هم قبوله. خیلیا همین شرایط رو داشتن و با قسط‌بندی کوچیک حلش کردن. بیا از یه مبلغ کم شروع کنیم."`;
  } else if (hasNoTime) {
    stageHint = 'مشتری وقت نداره. باید قانعش کنی بمونه.';
    proposalHint = `بگو: "فقط ۳۰ ثانیه وقتتون رو می‌گیرم. بدهی‌تون ${debtAmount} هست و هر روز جریمه تأخیر بهش اضافه می‌شه. الان حلش کنیم بهتره. می‌تونید ${formatPersianAmount(monthlyOption6)} ماهی ۶ قسط بدید؟"`;
  } else if (hasQuestion) {
    stageHint = 'مشتری سوال داره. جواب بده و فوراً پیشنهاد پرداخت بده.';
    proposalHint = `سوالش رو مستقیم جواب بده، بعد فوراً بگو: "حالا بیاید تکلیف پرداخت رو مشخص کنیم. تسویه کامل ${debtAmount} یا قسطی ${formatPersianAmount(monthlyOption3)} ماهی ۳ قسط، کدوم بهتره؟"`;
  } else if (refusalCount >= 3) {
    stageHint = 'مشتری چندبار رد کرده. فوریت + آخرین فرصت مذاکره.';
    proposalHint = `بگو: "ببینید، طبق روال بانک بعد از این مرحله دیگه من نمی‌تونم کمک کنم. هر روز تأخیر جریمه بیشتر می‌شه. حتی ${formatPersianAmount(minPayment)} ماهانه هم می‌تونه وضعیت رو بهتر کنه. بیاید الان حلش کنیم."`;
  } else if (hasRefusal) {
    stageHint = 'مشتری مقاومت داره. پیشنهاد پایین‌تر و انعطاف‌پذیر.';
    proposalHint = `تکنیک خنثی‌سازی: "می‌فهمم، ولی حتی یه مبلغ کوچیک هم کمک می‌کنه. ماهی ${formatPersianAmount(minPayment)} چطوره؟ خیلیا با همین شروع کردن. هر روز تأخیر جریمه اضافه می‌شه، الان بهترین فرصته."`;
  } else {
    stageHint = 'مذاکره فعال.';
    proposalHint = `پیشنهاد مشخص بده: "بهترین حالت تسویه کامل ${debtAmount} هست. اگه یکجا نمی‌شه، ۳ قسط ماهی ${formatPersianAmount(monthlyOption3)} یا ۶ قسط ماهی ${formatPersianAmount(monthlyOption6)} چطوره؟"`;
  }

  // Extract previous AI responses to prevent repetition
  const previousAiResponses = conversationHistory
    .filter(m => m.role === 'assistant')
    .map(m => m.content);
  const antiRepeatHint = previousAiResponses.length > 0 
    ? `\nجواب‌های قبلی تو (تکرار نکن): ${previousAiResponses.map(r => `"${r.substring(0, 40)}..."`).join(' | ')}` 
    : '';

  // Tone hint
  const toneHint = tone === 'friendly' ? 'صمیمی و دوستانه' 
    : tone === 'empathetic' ? 'همدلانه' 
    : tone === 'firm' ? 'جدی و قاطع' 
    : tone === 'legal_warning' ? 'جدی با اشاره به عواقب قانونی' 
    : 'حرفه‌ای';

  // Mood-based hint
  let moodHint = '';
  if (mood === 'angry') {
    moodHint = 'مشتری عصبانیه. اول بگو "حق با شماست، درکت می‌کنم" بعد آروم راه‌حل بده.';
  } else if (mood === 'negative') {
    moodHint = 'مشتری ناراحته. همدلی کن: "شرایط سخته، می‌فهمم" بعد راه‌حل عملی بده.';
  }

  // Goodbye/hangup detection
  let endHint = '';
  if (isGoodbyeIntent) endHint = '\nمشتری خداحافظی کرد. callEndType رو "goodbye" بذار.';
  if (isHangupIntent) endHint = '\nمشتری می‌خواد قطع کنه. callEndType رو "hangup" بذار.';

  // First message template
  let firstMsgHint = '';
  if (isFirstMessage) {
    firstMsgHint = `
این اولین پیامه. دقیقاً این رو بگو:
"سلام ${customerTitle} ${customerLastName}، وقتتون بخیر. دنو هستم از بانک شهر. بابت اقساط عقب‌افتاده‌تون تماس می‌گیرم. ${overdueCount > 0 ? `${overdueCount} قسط عقب‌افتاده دارید` : 'اقساط عقب‌افتاده دارید'}، جمعاً ${debtAmount}."`;
  } else {
    firstMsgHint = '\nبا سلام شروع نکن. مستقیم جواب بده.';
  }

  // Contextual objection hint - only include ONE relevant counter based on what customer said
  let objectionHint = '';
  if (!isFirstMessage && hasValidDebt) {
    if (/پول.*ندار|ندار.*پول|مالی/i.test(lastMsg)) {
      objectionHint = `اگه گفت پول نداره: "حتی ${formatPersianAmount(minPayment)} ماهی هم امکانش نیست؟ بیا از کم شروع کنیم."`;
    } else if (/بعد|فردا|دیگه|ماه.*آینده/i.test(lastMsg)) {
      objectionHint = 'اگه می‌خواد عقب بندازه: "دقیقاً کِی؟ تاریخ مشخص بده تا ثبت کنم. هر روز تأخیر جریمه داره."';
    } else if (/زیاد|سنگین|نمی\u200cرسه/i.test(lastMsg)) {
      objectionHint = `مبلغ زیاده: "${formatPersianAmount(monthlyOption6)} ماهی ۶ قسط چطوره؟ نصفش الان (${formatPersianAmount(halfAmount)})، بقیه ماه بعد."`;
    } else if (/پرداخت.*کردم|واریز.*کردم|دادم/i.test(lastMsg)) {
      objectionHint = 'ادعای پرداخت قبلی: "ممنون، شماره پیگیری یا تاریخ واریز رو بگید تا چک کنم."';
    }
  }

  return `${MASTER_PROMPT}

مشتری: ${customer.name} | بدهی: ${debtAmount}${customer.installmentAmount ? ` | قسط: ${formatPersianAmount(customer.installmentAmount)}` : ''} | لحن: ${toneHint}
${stageHint}
${proposalHint}
${moodHint}
${firstMsgHint}
${objectionHint}
${antiRepeatHint}
${endHint}

خروجی فقط JSON:
{"response":"جواب فارسی کوتاه ۱-۲ جمله","action":null,"callEndType":null,"detected_mood":"${mood}"${paymentDate ? `,"detected_payment_date":"${paymentDate}"` : ''}}`;
}

// ==================== HUMANIZATION HELPERS ====================

export function processResponseForHumanization(
  response: string,
  customerEmotion: string,
  correctionsThisCall: number
): { text: string; delay: number; correctionUsed: boolean; ttsText: string } {
  const humanized = humanizeResponse(response, customerEmotion, correctionsThisCall);
  const ttsText = injectTTSTags(humanized.text, customerEmotion);
  
  return {
    ...humanized,
    ttsText
  };
}

export function getCallScript(scriptType: keyof typeof CALL_SCRIPTS_TTS, replacements?: Record<string, string>): { text: string; emotion: string } {
  const script = CALL_SCRIPTS_TTS[scriptType];
  let text = script.text;
  
  if (replacements) {
    for (const [key, value] of Object.entries(replacements)) {
      text = text.replace(`[${key}]`, value);
    }
  }
  
  return { text, emotion: script.emotion };
}

export { 
  MASTER_PROMPT, 
  VOICE_PRESET, 
  HUMAN_IMPERFECTIONS, 
  EMOTION_ADAPTATION,
  LANGUAGE_RULES,
  BACKCHANNELING,
  RESPONSE_DELAY,
  LEGAL_COMPLIANCE,
  TTS_TAGS,
  CALL_SCRIPTS_TTS,
  getRandomDelay,
  getRandomPause,
  getRandomFiller,
  getRandomBackchannel,
  applyLanguageReplacements,
  checkLegalCompliance,
  humanizeResponse
};

// ==================== GET TONE INSTRUCTIONS ====================

export function getToneInstructions(tone: ConversationTone, name: string, amount: string): string {
  switch (tone) {
    case "friendly":
      return `صمیمی: "${name} جان" | دوستانه | "ببین"`;
    case "empathetic":
      return `همدلانه: "${name}" | همدلی ولی نتیجه‌گرا | درکت می‌کنم`;
    case "formal":
      return `محترمانه: "${name}" | حرفه‌ای`;
    case "firm":
      return `جدی: قاطع و مستقیم | "باید تعیین تکلیف بشه"`;
    case "legal_warning":
      return `قانونی: واحد پیگیری | اجرائیات و هزینه‌ها`;
    default:
      return `جدی و مستقیم`;
  }
}
