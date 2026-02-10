import { ElevenLabsClient } from 'elevenlabs';
import type { SpeechSegment, SegmentEmotion, SegmentType } from './emotion-speech-analyzer';

let cachedApiKey: string | null = null;

async function getConnectorApiKey(): Promise<string> {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? 'repl ' + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
    ? 'depl ' + process.env.WEB_REPL_RENEWAL
    : null;

  if (!xReplitToken || !hostname) {
    throw new Error('Replit connector environment not available');
  }

  const data = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=elevenlabs',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken,
      },
    }
  ).then((res) => res.json());

  const item = data.items?.[0];
  if (!item || !item.settings?.api_key) {
    throw new Error('ElevenLabs connector not configured');
  }
  return item.settings.api_key;
}

async function getApiKey(): Promise<string> {
  if (cachedApiKey) return cachedApiKey;

  if (process.env.ELEVENLABS_API_KEY) {
    cachedApiKey = process.env.ELEVENLABS_API_KEY;
    console.log('[ElevenLabs] Using user-provided API key');
    return cachedApiKey;
  }

  try {
    cachedApiKey = await getConnectorApiKey();
    console.log('[ElevenLabs] Using Replit connector API key');
    return cachedApiKey;
  } catch (err) {
    throw new Error('کلید API ایلون‌لبز تنظیم نشده. لطفاً از تنظیمات برنامه کلید ELEVENLABS_API_KEY را وارد کنید.');
  }
}

export async function getElevenLabsClient() {
  const apiKey = await getApiKey();
  return new ElevenLabsClient({ apiKey });
}

export async function getElevenLabsApiKey() {
  return await getApiKey();
}

export function clearApiKeyCache() {
  cachedApiKey = null;
}

export const ELEVENLABS_VOICES: Record<string, { id: string; name: string; description: string }> = {
  female: {
    id: 'Xb7hH8MSUJpSbSDYk0k2',
    name: 'Alice',
    description: 'Clear, Engaging, Expressive - Persian Female',
  },
  male: {
    id: 'pqHfZKP75CvOlQylNhV4',
    name: 'Bill',
    description: 'Wise, Mature, Calm - Persian Male',
  },
};

export const ELEVENLABS_MODELS = {
  quality: 'eleven_multilingual_v2',
  fast: 'eleven_flash_v2_5',
  expressive: 'eleven_v3',
};

const EMOTION_AUDIO_TAGS: Record<SegmentEmotion, string> = {
  warm:     '[happy] [chuckles]',
  soft:     '[sad] [quietly]',
  clear:    '[calm]',
  firm:     '[calm] [slow]',
  serious:  '[sorrowful] [slow]',
  hopeful:  '[happy] [excited]',
  gentle:   '[calm] [quietly]',
  neutral:  '[calm]',
  emphatic: '[excited] [loudly]',
};

const SEGMENT_TYPE_TAGS: Partial<Record<SegmentType, string>> = {
  greeting:      '[happy]',
  empathy:       '[sad] [sighs]',
  warning:       '[sorrowful] [slow]',
  legal:         '[slow]',
  negotiation:   '[curious] [happy]',
  commitment:    '[calm]',
  closing:       '[happy]',
  filler:        '[pauses] [calm]',
  question:      '[curious]',
  number_amount: '[calm] [slow]',
  date_time:     '[calm]',
  debt_info:     '[calm]',
  introduction:  '[calm] [happy]',
};

const BASE_EMOTION_TAGS: Record<string, string> = {
  friendly:      '[happy] [chuckles]',
  empathetic:    '[sad] [sighs]',
  formal:        '[calm]',
  firm:          '[calm] [slow]',
  warning:       '[sorrowful] [slow]',
  legal_warning: '[sorrowful] [slow]',
  serious:       '[calm] [slow]',
  angry:         '[calm] [quietly]',
  neutral:       '[calm]',
  concerned:     '[thoughtful] [sighs]',
  reassuring:    '[calm] [happy]',
  disappointed:  '[sad] [exhales]',
  urgent:        '[nervous] [slow]',
  frustrated:    '[frustrated] [exhales]',
  irritated:     '[frustrated] [sighs]',
  exasperated:   '[tired] [exhales]',
};

const CONTEXTUAL_TAGS: Record<string, string> = {
  debt_amount:       '[calm] [slow]',
  payment_deadline:  '[nervous] [slow]',
  first_greeting:    '[happy] [calm]',
  after_refusal:     '[thoughtful] [sighs]',
  after_anger:       '[calm] [quietly] [sighs]',
  showing_solution:  '[happy] [curious]',
  final_warning:     '[sorrowful] [slow]',
  closing_positive:  '[happy] [excited]',
  closing_neutral:   '[calm]',
  repeated_evasion:  '[tired] [exhales]',
  rude_customer:     '[calm] [slow]',
  escalation:        '[sorrowful] [slow]',
};

