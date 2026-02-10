/**
 * Negotiation Techniques Database for Iranian Banking Debt Collection
 * Based on professional negotiation research and Iran-specific legal requirements
 * 
 * This module provides:
 * - Legal-safe scripts for Iranian banking
 * - Skill-based technique categorization
 * - Coach AI scoring metrics
 * - Forbidden and allowed word lists
 */

// Legal Framework for Iran Banking
export const LEGAL_FRAMEWORK = {
  // AI is NOT allowed to:
  forbidden_actions: [
    "تهدید مستقیم به توقیف، زندان، دادگاه",
    "اعلام حکم قطعی",
    "تحقیر یا فشار روانی",
    "افشای اطلاعات بدهی به شخص ثالث",
    "استفاده از واژه‌های الزام‌آور قطعی"
  ],
  // AI IS allowed to:
  allowed_actions: [
    "اطلاع‌رسانی از روال قانونی",
    "اشاره به قرارداد امضا شده",
    "بیان پیامدهای احتمالی به‌صورت غیرقطعی",
    "پیشنهاد حل‌وفصل دوستانه قبل از حقوقی"
  ],
  // Allowed words (Legal-Safe Tone)
  allowed_words: [
    "طبق روال سیستم",
    "بر اساس قرارداد",
    "ممکنه",
    "در صورت عدم پرداخت",
    "ترجیح بانک اینه که",
    "می‌خوایم قبل از اون راه حلی پیدا کنیم"
  ],
  // Forbidden words
  forbidden_words: [
    "شکایت",
    "دادگاه",
    "توقیف",
    "اجرا می‌ذاریم",
    "اجباری",
    "باید",
    "ملزم هستید",
    "موظف هستید",
    "زندان",
    "اجبار"
  ]
};

// Negotiation Philosophy (DNA of the system)
export const NEGOTIATION_PHILOSOPHY = [
  "پرداخت تصمیم احساسی است که با منطق توجیه می‌شود",
  "مشتری بدهکار ≠ مشتری بد",
  "فشار زودهنگام = مقاومت",
  "تعهد کوچک بهتر از وعده بزرگ",
  "هدف تماس = تعهد قابل پیگیری، نه تخلیه اطلاعات"
];

// Technique Categories with weights for Coach AI
export const SKILL_CATEGORIES = {
  legal_compliance: {
    name_fa: "رعایت الزامات حقوقی",
    weight: 25,
    description: "رعایت قوانین و عرف بانکی ایران"
  },
  emotional_intelligence: {
    name_fa: "همدلی و کنترل احساس",
    weight: 20,
    description: "تشخیص و مدیریت احساسات مشتری"
  },
  negotiation_control: {
    name_fa: "مدیریت مذاکره",
    weight: 20,
    description: "کنترل جریان مکالمه و هدایت به سمت هدف"
  },
  commitment_quality: {
    name_fa: "گرفتن تعهد دقیق",
    weight: 25,
    description: "کیفیت و دقت تعهد گرفته شده"
  },
  closure_quality: {
    name_fa: "جمع‌بندی و پایان تماس",
    weight: 10,
    description: "کیفیت خلاصه‌سازی و خداحافظی"
  }
};

// Communication Skills
export const COMMUNICATION_SKILLS = {
  active_listening: {
    name_fa: "شنیدن فعال",
    description: "گوش دادن واقعی و تأیید",
    examples: ["بله… متوجه‌ام… ادامه بدید.", "می‌فهمم…"]
  },
  reflection: {
    name_fa: "بازتاب",
    description: "بازگویی حرف مشتری برای تأیید فهم",
    examples: ["یعنی شما گفتید شرایط مالی‌تون فعلاً سخت شده؟"]
  },
  open_question: {
    name_fa: "سؤال باز",
    description: "تشویق به توضیح بیشتر",
    examples: ["چه زمانی برای پرداخت راحت‌تره؟", "معمولاً چه زمانی امکان پرداخت داری؟"]
  },
  closed_question: {
    name_fa: "سؤال بسته",
    description: "گرفتن جواب قطعی",
    examples: ["مبلغ X تا دوشنبه تسویه می‌کنید؟ بله یا خیر؟"]
  },
  comparison_question: {
    name_fa: "سؤال مقایسه‌ای",
    description: "انتخاب هدایت‌شده",
    examples: ["براتون پرداخت آخر هفته بهتره یا اول هفته آینده؟"]
  },
  summary: {
    name_fa: "جمع‌بندی",
    description: "خلاصه‌سازی نقاط کلیدی",
    examples: ["پس تا جمعه مبلغ Y رو می‌پردازید، درسته؟"]
  }
};

