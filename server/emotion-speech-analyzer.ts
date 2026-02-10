/**
 * Emotion-Aware Speech Analyzer for Persian TTS
 * سیستم تحلیل احساسات جزئی برای تولید صدای طبیعی
 * 
 * Instead of applying one flat emotion to the whole sentence,
 * this system breaks text into segments and assigns per-segment
 * prosody (rate, pitch, volume, pauses) based on emotional content.
 * 
 * This creates natural human-like speech where tone shifts within
 * a single sentence — just like real Persian conversation.
 */

export interface SegmentProsody {
  rate: string;
  pitch: string;
  volume: string;
}

export interface SpeechSegment {
  text: string;
  type: SegmentType;
  emotion: SegmentEmotion;
  prosody: SegmentProsody;
  breakBefore: number;
  breakAfter: number;
  emphasis: boolean;
}

export type SegmentType =
  | 'greeting'
  | 'introduction'
  | 'empathy'
  | 'debt_info'
  | 'number_amount'
  | 'date_time'
  | 'negotiation'
  | 'warning'
  | 'legal'
  | 'question'
  | 'filler'
  | 'commitment'
  | 'closing'
  | 'neutral';

export type SegmentEmotion =
  | 'warm'
  | 'soft'
  | 'clear'
  | 'firm'
  | 'serious'
  | 'hopeful'
  | 'gentle'
  | 'neutral'
  | 'emphatic';

const SEGMENT_PROSODY: Record<SegmentEmotion, SegmentProsody> = {
  warm:     { rate: '+3%',  pitch: '+6Hz',  volume: '+0%' },
  soft:     { rate: '-8%',  pitch: '-2Hz',  volume: '-8%' },
  clear:    { rate: '-12%', pitch: '+1Hz',  volume: '+5%' },
  firm:     { rate: '-10%', pitch: '-5Hz',  volume: '+8%' },
  serious:  { rate: '-15%', pitch: '-8Hz',  volume: '+5%' },
  hopeful:  { rate: '+0%',  pitch: '+4Hz',  volume: '+0%' },
  gentle:   { rate: '-5%',  pitch: '+2Hz',  volume: '-5%' },
  neutral:  { rate: '-3%',  pitch: '+0Hz',  volume: '+0%' },
  emphatic: { rate: '-6%',  pitch: '+3Hz',  volume: '+3%' },
};

interface PatternRule {
  pattern: RegExp;
  type: SegmentType;
  emotion: SegmentEmotion;
  breakBefore: number;
  breakAfter: number;
  emphasis: boolean;
}

const GREETING_PATTERNS: PatternRule[] = [
  { pattern: /سلام[^،.]*(?:[،.]|$)/,                   type: 'greeting', emotion: 'warm',   breakBefore: 0,   breakAfter: 350, emphasis: false },
  { pattern: /وقت[‌\s]*تون بخیر/,                       type: 'greeting', emotion: 'warm',   breakBefore: 0,   breakAfter: 300, emphasis: false },
  { pattern: /روز بخیر/,                                type: 'greeting', emotion: 'warm',   breakBefore: 0,   breakAfter: 300, emphasis: false },
  { pattern: /خوش[‌\s]*حالم/,                           type: 'greeting', emotion: 'warm',   breakBefore: 0,   breakAfter: 200, emphasis: false },
];

const INTRODUCTION_PATTERNS: PatternRule[] = [
  { pattern: /من\s+\S+\s+هستم/,                         type: 'introduction', emotion: 'clear', breakBefore: 100, breakAfter: 250, emphasis: false },
  { pattern: /از طرف بانک/,                              type: 'introduction', emotion: 'clear', breakBefore: 100, breakAfter: 200, emphasis: false },
  { pattern: /دنو هستم/,                                type: 'introduction', emotion: 'clear', breakBefore: 100, breakAfter: 250, emphasis: false },
  { pattern: /بانک شهر/,                                type: 'introduction', emotion: 'clear', breakBefore: 100, breakAfter: 200, emphasis: false },
];