export { CONTEXTUAL_TAGS };

function getAudioTagForSegment(segment: SpeechSegment, baseEmotion: string): string {
  const typeTag = SEGMENT_TYPE_TAGS[segment.type];
  if (typeTag) return typeTag;

  const emotionTag = EMOTION_AUDIO_TAGS[segment.emotion];
  if (emotionTag) return emotionTag;

  return BASE_EMOTION_TAGS[baseEmotion] || '[calm]';
}

export function injectAudioTags(
  text: string,
  segments: SpeechSegment[],
  baseEmotion: string = 'formal'
): string {
  if (!segments || segments.length === 0) {
    const baseTag = BASE_EMOTION_TAGS[baseEmotion] || '[calm]';
    return `${baseTag} ${text}`;
  }

  const taggedParts: string[] = [];
  let lastEmotion = '';

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const tag = getAudioTagForSegment(seg, baseEmotion);

    if (seg.type === 'filler') {
      taggedParts.push(`[pauses] [calm] ${seg.text}`);
      lastEmotion = '';
      continue;
    }

    const emotionKey = `${seg.type}-${seg.emotion}`;
    if (emotionKey !== lastEmotion) {
      taggedParts.push(`${tag} ${seg.text}`);
      lastEmotion = emotionKey;
    } else {
      taggedParts.push(seg.text);
    }
  }

  return taggedParts.join(' ');
}

export function injectSimpleAudioTag(text: string, baseEmotion: string = 'formal'): string {
  const tag = BASE_EMOTION_TAGS[baseEmotion] || '[calm]';
  return `${tag} ${text}`;
}

export function injectContextualAudioTags(
  text: string,
  customerEmotion: string,
  conversationStage: string,
  aiEmotionTag: string
): string {
  let contextTag = '';
  
  if (customerEmotion === 'ANGRY' || customerEmotion === 'angry') {
    contextTag = CONTEXTUAL_TAGS.after_anger;
  } else if (customerEmotion === 'REFUSAL' || customerEmotion === 'defensive') {
    contextTag = CONTEXTUAL_TAGS.after_refusal;
  } else if (customerEmotion === 'rude' || customerEmotion === 'dismissive') {
    contextTag = CONTEXTUAL_TAGS.rude_customer;
  } else if (customerEmotion === 'evasive') {
    contextTag = CONTEXTUAL_TAGS.repeated_evasion;
  } else if (customerEmotion === 'threatening') {
    contextTag = CONTEXTUAL_TAGS.escalation;
  } else if (conversationStage === 'opening') {
    contextTag = CONTEXTUAL_TAGS.first_greeting;
  } else if (conversationStage === 'negotiation') {
    contextTag = CONTEXTUAL_TAGS.showing_solution;
  } else if (conversationStage === 'closing') {
    contextTag = CONTEXTUAL_TAGS.closing_positive;
  }

  const emotionTag = BASE_EMOTION_TAGS[aiEmotionTag] || BASE_EMOTION_TAGS['formal'];
  
  const finalTag = contextTag || emotionTag;

  const numberPattern = /[\u06F0-\u06F9۰-۹0-9][,،\u06F0-\u06F9۰-۹0-9]*\s*(تومان|تومن|ریال|میلیون|هزار)/g;
  let taggedText = text.replace(numberPattern, (match) => {
    return `[calm] [slow] ${match} [pauses]`;
  });

  return `${finalTag} ${taggedText}`;
}

