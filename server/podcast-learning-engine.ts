/**
 * Podcast Learning Engine - یادگیری از پادکست
 * 
 * این موتور فایل‌های صوتی پادکست را تحلیل می‌کند و الگوهای:
 * - احساسی (emotion patterns)
 * - آهنگین (prosody patterns)
 * - تکنیک‌های مکالمه (conversation techniques)
 * - عبارات موثر (effective phrases)
 * را استخراج و ذخیره می‌کند.
 */

import { GoogleGenAI } from "@google/genai";
import type { InsertPodcastLearning } from "@shared/schema";

// Initialize Gemini client for audio analysis
const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

// === TYPES ===

export interface PodcastAnalysisResult {
  title: string;
  description: string;
  duration?: number;
  emotionBreakdown: EmotionSegment[];
  dominantEmotion: string;
  emotionalRange: 'monotone' | 'varied' | 'dynamic';
  voiceCharacteristics: VoiceCharacteristics;
  prosodyPatterns: ProsodyPattern[];
  effectivePhrases: EffectivePhrase[];
  conversationTechniques: ConversationTechnique[];
  culturalElements: CulturalElement[];
  liaisonPatterns?: LiaisonPattern[];
  streetPronunciations?: StreetPronunciationPattern[];
  wordFlowPatterns?: WordFlowPattern[];
  dialectStyle: string;
  formalityLevel: string;
  qualityScore: number;
  applicableScenarios: string[];
  tags: string[];
}

export interface EmotionSegment {
  emotion: string;
  persianLabel: string;
  percentage: number;
  timestamps: { start: number; end: number }[];
}

export interface VoiceCharacteristics {
  averagePitch: 'low' | 'medium' | 'high';
  pitchVariation: 'stable' | 'moderate' | 'dynamic';
  speakingRate: 'slow' | 'normal' | 'fast';
  pausePatterns: 'frequent_pauses' | 'moderate_pauses' | 'minimal_pauses';
  emphasisStyle: 'strong' | 'moderate' | 'subtle';
  clarity: 'clear' | 'moderate' | 'unclear';
}

export interface ProsodyPattern {
  pattern: string;
  description: string;
  examplePhrases: string[];
  frequency: number;
}

export interface EffectivePhrase {
  phrase: string;
  context: string;
  emotionalImpact: string;
  useCase: 'empathy' | 'negotiation' | 'closing' | 'greeting' | 'persuasion';
}

export interface ConversationTechnique {
  technique: string;
  persianName: string;
  description: string;
  examples: string[];
  effectiveness: number;
}

export interface CulturalElement {
  element: string;
  type: 'proverb' | 'idiom' | 'reference' | 'politeness';
  context: string;
  usage: string;
}

// === NEW: LIAISON AND STREET PRONUNCIATION PATTERNS ===

export interface LiaisonPattern {
  sourceBigram: string;
  phoneticRealization: string;
  description: string;
  emotionContext: string[];
  useCase: 'casual' | 'empathy' | 'negotiation' | 'all';
  confidence: number;
  examples: string[];
}

export interface StreetPronunciationPattern {
  formal: string;
  street: string;
  phoneticHint: string;
  context: 'tehrani' | 'colloquial' | 'youth' | 'all';
  frequency: 'common' | 'occasional' | 'rare';
  emotionalTone: string[];
}

export interface WordFlowPattern {
  pattern: string;
  description: string;
  beforePause: boolean;
  afterPause: boolean;
  pitchContour: 'rising' | 'falling' | 'flat' | 'dip';
  stretchMarker: boolean;
  examples: string[];
}

// === PERSIAN EMOTION LABELS ===

const PERSIAN_EMOTIONS: Record<string, string> = {
  'calm': 'آرام',
  'empathy': 'همدلانه',
  'stress': 'استرس‌دار',
  'anger_low': 'ناراحت',
  'anger_high': 'عصبانی',
  'hesitation': 'مردد',
  'confidence': 'مطمئن',
  'despair': 'ناامید',
  'joy': 'شاد',
  'sadness': 'غمگین',
  'surprise': 'متعجب',
  'neutral': 'خنثی',
  'persuasive': 'متقاعدکننده',
  'authoritative': 'قاطع',
  'friendly': 'دوستانه',
};

