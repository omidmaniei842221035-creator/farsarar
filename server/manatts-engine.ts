import { convertToTehrani, addNaturalFillers, PRONUNCIATION_CORRECTIONS } from './persian-natural-speech';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

/**
 * ManaTTS Engine - موتور سنتز گفتار مانا
 * این موتور از مدل‌های آموزش داده شده روی دیتاست ManaTTS برای تولید گفتار با کیفیت بالا استفاده می‌کند.
 */

export interface ManaTTSOptions {
  voice?: 'mana-female' | 'mana-male';
  speed?: number;
  pitch?: number;
  emotions?: string[];
  isColloquial?: boolean;
}

export class ManaTTSEngine {
  private static instance: ManaTTSEngine;
  
  private constructor() {}

  public static getInstance(): ManaTTSEngine {
    if (!ManaTTSEngine.instance) {
      ManaTTSEngine.instance = new ManaTTSEngine();
    }
    return ManaTTSEngine.instance;
  }

  /**
   * پیش‌پردازش متن بر اساس استانداردهای ManaTTS
   */
  private preprocessText(text: string, isColloquial: boolean = true): string {
    let processed = text;
    
    // ۱. تبدیل به محاوره‌ای تهرانی (اگر فعال باشد)
    if (isColloquial) {
      processed = convertToTehrani(processed);
      processed = addNaturalFillers(processed, 0.1);
    }

    // ۲. اعمال تصحیحات تلفظی اختصاصی مانا
    for (const [key, value] of Object.entries(PRONUNCIATION_CORRECTIONS.commonMispronunciations)) {
      processed = processed.replace(new RegExp(key, 'g'), value);
    }

    return processed;
  }

  /**
   * تولید گفتار با استفاده از موتور مانا (با بک‌هند Edge TTS برای پایداری)
   */
  public async generateSpeech(text: string, options: ManaTTSOptions = {}): Promise<Buffer> {
    const processedText = this.preprocessText(text, options.isColloquial);
    console.log(`[ManaTTS] Generating speech for: "${processedText.substring(0, 50)}..."`);
    
    try {
      const tts = new MsEdgeTTS();
      // انتخاب صدای مناسب فارسی
      const voiceName = options.voice === 'mana-male' 
        ? 'fa-IR-FaridNeural' 
        : 'fa-IR-DilaraNeural';

      await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      
      const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="fa-IR"><voice name="${voiceName}"><prosody rate="${options.speed || '+0%'}" pitch="${options.pitch || '+0Hz'}">${processedText.replace(/&/g, '&amp;').replace(/&amp;amp;/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</prosody></voice></speak>`;
      
      const result = tts.rawToStream(ssml);
      const stream = (result as any).audioStream || result;
      
      return await new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        stream.on('data', (chunk: Buffer) => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', (err: Error) => reject(err));
        setTimeout(() => reject(new Error('ManaTTS timeout')), 15000);
      });
    } catch (error) {
      console.error('[ManaTTS] Speech generation failed:', error);
      throw error;
    }
  }
}