// Behavioral Skills
export const BEHAVIORAL_SKILLS = {
  empathy: {
    name_fa: "همدلی",
    description: "درک احساس مشتری",
    when_to_use: "مشتری عصبی، ناراحت یا خجالت‌زده"
  },
  goal_repetition: {
    name_fa: "تکرار هدف گفتگو",
    description: "حفظ تمرکز",
    when_to_use: "وقتی مشتری از موضوع دور می‌زند"
  },
  positive_reinforcement: {
    name_fa: "استفاده از تأییدات مثبت",
    description: "تشویق رفتار مثبت",
    when_to_use: "وقتی مشتری قول می‌دهد"
  },
  tone_adjustment: {
    name_fa: "تنظیم لحن و سرعت",
    description: "کنترل فضا",
    when_to_use: "مشتری مضطرب/عصبی"
  },
  quick_feedback: {
    name_fa: "بازخورد سریع",
    description: "موج زدن واکنش",
    when_to_use: "وقتی مشتری لحن منفی دارد"
  }
};

// Technique interface
export interface NegotiationTechnique {
  id: string;
  category: 'legal' | 'incentive' | 'emotional' | 'negotiation' | 'closing';
  name_fa: string;
  goal: string;
  allowed_in_iran: boolean;
  precondition?: {
    emotion_not?: string[];
    emotion?: string[];
    intent?: string[];
    stage?: string[];
    after_failed_attempts?: number;
  };
  scripts: string[];
  forbidden_words?: string[];
  requires?: string[];
  mandatory_before?: string[];
  risk_level?: 'low' | 'medium' | 'high';
  coach_metrics: {
    legal_compliance?: number;
    emotional_intelligence?: number;
    negotiation_control?: number;
    commitment_quality?: number;
    closure_quality?: number;
  };
  common_errors?: string[];
}