// === ANALYSIS PROMPTS ===

const AUDIO_ANALYSIS_PROMPT = `
تو یک متخصص تحلیل صوتی و آموزش هوش مصنوعی هستی. این فایل صوتی از یک پادکست فارسی است.

لطفاً این فایل صوتی را تحلیل کن و اطلاعات زیر را به صورت JSON استخراج کن:

1. **emotionBreakdown**: تفکیک احساسات در طول صدا
   - هر احساس: emotion (انگلیسی)، persianLabel (فارسی)، percentage (درصد زمان)
   - احساسات: calm, empathy, stress, anger_low, anger_high, hesitation, confidence, despair, joy, sadness, persuasive, authoritative, friendly

2. **dominantEmotion**: احساس غالب در کل صدا

3. **emotionalRange**: monotone (یکنواخت) | varied (متنوع) | dynamic (پویا)

4. **voiceCharacteristics**: ویژگی‌های صدا
   - averagePitch: low | medium | high
   - pitchVariation: stable | moderate | dynamic
   - speakingRate: slow | normal | fast
   - pausePatterns: frequent_pauses | moderate_pauses | minimal_pauses
   - emphasisStyle: strong | moderate | subtle
   - clarity: clear | moderate | unclear

5. **prosodyPatterns**: الگوهای آهنگین صدا
   - pattern: نام الگو (مثلاً "تأکید روی کلمات کلیدی")
   - description: توضیح
   - examplePhrases: عبارات نمونه
   - frequency: تعداد تکرار

6. **liaisonPatterns**: الگوهای اتصال کلمات (چگونه کلمات به هم متصل می‌شوند در گفتار روان)
   - sourceBigram: دو کلمه که به هم متصل می‌شوند (مثلاً "من هم" → "منم")
   - phoneticRealization: تلفظ واقعی در گفتار
   - description: توضیح نحوه اتصال
   - emotionContext: در چه احساساتی استفاده می‌شود
   - useCase: casual | empathy | negotiation | all
   - confidence: 0-100
   - examples: مثال‌های کاربردی

7. **streetPronunciations**: تلفظ‌های کوچه خیابانی تهرانی
   - formal: شکل رسمی کلمه
   - street: شکل محاوره‌ای/خیابانی
   - phoneticHint: راهنمای تلفظ
   - context: tehrani | colloquial | youth | all
   - frequency: common | occasional | rare
   - emotionalTone: تن احساسی مناسب

8. **wordFlowPatterns**: الگوهای جریان کلمات (ریتم و آهنگ گفتار)
   - pattern: الگوی جریان
   - description: توضیح
   - beforePause: آیا قبلش مکث می‌شود
   - afterPause: آیا بعدش مکث می‌شود
   - pitchContour: rising | falling | flat | dip
   - stretchMarker: آیا کشیده می‌شود
   - examples: مثال‌ها

9. **effectivePhrases**: عبارات موثر برای استفاده در مکالمات
   - phrase: عبارت
   - context: زمینه استفاده
   - emotionalImpact: تأثیر احساسی
   - useCase: empathy | negotiation | closing | greeting | persuasion

7. **conversationTechniques**: تکنیک‌های مکالمه‌ای
   - technique: نام تکنیک (انگلیسی)
   - persianName: نام فارسی
   - description: توضیح
   - examples: مثال‌ها
   - effectiveness: 0-100 میزان تأثیر

8. **culturalElements**: عناصر فرهنگی ایرانی
   - element: عنصر
   - type: proverb | idiom | reference | politeness
   - context: زمینه
   - usage: نحوه استفاده

9. **dialectStyle**: tehrani | formal | informal | academic

10. **formalityLevel**: very_formal | formal | casual | informal

11. **qualityScore**: 0-100 کیفیت کلی برای یادگیری

12. **applicableScenarios**: سناریوهای کاربردی (مثل "وصول مطالبات"، "مذاکره"، "همدلی")

13. **tags**: تگ‌های مرتبط

پاسخ را فقط به صورت JSON بده بدون هیچ توضیح اضافی.
`;