const EMPATHY_PATTERNS: PatternRule[] = [
  { pattern: /متوجه[‌\s]*ام/,                           type: 'empathy', emotion: 'soft',    breakBefore: 200, breakAfter: 300, emphasis: false },
  { pattern: /درک می[‌\s]*کنم/,                         type: 'empathy', emotion: 'soft',    breakBefore: 200, breakAfter: 300, emphasis: false },
  { pattern: /شرایط[‌\s]*تون/,                          type: 'empathy', emotion: 'soft',    breakBefore: 150, breakAfter: 200, emphasis: false },
  { pattern: /سخت/,                                     type: 'empathy', emotion: 'soft',    breakBefore: 100, breakAfter: 200, emphasis: false },
  { pattern: /مشکل/,                                    type: 'empathy', emotion: 'soft',    breakBefore: 100, breakAfter: 200, emphasis: false },
  { pattern: /همدردی/,                                  type: 'empathy', emotion: 'soft',    breakBefore: 150, breakAfter: 250, emphasis: false },
  { pattern: /متأسفانه/,                                type: 'empathy', emotion: 'soft',    breakBefore: 200, breakAfter: 350, emphasis: false },
  { pattern: /نگران نباشید/,                            type: 'empathy', emotion: 'gentle',  breakBefore: 150, breakAfter: 250, emphasis: false },
  { pattern: /کمک[‌\s]*تون/,                            type: 'empathy', emotion: 'gentle',  breakBefore: 100, breakAfter: 200, emphasis: false },
];

const DEBT_PATTERNS: PatternRule[] = [
  { pattern: /بدهی/,                                    type: 'debt_info', emotion: 'clear',  breakBefore: 200, breakAfter: 300, emphasis: true },
  { pattern: /قسط/,                                     type: 'debt_info', emotion: 'clear',  breakBefore: 150, breakAfter: 250, emphasis: true },
  { pattern: /معوق/,                                    type: 'debt_info', emotion: 'clear',  breakBefore: 150, breakAfter: 250, emphasis: true },
  { pattern: /سررسید/,                                  type: 'debt_info', emotion: 'clear',  breakBefore: 200, breakAfter: 300, emphasis: true },
  { pattern: /پرداخت/,                                  type: 'debt_info', emotion: 'clear',  breakBefore: 150, breakAfter: 200, emphasis: true },
  { pattern: /مبلغ/,                                    type: 'debt_info', emotion: 'clear',  breakBefore: 200, breakAfter: 300, emphasis: true },
  { pattern: /تسویه/,                                   type: 'debt_info', emotion: 'clear',  breakBefore: 150, breakAfter: 250, emphasis: true },
];

const NUMBER_PATTERNS: PatternRule[] = [
  { pattern: /[\u06F0-\u06F9۰-۹0-9][,،\u06F0-\u06F9۰-۹0-9]*\s*(تومان|تومن|ریال|میلیون|هزار)/,
                                                          type: 'number_amount', emotion: 'emphatic', breakBefore: 250, breakAfter: 350, emphasis: true },
  { pattern: /(یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده|بیست|سی|چهل|پنجاه|صد)\s*(میلیون|هزار|تومان|تومن)/,
                                                          type: 'number_amount', emotion: 'emphatic', breakBefore: 250, breakAfter: 350, emphasis: true },
];

const DATE_PATTERNS: PatternRule[] = [
  { pattern: /تا\s*(?:تاریخ|روز|هفته|ماه)/,            type: 'date_time', emotion: 'clear',  breakBefore: 150, breakAfter: 250, emphasis: true },
  { pattern: /(?:فردا|پس[‌\s]*فردا|این هفته|هفته[‌\s]*آینده|تا آخر)/,
                                                          type: 'date_time', emotion: 'clear',  breakBefore: 150, breakAfter: 250, emphasis: true },
];

const WARNING_PATTERNS: PatternRule[] = [
  { pattern: /پیگیری حقوقی/,                            type: 'warning', emotion: 'serious', breakBefore: 300, breakAfter: 400, emphasis: true },
  { pattern: /مرحله بعدی/,                              type: 'warning', emotion: 'firm',    breakBefore: 250, breakAfter: 350, emphasis: true },
  { pattern: /ممکنه.*پرونده/,                           type: 'warning', emotion: 'serious', breakBefore: 300, breakAfter: 400, emphasis: true },
  { pattern: /عواقب/,                                   type: 'warning', emotion: 'serious', breakBefore: 300, breakAfter: 400, emphasis: true },
  { pattern: /اجرای[‌\s]*ثبت/,                          type: 'legal',   emotion: 'serious', breakBefore: 300, breakAfter: 400, emphasis: true },
];