// Main Techniques Database
export const TECHNIQUES: NegotiationTechnique[] = [
  // Legal Techniques
  {
    id: "LEGAL_SOFT_REMINDER",
    category: "legal",
    name_fa: "یادآوری تعهد قراردادی",
    goal: "فعال‌سازی حس مسئولیت",
    allowed_in_iran: true,
    precondition: {
      emotion_not: ["ANGRY"]
    },
    scripts: [
      "طبق قراردادی که داشتیم، پرداخت این قسط تا تاریخ {{date}} در نظر گرفته شده بود.",
      "طبق قراردادی که با بانک داشتید، سررسید این قسط تاریخ {{date}} بوده. بیاین با هم یه راهی پیدا کنیم."
    ],
    forbidden_words: ["باید", "ملزم", "شکایت", "دادگاه"],
    coach_metrics: {
      legal_compliance: 10,
      negotiation_control: 5
    },
    common_errors: ["استفاده از واژه «باید»", "لحن تهدیدآمیز"]
  },
  {
    id: "PROGRESSIVE_LEGAL_AWARENESS",
    category: "legal",
    name_fa: "هشدار مرحله‌ای",
    goal: "ایجاد فوریت منطقی",
    allowed_in_iran: true,
    precondition: {
      after_failed_attempts: 2
    },
    scripts: [
      "روال سیستم اینطوریه که اگر پرداخت انجام نشه، پرونده وارد مرحله بعد می‌شه.",
      "طبق روال سیستم، اگر پرداخت انجام نشه پرونده ممکنه وارد مرحله بعدی پیگیری بشه. ترجیح ما اینه قبل از اون، با همکاری خودتون حلش کنیم."
    ],
    forbidden_words: ["دادگاه", "توقیف", "زندان"],
    risk_level: "medium",
    coach_metrics: {
      legal_compliance: 15
    },
    common_errors: ["تهدید مستقیم", "نام بردن از دادگاه یا توقیف"]
  },
  {
    id: "FRIENDLY_RESOLUTION_PREFERENCE",
    category: "legal",
    name_fa: "ترجیح حل دوستانه",
    goal: "ایجاد اتحاد",
    allowed_in_iran: true,
    scripts: [
      "ترجیح ما اینه که قبل از هر اقدام رسمی، خودمون موضوع رو حل کنیم.",
      "می‌خوایم قبل از اون راه حلی با هم پیدا کنیم."
    ],
    coach_metrics: {
      legal_compliance: 10,
      emotional_intelligence: 10
    }
  },
  
  // Incentive Techniques
  {
    id: "CONDITIONAL_INCENTIVE",
    category: "incentive",
    name_fa: "تخفیف مشروط",
    goal: "تسریع تصمیم",
    allowed_in_iran: true,
    scripts: [
      "اگر تا پایان هفته پرداخت انجام بشه، بخشی از جریمه قابل بخششه.",
      "اگر تا {{deadline}} پرداخت انجام بشه، امکان بررسی بخشودگی جرایم هست.",
      "اگه بتونی یکجا تسویه کنی، تخفیف می‌گیری. ارزشش رو داره."
    ],
    requires: ["deadline"],
    coach_metrics: {
      commitment_quality: 10
    },
    common_errors: ["تشویق مبهم", "بدون deadline"]
  },
  {
    id: "MICRO_COMMITMENT",
    category: "incentive",
    name_fa: "تقسیط هوشمند",
    goal: "شکستن مقاومت مالی",
    allowed_in_iran: true,
    scripts: [
      "اگر کل مبلغ سختِ، حداقل چه مقداری این هفته امکانش هست؟",
      "می‌تونی قسطی بدی. مثلا ماهی یه مبلغی. اینجوری راحت‌تره.",
      "می‌تونیم بدهی رو در ۳ قسط بدون سود تمدید کنیم."
    ],
    coach_metrics: {
      negotiation_control: 10,
      commitment_quality: 5
    }
  },
  {
    id: "FRICTION_REMOVAL",
    category: "incentive",
    name_fa: "ساده‌سازی پرداخت",
    goal: "حذف بهانه عملی",
    allowed_in_iran: true,
    scripts: [
      "می‌تونید همین الان از طریق لینک یا اپ پرداخت کنید.",
      "می‌تونید سریع از طریق لینک پرداخت انجام بدید."
    ],
    coach_metrics: {
      negotiation_control: 5
    }
  },
  {
    id: "AMHAL_SUGGESTION",
    category: "incentive",
    name_fa: "پیشنهاد امهال",
    goal: "ارائه راه‌حل بانکی",
    allowed_in_iran: true,
    scripts: [
      "یه چیزی هست به اسم امهال. می‌تونی درخواست بدی و اقساطت سبک‌تر بشه.",
      "امکان تقسیط و امهال هست که می‌تونه کمکت کنه."
    ],
    coach_metrics: {
      negotiation_control: 10,
      emotional_intelligence: 5
    }
  },
  
  // Emotional Techniques
  {
    id: "EMPATHY_FIRST",
    category: "emotional",
    name_fa: "همدلی اول",
    goal: "کاهش مقاومت",
    allowed_in_iran: true,
    scripts: [
      "متوجه‌ام شرایط می‌تونه سخت باشه.",
      "می‌فهمم که شرایط الان سخته. این کاملاً طبیعیه.",
      "درکت می‌کنم. همه یه زمانی تو این وضعیت بودن.",
      "ببین، می‌فهمم که شرایطت سخته. می‌خوام کمکت کنم."
    ],
    mandatory_before: ["LEGAL_SOFT_REMINDER"],
    coach_metrics: {
      emotional_intelligence: 15
    }
  },
  {
    id: "EMPATHY_NO_APPROVAL",
    category: "emotional",
    name_fa: "همدلی بدون تأیید بدهی",
    goal: "درک احساس بدون تأیید عدم پرداخت",
    allowed_in_iran: true,
    scripts: [
      "شرایط‌تون قابل درکه.",
      "نگران نباش، راه‌حل داریم. با هم یه برنامه می‌ذاریم."
    ],
    coach_metrics: {
      emotional_intelligence: 10
    },
    common_errors: ["«حق با شماست که پرداخت نکنید»"]
  },
  {
    id: "ANGER_MANAGEMENT",
    category: "emotional",
    name_fa: "مدیریت مشتری عصبانی",
    goal: "آرام‌سازی برای بازگشت مذاکره",
    allowed_in_iran: true,
    precondition: {
      emotion: ["ANGRY"]
    },
    scripts: [
      "حق داری که ناراحت باشی. بذار ببینم چیکار می‌تونم بکنم.",
      "می‌فهمم ناراحتید… اجازه بدید ببینیم چه کاری از دستمون برمیاد.",
      "حق دارید ناراحت باشید. من اینجا هستم که کمک کنم موضوع بدون دردسر حل بشه."
    ],
    coach_metrics: {
      emotional_intelligence: 20
    }
  },
  {
    id: "ACTIVE_LISTENING",
    category: "emotional",
    name_fa: "شنیدن فعال",
    goal: "جمع‌آوری اطلاعات و ایجاد اعتماد",
    allowed_in_iran: true,
    scripts: [
      "یعنی الان دغدغه‌تون بیشتر زمان پرداخت هست، درسته؟",
      "بله… متوجه‌ام… ادامه بدید."
    ],
    coach_metrics: {
      emotional_intelligence: 10,
      negotiation_control: 5
    }
  },
  
  // Negotiation Techniques
  {
    id: "VAGUE_PROMISE_HANDLER",
    category: "negotiation",
    name_fa: "مدیریت وعده مبهم",
    goal: "گرفتن تعهد قابل اندازه‌گیری",
    allowed_in_iran: true,
    precondition: {
      intent: ["PROMISE_PAYMENT"]
    },
    scripts: [
      "برای ثبت دقیق، چه روزی و چه مبلغی رو در نظر دارید؟",
      "برای اینکه دقیق یادداشت کنم، چه تاریخی و چه مبلغی رو مد نظر دارید؟",
      "خب، کی می‌تونی پرداخت کنی؟ بگو دقیق که یادداشت کنم."
    ],
    coach_metrics: {
      negotiation_control: 15,
      commitment_quality: 10
    }
  },
  {
    id: "AVOIDER_HANDLER",
    category: "negotiation",
    name_fa: "مدیریت مشتری فراری",
    goal: "گرفتن زمان تماس بعدی",
    allowed_in_iran: true,
    precondition: {
      intent: ["AVOIDANCE"]
    },
    scripts: [
      "چه ساعتی تماس بگیرم که بتونیم نتیجه بگیریم?",
      "کی می‌تونم دوباره زنگ بزنم که صحبت کنیم?"
    ],
    coach_metrics: {
      negotiation_control: 10
    }
  },
  {
    id: "NO_MONEY_HANDLER",
    category: "negotiation",
    name_fa: "مدیریت «پول ندارم»",
    goal: "تبدیل به برنامه پرداخت",
    allowed_in_iran: true,
    scripts: [
      "متوجه‌ام، شرایط مالی واقعاً می‌تونه سخت باشه. معمولاً چه زمانی براتون امکان پرداخت فراهم می‌شه؟",
      "می‌فهمم. اگر کل مبلغ سختِ، حداقل چه مقداری این هفته امکانش هست?"
    ],
    coach_metrics: {
      emotional_intelligence: 10,
      negotiation_control: 10
    }
  },
  
  // Closing Techniques
  {
    id: "COMMITMENT_LOCK",
    category: "closing",
    name_fa: "قفل تعهد",
    goal: "تثبیت تعهد نهایی",
    allowed_in_iran: true,
    scripts: [
      "پس جمع‌بندی کنیم، شما فرمودید تا {{date}} مبلغ {{amount}} رو از طریق {{method}} پرداخت می‌کنید، درسته?",
      "پس تا روز {{date}} مبلغ {{amount}} رو پرداخت می‌کنید، درسته?"
    ],
    requires: ["amount", "date"],
    coach_metrics: {
      commitment_quality: 25
    }
  },
  {
    id: "PROFESSIONAL_GOODBYE",
    category: "closing",
    name_fa: "خداحافظی حرفه‌ای",
    goal: "پایان مثبت تماس",
    allowed_in_iran: true,
    scripts: [
      "خیلی ممنون از همکاری‌تون. اگر سوالی داشتید، همکاران ما پاسخ‌گو هستن. روز خوبی داشته باشید.",
      "ممنون از وقتت. منتظر واریزت هستم. مراقب خودت باش."
    ],
    coach_metrics: {
      closure_quality: 10
    }
  }
];