const TEXT_ANALYSIS_PROMPT = `
تو یک متخصص تحلیل مکالمات فارسی هستی. این متن از یک پادکست است.

لطفاً این متن را تحلیل کن و اطلاعات زیر را به صورت JSON استخراج کن:

متن: {{TRANSCRIPT}}

1. **emotionBreakdown**: تفکیک احساسات در متن (بر اساس لحن نوشتاری)
2. **dominantEmotion**: احساس غالب
3. **effectivePhrases**: عبارات موثر برای وصول مطالبات
4. **conversationTechniques**: تکنیک‌های مکالمه‌ای شناسایی شده
5. **culturalElements**: عناصر فرهنگی ایرانی (ضرب‌المثل، اصطلاح، تعارف)
6. **dialectStyle**: سبک گویش
7. **formalityLevel**: سطح رسمیت
8. **qualityScore**: کیفیت برای یادگیری AI وصول مطالبات (0-100)
9. **applicableScenarios**: سناریوهای کاربردی
10. **tags**: تگ‌ها

پاسخ را فقط به صورت JSON بده.
`;

// === MAIN ANALYSIS FUNCTIONS ===

/**
 * Analyze audio from a URL and extract learning patterns
 */
export async function analyzeAudioFromUrl(
  audioUrl: string,
  title: string,
  description?: string
): Promise<PodcastAnalysisResult> {
  try {
    // Fetch audio data from URL
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      throw new Error(`Failed to fetch audio: ${audioResponse.status}`);
    }
    
    const audioBuffer = await audioResponse.arrayBuffer();
    const audioBase64 = Buffer.from(audioBuffer).toString('base64');
    
    // Determine MIME type from URL or response
    const contentType = audioResponse.headers.get('content-type') || 'audio/mpeg';
    const mimeType = getMimeType(audioUrl, contentType);
    
    // Check size - Gemini has 8MB limit for inline data
    const sizeInMB = audioBuffer.byteLength / (1024 * 1024);
    if (sizeInMB > 8) {
      // For large files, analyze in chunks or use transcript-only analysis
      console.log(`Audio file is ${sizeInMB.toFixed(2)}MB - using transcript analysis`);
      return await analyzeWithTranscript(audioBase64, mimeType, title, description);
    }
    
    // Use Gemini to analyze audio
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: audioBase64,
              },
            },
            {
              text: AUDIO_ANALYSIS_PROMPT,
            },
          ],
        },
      ],
    });
    
    const textContent = response.text || "";
    const analysisResult = parseAnalysisResponse(textContent, title, description);
    
    return analysisResult;
  } catch (error) {
    console.error("Error analyzing audio:", error);
    throw error;
  }
}

/**
 * Analyze audio that's already base64 encoded
 */
export async function analyzeAudioFromBase64(
  audioBase64: string,
  mimeType: string,
  title: string,
  description?: string
): Promise<PodcastAnalysisResult> {
  try {
    // Check size
    const sizeInMB = (audioBase64.length * 3 / 4) / (1024 * 1024);
    if (sizeInMB > 8) {
      return await analyzeWithTranscript(audioBase64, mimeType, title, description);
    }
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: audioBase64,
              },
            },
            {
              text: AUDIO_ANALYSIS_PROMPT,
            },
          ],
        },
      ],
    });
    
    const textContent = response.text || "";
    return parseAnalysisResponse(textContent, title, description);
  } catch (error) {
    console.error("Error analyzing audio from base64:", error);
    throw error;
  }
}

/**
 * For large files, first transcribe then analyze the text
 */
async function analyzeWithTranscript(
  audioBase64: string,
  mimeType: string,
  title: string,
  description?: string
): Promise<PodcastAnalysisResult> {
  // First, get transcript from audio
  const transcriptResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: audioBase64,
            },
          },
          {
            text: "لطفاً این فایل صوتی فارسی را به متن تبدیل کن. فقط متن را بنویس بدون توضیح اضافی.",
          },
        ],
      },
    ],
  });
  
  const transcript = transcriptResponse.text || "";
  
  // Then analyze the transcript
  return await analyzeTranscript(transcript, title, description);
}

/**
 * Analyze a text transcript
 */