export async function generateElevenLabsTTS(
  text: string,
  voiceGenderOrId: 'female' | 'male' | string = 'female',
  modelId: string = ELEVENLABS_MODELS.expressive
): Promise<Buffer> {
  const apiKey = await getApiKey();
  
  let voiceId: string;
  let voiceName: string;
  if (voiceGenderOrId === 'female' || voiceGenderOrId === 'male') {
    const voice = ELEVENLABS_VOICES[voiceGenderOrId] || ELEVENLABS_VOICES.female;
    voiceId = voice.id;
    voiceName = voice.name;
  } else {
    voiceId = voiceGenderOrId;
    voiceName = voiceGenderOrId.substring(0, 8);
  }

  const isV3 = modelId === ELEVENLABS_MODELS.expressive;

  const voiceSettings = isV3
    ? {
        stability: 0.0,
        similarity_boost: 0.75,
        style: 0.0,
        use_speaker_boost: true,
      }
    : {
        stability: 0.45,
        similarity_boost: 0.80,
        style: 0.0,
        use_speaker_boost: true,
      };

  console.log(`[ElevenLabs] Generating: model=${modelId}, voice=${voiceName}(${voiceId}), lang=fa, text_len=${text.length}`);

  const requestBody: Record<string, any> = {
    text,
    model_id: modelId,
    output_format: 'mp3_44100_128',
    voice_settings: voiceSettings,
    language_code: 'fa',
  };

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    cachedApiKey = null;
    throw new Error(`ElevenLabs TTS failed (${response.status}): ${errBody.substring(0, 300)}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  console.log(`[ElevenLabs] Generated ${buffer.length} bytes of Persian audio`);
  return buffer;
}

export async function generateExpressiveTTS(
  text: string,
  segments: SpeechSegment[],
  baseEmotion: string = 'formal',
  voiceGenderOrId: 'female' | 'male' | string = 'female'
): Promise<{ audio: Buffer; taggedText: string }> {
  const taggedText = injectAudioTags(text, segments, baseEmotion);

  console.log(`[ElevenLabs-V3] Expressive Persian TTS: emotion=${baseEmotion}, segments=${segments.length}`);
  console.log(`[ElevenLabs-V3] Tagged text: ${taggedText.substring(0, 200)}...`);

  const audio = await generateElevenLabsTTS(taggedText, voiceGenderOrId, ELEVENLABS_MODELS.expressive);

  return { audio, taggedText };
}

export async function generateContextualTTS(
  text: string,
  customerEmotion: string,
  conversationStage: string,
  aiEmotionTag: string,
  voiceGenderOrId: 'female' | 'male' | string = 'female',
  directEmotionTag?: string
): Promise<{ audio: Buffer; taggedText: string }> {
  let taggedText: string;
  
  if (directEmotionTag && directEmotionTag.startsWith('[')) {
    const numberPattern = /[\u06F0-\u06F9۰-۹0-9][,،\u06F0-\u06F9۰-۹0-9]*\s*(تومان|تومن|ریال|میلیون|هزار)/g;
    let processedText = text.replace(numberPattern, (match) => {
      return `[calm] [slow] ${match} [pauses]`;
    });
    taggedText = `${directEmotionTag} ${processedText}`;
    console.log(`[ElevenLabs-V3] Using AI-generated emotion tag directly: ${directEmotionTag}`);
  } else {
    taggedText = injectContextualAudioTags(text, customerEmotion, conversationStage, aiEmotionTag);
  }
  
  console.log(`[ElevenLabs-V3] Contextual Persian TTS: customerEmotion=${customerEmotion}, stage=${conversationStage}`);
  console.log(`[ElevenLabs-V3] Tagged text: ${taggedText.substring(0, 200)}...`);

  const audio = await generateElevenLabsTTS(taggedText, voiceGenderOrId, ELEVENLABS_MODELS.expressive);
  return { audio, taggedText };
}

export async function generateElevenLabsTTSSegmented(
  segments: Array<{ text: string; type: string; emotion: string }>,
  voiceGender: 'female' | 'male' = 'female',
  modelId: string = ELEVENLABS_MODELS.expressive,
  baseEmotion: string = 'formal'
): Promise<Buffer> {
  const segmentBuffers: Buffer[] = [];

  for (const seg of segments) {
    if (!seg.text.trim()) continue;

    try {
      const typeTag = SEGMENT_TYPE_TAGS[seg.type as SegmentType];
      const emotionTag = EMOTION_AUDIO_TAGS[seg.emotion as SegmentEmotion];
      const baseTag = BASE_EMOTION_TAGS[baseEmotion];
      const tag = typeTag || emotionTag || baseTag || '[calm]';
      const taggedText = `${tag} ${seg.text}`;
      const buf = await generateElevenLabsTTS(taggedText, voiceGender, modelId);
      if (buf.length > 0) {
        segmentBuffers.push(buf);
      }
    } catch (err) {
      console.log(`[ElevenLabs] Segment "${seg.type}" failed:`, (err as Error).message);
    }
  }

  if (segmentBuffers.length === 0) {
    throw new Error('All ElevenLabs TTS segments failed');
  }

  return Buffer.concat(segmentBuffers);
}

export async function listElevenLabsVoices() {
  const client = await getElevenLabsClient();
  const voices = await client.voices.getAll();
  return voices;
}