const NEGOTIATION_PATTERNS: PatternRule[] = [
  { pattern: /پیشنهاد/,                                 type: 'negotiation', emotion: 'hopeful', breakBefore: 200, breakAfter: 300, emphasis: false },
  { pattern: /راه[‌\s]*حل/,                             type: 'negotiation', emotion: 'hopeful', breakBefore: 200, breakAfter: 300, emphasis: false },
  { pattern: /با هم/,                                   type: 'negotiation', emotion: 'hopeful', breakBefore: 100, breakAfter: 200, emphasis: false },
  { pattern: /تقسیط/,                                   type: 'negotiation', emotion: 'hopeful', breakBefore: 200, breakAfter: 300, emphasis: false },
  { pattern: /تخفیف/,                                   type: 'negotiation', emotion: 'hopeful', breakBefore: 200, breakAfter: 300, emphasis: true  },
  { pattern: /قدم به قدم/,                              type: 'negotiation', emotion: 'gentle', breakBefore: 150, breakAfter: 250, emphasis: false },
];

const COMMITMENT_PATTERNS: PatternRule[] = [
  { pattern: /قول/,                                     type: 'commitment', emotion: 'firm',    breakBefore: 200, breakAfter: 300, emphasis: true },
  { pattern: /تعهد/,                                    type: 'commitment', emotion: 'firm',    breakBefore: 200, breakAfter: 300, emphasis: true },
  { pattern: /ثبت می[‌\s]*کنم/,                         type: 'commitment', emotion: 'clear',   breakBefore: 150, breakAfter: 250, emphasis: true },
];

const FILLER_PATTERNS: PatternRule[] = [
  { pattern: /^ببینید/,                                 type: 'filler', emotion: 'gentle',  breakBefore: 0,   breakAfter: 400, emphasis: false },
  { pattern: /^راستش/,                                  type: 'filler', emotion: 'gentle',  breakBefore: 0,   breakAfter: 400, emphasis: false },
  { pattern: /^خب/,                                     type: 'filler', emotion: 'gentle',  breakBefore: 0,   breakAfter: 350, emphasis: false },
  { pattern: /^یعنی/,                                   type: 'filler', emotion: 'gentle',  breakBefore: 100, breakAfter: 300, emphasis: false },
  { pattern: /اجازه بدید/,                              type: 'filler', emotion: 'gentle',  breakBefore: 100, breakAfter: 350, emphasis: false },
];

const CLOSING_PATTERNS: PatternRule[] = [
  { pattern: /ممنون/,                                   type: 'closing', emotion: 'warm',   breakBefore: 200, breakAfter: 200, emphasis: false },
  { pattern: /خداحافظ/,                                 type: 'closing', emotion: 'warm',   breakBefore: 200, breakAfter: 0,   emphasis: false },
  { pattern: /روز خوبی/,                                type: 'closing', emotion: 'warm',   breakBefore: 200, breakAfter: 0,   emphasis: false },
  { pattern: /همکاری[‌\s]*تون/,                         type: 'closing', emotion: 'warm',   breakBefore: 150, breakAfter: 200, emphasis: false },
];

const QUESTION_PATTERN: PatternRule = {
  pattern: /؟/,
  type: 'question',
  emotion: 'gentle',
  breakBefore: 100,
  breakAfter: 400,
  emphasis: false,
};

const ALL_PATTERNS: PatternRule[] = [
  ...GREETING_PATTERNS,
  ...INTRODUCTION_PATTERNS,
  ...EMPATHY_PATTERNS,
  ...DEBT_PATTERNS,
  ...NUMBER_PATTERNS,
  ...DATE_PATTERNS,
  ...WARNING_PATTERNS,
  ...NEGOTIATION_PATTERNS,
  ...COMMITMENT_PATTERNS,
  ...FILLER_PATTERNS,
  ...CLOSING_PATTERNS,
];

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function detectSegmentType(text: string): { type: SegmentType; emotion: SegmentEmotion; breakBefore: number; breakAfter: number; emphasis: boolean } | null {
  for (const rule of ALL_PATTERNS) {
    if (rule.pattern.test(text)) {
      return {
        type: rule.type,
        emotion: rule.emotion,
        breakBefore: rule.breakBefore,
        breakAfter: rule.breakAfter,
        emphasis: rule.emphasis,
      };
    }
  }
  return null;
}

function splitIntoClauses(text: string): string[] {
  const parts = text.split(/([،؛.؟!]\s*)/);
  const clauses: string[] = [];
  let current = '';

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (/^[،؛.؟!]\s*$/.test(part)) {
      current += part;
      if (current.trim()) {
        clauses.push(current.trim());
      }
      current = '';
    } else {
      current += part;
    }
  }
  if (current.trim()) {
    clauses.push(current.trim());
  }
  return clauses;
}