export async function analyzeTranscript(
  transcript: string,
  title: string,
  description?: string
): Promise<PodcastAnalysisResult> {
  const prompt = TEXT_ANALYSIS_PROMPT.replace('{{TRANSCRIPT}}', transcript);
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });
  
  const textContent = response.text || "";
  return parseAnalysisResponse(textContent, title, description);
}

// === HELPER FUNCTIONS ===

function getMimeType(url: string, contentType: string): string {
  const ext = url.split('.').pop()?.toLowerCase();
  
  const mimeTypes: Record<string, string> = {
    'mp3': 'audio/mpeg',
    'wav': 'audio/wav',
    'ogg': 'audio/ogg',
    'm4a': 'audio/mp4',
    'flac': 'audio/flac',
    'webm': 'audio/webm',
  };
  
  if (ext && mimeTypes[ext]) {
    return mimeTypes[ext];
  }
  
  return contentType.includes('audio') ? contentType : 'audio/mpeg';
}

function parseAnalysisResponse(
  responseText: string,
  title: string,
  description?: string
): PodcastAnalysisResult {
  try {
    // Extract JSON from response (may have markdown code blocks)
    let jsonStr = responseText;
    const jsonMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }
    
    const parsed = JSON.parse(jsonStr.trim());
    
    // Ensure all required fields have defaults
    return {
      title: title || parsed.title || 'پادکست بدون عنوان',
      description: description || parsed.description || '',
      duration: parsed.duration,
      emotionBreakdown: parsed.emotionBreakdown || getDefaultEmotionBreakdown(),
      dominantEmotion: parsed.dominantEmotion || 'neutral',
      emotionalRange: parsed.emotionalRange || 'varied',
      voiceCharacteristics: parsed.voiceCharacteristics || getDefaultVoiceCharacteristics(),
      prosodyPatterns: parsed.prosodyPatterns || [],
      effectivePhrases: parsed.effectivePhrases || [],
      conversationTechniques: parsed.conversationTechniques || [],
      culturalElements: parsed.culturalElements || [],
      dialectStyle: parsed.dialectStyle || 'tehrani',
      formalityLevel: parsed.formalityLevel || 'formal',
      qualityScore: parsed.qualityScore || 50,
      applicableScenarios: parsed.applicableScenarios || ['وصول مطالبات'],
      tags: parsed.tags || ['پادکست', 'فارسی'],
    };
  } catch (error) {
    console.error("Error parsing analysis response:", error);
    console.error("Response text:", responseText);
    
    // Return default structure
    return getDefaultAnalysisResult(title, description);
  }
}

function getDefaultEmotionBreakdown(): EmotionSegment[] {
  return [
    { emotion: 'neutral', persianLabel: 'خنثی', percentage: 50, timestamps: [] },
    { emotion: 'calm', persianLabel: 'آرام', percentage: 30, timestamps: [] },
    { emotion: 'confidence', persianLabel: 'مطمئن', percentage: 20, timestamps: [] },
  ];
}

function getDefaultVoiceCharacteristics(): VoiceCharacteristics {
  return {
    averagePitch: 'medium',
    pitchVariation: 'moderate',
    speakingRate: 'normal',
    pausePatterns: 'moderate_pauses',
    emphasisStyle: 'moderate',
    clarity: 'clear',
  };
}

function getDefaultAnalysisResult(title: string, description?: string): PodcastAnalysisResult {
  return {
    title: title || 'پادکست',
    description: description || '',
    emotionBreakdown: getDefaultEmotionBreakdown(),
    dominantEmotion: 'neutral',
    emotionalRange: 'varied',
    voiceCharacteristics: getDefaultVoiceCharacteristics(),
    prosodyPatterns: [],
    effectivePhrases: [],
    conversationTechniques: [],
    culturalElements: [],
    dialectStyle: 'tehrani',
    formalityLevel: 'formal',
    qualityScore: 50,
    applicableScenarios: ['وصول مطالبات'],
    tags: ['پادکست', 'فارسی'],
  };
}

// === CONVERT TO DATABASE FORMAT ===