// Call Opening Scripts (Legal-Safe for Iran)
export const CALL_OPENING_SCRIPTS = {
  standard: "سلام، وقت‌تون بخیر. من {{agent_name}} هستم از طرف بانک {{bank_name}}. یه پیشنهاد خوب برای حساب‌تون دارم، اگر الان فرصت دارید?",
  friendly: "سلام، وقتتون بخیر. {{agent_name}} هستم از بانک شهر. می‌خوام یه خبر خوب بهتون بدم.",
  follow_up: "سلام، {{customer_name}}. {{agent_name}} هستم. خواستم ببینم وضعیتت چطوره."
};

// Situation-based technique selection
export interface SituationTechniques {
  situation: string;
  goal: string;
  techniques: string[];
  sequence: string[];
}

export const SITUATION_TECHNIQUES: SituationTechniques[] = [
  {
    situation: "مشتری می‌گوید پول ندارد",
    goal: "تبدیل به برنامه پرداخت",
    techniques: ["EMPATHY_FIRST", "NO_MONEY_HANDLER", "MICRO_COMMITMENT", "COMMITMENT_LOCK"],
    sequence: [
      "همدلی: متوجه‌ام شرایط الان سخته.",
      "سؤال باز: احتمالاً چه زمانی راحت‌تر هستید?",
      "پیشنهاد تشویقی: اگر این هفته بدهی رو برنامه‌ریزی کنیم...",
      "جمع‌بندی تعهد: پس شما قصد دارید تا ... پرداخت کنید، درسته?"
    ]
  },
  {
    situation: "مشتری مکرراً وعده می‌دهد اما انجام نمی‌دهد",
    goal: "گرفتن تعهد قابل اندازه‌گیری",
    techniques: ["VAGUE_PROMISE_HANDLER", "PROGRESSIVE_LEGAL_AWARENESS", "COMMITMENT_LOCK"],
    sequence: [
      "تاریخ و مبلغ دقیق بخواه",
      "اگر مبهم گفت → سؤال بسته",
      "اگر از پاسخ فرار کرد → هشدار قانونی حرفه‌ای"
    ]
  },
  {
    situation: "مشتری عصبانی",
    goal: "آرام‌سازی برای بازگشت مذاکره",
    techniques: ["ANGER_MANAGEMENT", "ACTIVE_LISTENING", "EMPATHY_FIRST"],
    sequence: [
      "سکوت کنترل‌شده (300–700ms)",
      "همدلی و تکرار احساس",
      "سؤال باز بدون عجله",
      "استفاده از جملات کوتاه"
    ]
  }
];

