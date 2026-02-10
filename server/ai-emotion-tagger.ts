import Groq from 'groq-sdk';

let groqClient: Groq | null = null;

function getGroq(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  if (!groqClient) {
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

export interface CustomerEmotionAnalysis {
  customerEmotion: string;
  customerIntensity: 'low' | 'medium' | 'high';
  recommendedAiTone: string;
  emotionTag: string;
  contextTag: string;
  reasoning: string;
}

const EMOTION_TAG_PROMPT = `تو یک تحلیلگر احساسات حرفه‌ای برای مکالمات وصول مطالبات بانکی هستی.

وظیفه تو:
۱. تحلیل دقیق احساس مشتری از پیام فارسی
۲. تعیین لحن مناسب و متنوع برای پاسخ AI
۳. تولید تگ احساسی رسمی ElevenLabs V3

تگ‌های احساسی رسمی ElevenLabs V3 (فقط از اینها استفاده کن):

🎭 احساسات:
[happy] [sad] [excited] [angry] [nervous] [calm] [frustrated] [curious] [sarcastic] [crying] [tired] [thoughtful] [sorrowful]

🗣️ واکنش‌های غیرکلامی:
[laughs] [giggles] [chuckles] [sighs] [gasps] [gulps] [exhales]

📣 سبک گفتار:
[whispers] [shouting] [quietly] [loudly] [hesitates] [pauses] [stammers] [slow]

قوانین احساسی - از تنوع بالا استفاده کن:

جدیت و قاطعیت (وقتی AI باید جدی باشه):
- "[frustrated] [slow]" → وقتی مشتری مکرراً طفره میره
- "[angry] [slow]" → وقتی AI باید قاطعانه صحبت کنه
- "[sorrowful] [slow]" → وقتی هشدار حقوقی لازمه
- "[tired] [sighs]" → وقتی AI از تکرار کلافه شده

بدخلقی و کلافگی (وقتی مشتری همکاری نمیکنه):
- "[frustrated] [exhales]" → نشان دادن کلافگی
- "[frustrated] [sighs]" → خسته شدن از تکرار
- "[angry] [quietly]" → خشم کنترل شده
- "[sarcastic] [calm]" → طعنه ملایم
- "[tired] [exhales]" → بی‌حوصلگی

همدلی و غم:
- "[sad] [sighs]" → غمگین برای وضعیت مشتری
- "[sad] [quietly]" → همدلی عمیق
- "[thoughtful] [pauses]" → فکر کردن
- "[sorrowful] [quietly]" → اندوه
- "[crying] [whispers]" → احساس شدید

شادی و انرژی:
- "[happy] [excited]" → خوشحالی از همکاری
- "[happy] [chuckles]" → شوخ‌طبعی
- "[excited] [laughs]" → ذوق‌زدگی
- "[curious] [happy]" → کنجکاوی مثبت

اضطراب و فوریت:
- "[nervous] [stammers]" → استرس
- "[nervous] [gasps]" → شوکه شدن
- "[nervous] [slow]" → نگرانی کنترل شده

قوانین مهم:
- مشتری عصبانی → AI آرام و کنترل‌شده باشه: [calm] [quietly] یا [calm] [sighs] پاسخ بده
- مشتری غمگین → AI همدل باشه: [sad] [sighs] یا [thoughtful] [pauses] پاسخ بده
- مشتری همکار → AI شاد باشه: [happy] [excited] یا [happy] [chuckles] پاسخ بده
- مشتری طفره‌زن → AI کلافه ولی مؤدب: [tired] [exhales] یا [frustrated] [sighs] پاسخ بده
- مشتری بی‌ادب → AI محکم ولی آرام: [calm] [slow] یا [sorrowful] [slow] پاسخ بده
- هشدار حقوقی → AI جدی: [sorrowful] [slow] پاسخ بده
- شروع مکالمه → AI گرم: [calm] [happy] پاسخ بده
- ارائه راه‌حل → AI مشتاق: [curious] [happy] پاسخ بده
- تکرار بی‌نتیجه → AI خسته: [tired] [exhales] یا [frustrated] [sighs] پاسخ بده
- هر بار تگ متفاوتی انتخاب کن تا مکالمه تکراری نشه!
- هرگز از [angry] برای لحن AI استفاده نکن - AI همیشه آرام و حرفه‌ای صحبت می‌کنه

خروجی JSON:
{
  "customerEmotion": "angry|sad|anxious|defensive|cooperative|evasive|confused|neutral|frustrated|threatening|rude|dismissive",
  "customerIntensity": "low|medium|high",
  "recommendedAiTone": "friendly|empathetic|formal|firm|warning|legal_warning|concerned|reassuring|disappointed|urgent|frustrated|irritated|serious|exasperated",
  "emotionTag": "[تگ رسمی ElevenLabs]",
  "contextTag": "first_greeting|after_anger|after_refusal|showing_solution|debt_amount|payment_deadline|final_warning|closing_positive|closing_neutral|repeated_evasion|rude_customer|escalation",
  "reasoning": "توضیح کوتاه فارسی"
}`;

export async function analyzeCustomerEmotionForTTS(
  customerMessage: string,
  aiResponse: string,
  conversationHistory: Array<{ role: string; content: string }> = [],
  currentStage: string = 'negotiation'
): Promise<CustomerEmotionAnalysis> {
  const groq = getGroq();
  
  if (!groq) {
    return getDefaultEmotionAnalysis(customerMessage, currentStage);
  }

  try {
    const recentHistory = conversationHistory.slice(-4).map(m => 
      `${m.role === 'user' ? 'مشتری' : 'AI'}: ${m.content.substring(0, 100)}`
    ).join('\n');

    const userPrompt = `تاریخچه اخیر:
${recentHistory}

پیام جدید مشتری: "${customerMessage}"
پاسخ AI: "${aiResponse.substring(0, 150)}"
مرحله مکالمه: ${currentStage}

تحلیل احساسات مشتری و تگ احساسی رسمی ElevenLabs V3 مناسب برای صدای پاسخ AI را بده:`;

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: EMOTION_TAG_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 200,
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);

    console.log(`[AI-Emotion] Customer: ${parsed.customerEmotion}(${parsed.customerIntensity}), AI tone: ${parsed.recommendedAiTone}, tag: ${parsed.emotionTag}`);

    return {
      customerEmotion: parsed.customerEmotion || 'neutral',
      customerIntensity: parsed.customerIntensity || 'medium',
      recommendedAiTone: parsed.recommendedAiTone || 'formal',
      emotionTag: parsed.emotionTag || '[calm]',
      contextTag: parsed.contextTag || '',
      reasoning: parsed.reasoning || '',
    };
  } catch (err) {
    console.error('[AI-Emotion] Groq analysis failed:', (err as Error).message);
    return getDefaultEmotionAnalysis(customerMessage, currentStage);
  }
}

function getDefaultEmotionAnalysis(customerMessage: string, stage: string): CustomerEmotionAnalysis {
  const msg = customerMessage.toLowerCase();
  
  if (/عصبانی|حرصم|اعصابم|بیخود|مزخرف|گم شو|ول کن|خفه شو|بی‌شعور/i.test(msg)) {
    return {
      customerEmotion: 'angry',
      customerIntensity: 'high',
      recommendedAiTone: 'firm',
      emotionTag: '[calm] [quietly] [sighs]',
      contextTag: 'after_anger',
      reasoning: 'مشتری عصبانی - آرامش و قاطعیت',
    };
  }

  if (/به تو چه|برو بابا|اصلا|هرچی|بیخیال|ولش کن|مسخره/i.test(msg)) {
    return {
      customerEmotion: 'rude',
      customerIntensity: 'high',
      recommendedAiTone: 'firm',
      emotionTag: '[calm] [slow]',
      contextTag: 'rude_customer',
      reasoning: 'مشتری بی‌ادب - محکم ولی آرام',
    };
  }
  
  if (/نمی‌تونم|ندارم|مشکل دارم|سخته|نمیتونم|پول ندارم/i.test(msg)) {
    return {
      customerEmotion: 'sad',
      customerIntensity: 'medium',
      recommendedAiTone: 'empathetic',
      emotionTag: '[sad] [sighs]',
      contextTag: 'showing_solution',
      reasoning: 'مشتری در مضیقه - نیاز به همدلی',
    };
  }
  
  if (/نمی‌خوام|نه|ولم کن|زنگ نزن|کاری ندارم/i.test(msg)) {
    return {
      customerEmotion: 'defensive',
      customerIntensity: 'medium',
      recommendedAiTone: 'frustrated',
      emotionTag: '[tired] [exhales]',
      contextTag: 'after_refusal',
      reasoning: 'مشتری امتناع کرده - نشان دادن بی‌حوصلگی',
    };
  }
  
  if (/باشه|حتماً|قبوله|پرداخت می‌کنم|میام|درست می‌کنم/i.test(msg)) {
    return {
      customerEmotion: 'cooperative',
      customerIntensity: 'medium',
      recommendedAiTone: 'friendly',
      emotionTag: '[happy] [excited]',
      contextTag: 'closing_positive',
      reasoning: 'مشتری همکاری می‌کند - تشویق و تشکر',
    };
  }

  if (/نمی‌دونم|یعنی چی|متوجه نشدم|چه جوری/i.test(msg)) {
    return {
      customerEmotion: 'confused',
      customerIntensity: 'low',
      recommendedAiTone: 'reassuring',
      emotionTag: '[calm] [curious]',
      contextTag: 'showing_solution',
      reasoning: 'مشتری سردرگم - نیاز به توضیح واضح',
    };
  }

  if (/بعداً|فردا|الان نمیشه|وقت ندارم|بعد زنگ بزن/i.test(msg)) {
    return {
      customerEmotion: 'evasive',
      customerIntensity: 'medium',
      recommendedAiTone: 'exasperated',
      emotionTag: '[tired] [sighs]',
      contextTag: 'repeated_evasion',
      reasoning: 'مشتری طفره‌زن - نشان دادن کلافگی',
    };
  }

  if (stage === 'opening') {
    return {
      customerEmotion: 'neutral',
      customerIntensity: 'low',
      recommendedAiTone: 'formal',
      emotionTag: '[calm] [happy]',
      contextTag: 'first_greeting',
      reasoning: 'شروع مکالمه - لحن رسمی و دوستانه',
    };
  }

  return {
    customerEmotion: 'neutral',
    customerIntensity: 'low',
    recommendedAiTone: 'formal',
    emotionTag: '[calm]',
    contextTag: '',
    reasoning: 'حالت عادی',
  };
}