export function toInsertPodcastLearning(
  sourceUrl: string,
  result: PodcastAnalysisResult
): InsertPodcastLearning {
  return {
    sourceUrl,
    title: result.title,
    description: result.description,
    duration: result.duration,
    language: 'fa',
    emotionBreakdown: result.emotionBreakdown,
    dominantEmotion: result.dominantEmotion,
    emotionalRange: result.emotionalRange,
    voiceCharacteristics: result.voiceCharacteristics,
    prosodyPatterns: result.prosodyPatterns,
    effectivePhrases: result.effectivePhrases,
    conversationTechniques: result.conversationTechniques,
    culturalElements: result.culturalElements,
    dialectStyle: result.dialectStyle,
    formalityLevel: result.formalityLevel,
    qualityScore: result.qualityScore,
    applicableScenarios: result.applicableScenarios,
    tags: result.tags,
  };
}

// === GENERATE LEARNING PROMPT ENHANCEMENT ===

/**
 * Generate a MANDATORY prompt enhancement based on learned podcast patterns
 * This creates imperative instructions that MUST be followed by the AI
 */
export function generateLearnedPatternsPrompt(
  learnings: Array<{
    effectivePhrases?: Array<{ phrase: string; context: string; emotionalImpact: string; useCase: string }>;
    conversationTechniques?: Array<{ technique: string; persianName: string; description: string; examples: string[]; effectiveness: number }>;
    culturalElements?: Array<{ element: string; type: string; context: string; usage: string }>;
    prosodyPatterns?: Array<{ pattern: string; description: string; examplePhrases: string[]; frequency: number }>;
  }>
): string {
  const allPhrases: Array<{ phrase: string; context: string; emotionalImpact: string; useCase: string }> = [];
  const allTechniques: Array<{ technique: string; persianName: string; description: string; examples: string[]; effectiveness: number }> = [];
  const allCulturalElements: Array<{ element: string; type: string; context: string; usage: string }> = [];
  
  for (const learning of learnings) {
    if (learning.effectivePhrases) allPhrases.push(...learning.effectivePhrases);
    if (learning.conversationTechniques) allTechniques.push(...learning.conversationTechniques);
    if (learning.culturalElements) allCulturalElements.push(...learning.culturalElements);
  }
  
  if (allPhrases.length === 0 && allTechniques.length === 0 && allCulturalElements.length === 0) {
    return '';
  }
  
  // Sort by effectiveness/impact and take top items
  const topPhrases = allPhrases.slice(0, 6);
  const topTechniques = allTechniques.sort((a, b) => (b.effectiveness || 0) - (a.effectiveness || 0)).slice(0, 3);
  const topCulturalElements = allCulturalElements.slice(0, 3);
  
  let prompt = `
<<سبک_اجباری_پادکست>>
⚠️ دستورات اجباری لحن و سبک مکالمه - باید رعایت شود:

`;

  if (topPhrases.length > 0) {
    prompt += `✅ عبارات اجباری - حداقل ۲ تا از اینها را در پاسخت استفاده کن:
`;
    for (const phrase of topPhrases) {
      prompt += `• "${phrase.phrase}"
`;
    }
    prompt += `
`;
  }
  
  if (topTechniques.length > 0) {
    prompt += `✅ تکنیک اجباری - از این روش‌ها استفاده کن:
`;
    for (const tech of topTechniques) {
      const examples = tech.examples?.slice(0, 2) || [];
      prompt += `• ${tech.persianName}: ${tech.description}
`;
      if (examples.length > 0) {
        prompt += `  مثال: "${examples[0]}"
`;
      }
    }
    prompt += `
`;
  }
  
  if (topCulturalElements.length > 0) {
    prompt += `✅ عناصر فرهنگی اجباری - اینها را در مکالمه بگنجان:
`;
    for (const elem of topCulturalElements) {
      prompt += `• ${elem.element}: ${elem.usage}
`;
    }
    prompt += `
`;
  }

  prompt += `🎯 قوانین اجباری سبک:
1. لحن تهرانی و خودمانی داشته باش
2. از کلمات رسمی و خشک استفاده نکن
3. حداقل ۲ عبارت از لیست بالا در پاسخت باشه
4. طبیعی و انسانی صحبت کن، نه ربات‌وار
5. از فیلرهای طبیعی مثل "خب"، "ببین"، "راستش" استفاده کن

<</سبک_اجباری_پادکست>>
`;
  
  return prompt;
}