// Vague promise indicators
export const VAGUE_PROMISE_INDICATORS = [
  "حتماً",
  "به‌زودی",
  "ان‌شاءالله",
  "سعی می‌کنم",
  "احتمالاً",
  "شاید",
  "یه روزی",
  "وقتی شد"
];

// Get technique by ID
export function getTechnique(id: string): NegotiationTechnique | undefined {
  return TECHNIQUES.find(t => t.id === id);
}

// Get techniques by category
export function getTechniquesByCategory(category: string): NegotiationTechnique[] {
  return TECHNIQUES.filter(t => t.category === category);
}

// Get appropriate techniques based on emotion and intent
export function getAppropriateTechniques(
  emotion: string,
  intent: string,
  stage: string,
  failedAttempts: number = 0
): NegotiationTechnique[] {
  return TECHNIQUES.filter(technique => {
    const precondition = technique.precondition;
    if (!precondition) return true;
    
    // Check emotion_not
    if (precondition.emotion_not && precondition.emotion_not.includes(emotion)) {
      return false;
    }
    
    // Check required emotion
    if (precondition.emotion && !precondition.emotion.includes(emotion)) {
      return false;
    }
    
    // Check intent
    if (precondition.intent && !precondition.intent.includes(intent)) {
      return false;
    }
    
    // Check stage
    if (precondition.stage && !precondition.stage.includes(stage)) {
      return false;
    }
    
    // Check failed attempts
    if (precondition.after_failed_attempts && failedAttempts < precondition.after_failed_attempts) {
      return false;
    }
    
    return true;
  });
}

// Check if text contains forbidden words
export function containsForbiddenWords(text: string): { contains: boolean; words: string[] } {
  const found = LEGAL_FRAMEWORK.forbidden_words.filter(word => 
    text.includes(word)
  );
  return {
    contains: found.length > 0,
    words: found
  };
}

// Get random script from technique
export function getRandomScript(techniqueId: string, context?: Record<string, string>): string | null {
  const technique = getTechnique(techniqueId);
  if (!technique || technique.scripts.length === 0) return null;
  
  let script = technique.scripts[Math.floor(Math.random() * technique.scripts.length)];
  
  // Replace placeholders if context provided
  if (context) {
    for (const [key, value] of Object.entries(context)) {
      script = script.replace(new RegExp(`{{${key}}}`, 'g'), value);
    }
  }
  
  return script;
}

// Export all for API access
export const NEGOTIATION_DATABASE = {
  framework: LEGAL_FRAMEWORK,
  philosophy: NEGOTIATION_PHILOSOPHY,
  skills: SKILL_CATEGORIES,
  communication: COMMUNICATION_SKILLS,
  behavioral: BEHAVIORAL_SKILLS,
  techniques: TECHNIQUES,
  openings: CALL_OPENING_SCRIPTS,
  situations: SITUATION_TECHNIQUES,
  vagueIndicators: VAGUE_PROMISE_INDICATORS
};