function blendWithBaseEmotion(
  segmentProsody: SegmentProsody,
  baseEmotion: string,
  baseProsodyMap: Record<string, SegmentProsody>
): SegmentProsody {
  const baseProsody = baseProsodyMap[baseEmotion] || baseProsodyMap['neutral'] || segmentProsody;
  const blend = (segVal: string, baseVal: string, segWeight: number = 0.7): string => {
    const segNum = parseInt(segVal.match(/([+-]?\d+)/)?.[1] || '0', 10) * (segVal.includes('-') && !segVal.match(/[+-]/) ? -1 : 1);
    const baseNum = parseInt(baseVal.match(/([+-]?\d+)/)?.[1] || '0', 10) * (baseVal.includes('-') && !baseVal.match(/[+-]/) ? -1 : 1);
    const result = Math.round(segNum * segWeight + baseNum * (1 - segWeight));
    const suffix = segVal.replace(/[+-]?\d+/, '');
    return `${result >= 0 ? '+' : ''}${result}${suffix}`;
  };
  return {
    rate: blend(segmentProsody.rate, baseProsody.rate),
    pitch: blend(segmentProsody.pitch, baseProsody.pitch),
    volume: blend(segmentProsody.volume, baseProsody.volume),
  };
}

const BASE_EMOTION_MAP: Record<string, SegmentProsody> = {
  friendly:   { rate: '+2%',  pitch: '+5Hz',  volume: '+0%' },
  empathetic: { rate: '-8%',  pitch: '-2Hz',  volume: '-5%' },
  formal:     { rate: '-3%',  pitch: '+0Hz',  volume: '+3%' },
  firm:       { rate: '-10%', pitch: '-5Hz',   volume: '+8%' },
  warning:    { rate: '-15%', pitch: '-8Hz',   volume: '+10%' },
  serious:    { rate: '-12%', pitch: '-6Hz',   volume: '+5%' },
  angry:      { rate: '-3%',  pitch: '+3Hz',   volume: '+12%' },
  neutral:    { rate: '-2%',  pitch: '+0Hz',   volume: '+0%' },
};

export function analyzeTextEmotion(text: string, baseEmotion: string = 'formal'): SpeechSegment[] {
  const clauses = splitIntoClauses(text);
  const segments: SpeechSegment[] = [];

  for (const clause of clauses) {
    const detection = detectSegmentType(clause);
    const isQuestion = /؟/.test(clause);

    let emotion: SegmentEmotion = detection?.emotion || 'neutral';
    let type: SegmentType = detection?.type || 'neutral';
    let breakBefore = detection?.breakBefore || 100;
    let breakAfter = detection?.breakAfter || 200;
    let emphasis = detection?.emphasis || false;

    if (isQuestion && !detection) {
      type = 'question';
      emotion = 'gentle';
      breakAfter = 400;
    }

    if (isQuestion) {
      breakAfter = Math.max(breakAfter, 350);
    }

    const rawProsody = SEGMENT_PROSODY[emotion];
    const blendedProsody = blendWithBaseEmotion(rawProsody, baseEmotion, BASE_EMOTION_MAP);

    segments.push({
      text: clause,
      type,
      emotion,
      prosody: blendedProsody,
      breakBefore: segments.length === 0 ? 0 : breakBefore,
      breakAfter,
      emphasis,
    });
  }

  return segments;
}

export function buildSegmentedSSML(
  segments: SpeechSegment[],
  voiceName: string,
  lang: string = 'fa-IR'
): string {
  let ssmlBody = '';

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];

    if (seg.breakBefore > 0) {
      ssmlBody += `<break time="${seg.breakBefore}ms"/>`;
    }

    const escapedText = escapeXml(seg.text);

    ssmlBody += `<prosody rate="${seg.prosody.rate}" pitch="${seg.prosody.pitch}" volume="${seg.prosody.volume}">`;
    ssmlBody += escapedText;
    ssmlBody += `</prosody>`;

    if (seg.breakAfter > 0 && i < segments.length - 1) {
      ssmlBody += `<break time="${seg.breakAfter}ms"/>`;
    }
  }

  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}"><voice name="${voiceName}">${ssmlBody}</voice></speak>`;

  return ssml;
}

export function generateEmotionalSSML(
  text: string,
  voiceName: string,
  baseEmotion: string = 'formal'
): { ssml: string; segments: SpeechSegment[] } {
  const segments = analyzeTextEmotion(text, baseEmotion);
  const ssml = buildSegmentedSSML(segments, voiceName);

  return { ssml, segments };
}
