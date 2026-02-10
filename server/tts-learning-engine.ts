import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const CACHE_DIR = path.join(process.cwd(), 'tts-cache');
const INDEX_FILE = path.join(CACHE_DIR, 'index.json');
const MAX_CACHE_SIZE = 500;

interface CacheEntry {
  hash: string;
  text: string;
  emotion: string;
  voiceId: string;
  taggedText: string;
  fileName: string;
  size: number;
  createdAt: number;
  lastUsed: number;
  useCount: number;
  textLength: number;
}

interface CacheIndex {
  version: number;
  entries: Record<string, CacheEntry>;
  stats: {
    totalCached: number;
    totalHits: number;
    totalMisses: number;
    totalSaved: number;
    lastCleanup: number;
  };
}

let cacheIndex: CacheIndex | null = null;

function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    console.log('[TTS-Learning] Created cache directory:', CACHE_DIR);
  }
}

function generateHash(text: string, emotion: string, voiceId: string): string {
  const normalized = text
    .replace(/\u200c/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return crypto.createHash('md5').update(`${normalized}|${emotion}|${voiceId}`).digest('hex');
}

function generateFuzzyHash(text: string): string {
  const normalized = text
    .replace(/\u200c/g, '')
    .replace(/[،.؟!؛:«»\-\s]+/g, '')
    .trim()
    .toLowerCase();
  return crypto.createHash('md5').update(normalized).digest('hex');
}

function loadIndex(): CacheIndex {
  if (cacheIndex) return cacheIndex;

  ensureCacheDir();

  if (fs.existsSync(INDEX_FILE)) {
    try {
      const data = fs.readFileSync(INDEX_FILE, 'utf8');
      cacheIndex = JSON.parse(data);
      console.log(`[TTS-Learning] Loaded cache index: ${Object.keys(cacheIndex!.entries).length} entries`);
      return cacheIndex!;
    } catch (e) {
      console.error('[TTS-Learning] Failed to load index, creating new:', e);
    }
  }

  cacheIndex = {
    version: 1,
    entries: {},
    stats: {
      totalCached: 0,
      totalHits: 0,
      totalMisses: 0,
      totalSaved: 0,
      lastCleanup: Date.now(),
    },
  };
  saveIndex();
  return cacheIndex;
}

function saveIndex() {
  if (!cacheIndex) return;
  ensureCacheDir();
  try {
    fs.writeFileSync(INDEX_FILE, JSON.stringify(cacheIndex, null, 2), 'utf8');
  } catch (e) {
    console.error('[TTS-Learning] Failed to save index:', e);
  }
}

function cleanupOldEntries() {
  const index = loadIndex();
  const entries = Object.values(index.entries);
  if (entries.length <= MAX_CACHE_SIZE) return;

  entries.sort((a, b) => {
    const scoreA = a.useCount * 10 + (a.lastUsed / 1000000);
    const scoreB = b.useCount * 10 + (b.lastUsed / 1000000);
    return scoreA - scoreB;
  });

  const toRemove = entries.slice(0, entries.length - MAX_CACHE_SIZE);
  for (const entry of toRemove) {
    const filePath = path.join(CACHE_DIR, entry.fileName);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (e) {}
    delete index.entries[entry.hash];
  }
  index.stats.lastCleanup = Date.now();
  console.log(`[TTS-Learning] Cleaned up ${toRemove.length} old entries`);
  saveIndex();
}

export function cacheAudio(
  text: string,
  emotion: string,
  voiceId: string,
  taggedText: string,
  audioBuffer: Buffer
): void {
  try {
    const index = loadIndex();
    const hash = generateHash(text, emotion, voiceId);

    if (index.entries[hash]) {
      index.entries[hash].lastUsed = Date.now();
      index.entries[hash].useCount++;
      saveIndex();
      return;
    }

    ensureCacheDir();
    const fileName = `${hash}.mp3`;
    const filePath = path.join(CACHE_DIR, fileName);
    fs.writeFileSync(filePath, audioBuffer);

    index.entries[hash] = {
      hash,
      text: text.substring(0, 200),
      emotion,
      voiceId,
      taggedText: taggedText.substring(0, 300),
      fileName,
      size: audioBuffer.length,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      useCount: 1,
      textLength: text.length,
    };
    index.stats.totalCached++;
    index.stats.totalSaved += audioBuffer.length;
    saveIndex();

    console.log(`[TTS-Learning] Cached audio: ${hash.substring(0, 8)}... (${audioBuffer.length} bytes, emotion: ${emotion})`);

    if (Object.keys(index.entries).length > MAX_CACHE_SIZE) {
      cleanupOldEntries();
    }

    const fuzzyHash = generateFuzzyHash(text);
    if (fuzzyHash !== hash && !index.entries[fuzzyHash]) {
      index.entries[fuzzyHash] = {
        ...index.entries[hash],
        hash: fuzzyHash,
      };
      saveIndex();
    }
  } catch (e) {
    console.error('[TTS-Learning] Cache write error:', e);
  }
}

export function getCachedAudio(
  text: string,
  emotion: string,
  voiceId: string
): Buffer | null {
  try {
    const index = loadIndex();
    const hash = generateHash(text, emotion, voiceId);

    let entry = index.entries[hash];

    if (!entry) {
      const fuzzyHash = generateFuzzyHash(text);
      entry = index.entries[fuzzyHash];
      if (entry) {
        console.log(`[TTS-Learning] Fuzzy match found: ${fuzzyHash.substring(0, 8)}...`);
      }
    }

    if (!entry) {
      const similar = findSimilarCached(text, emotion);
      if (similar) {
        entry = similar;
        console.log(`[TTS-Learning] Similar match found: ${entry.hash.substring(0, 8)}... (text: "${entry.text.substring(0, 40)}...")`);
      }
    }

    if (!entry) {
      index.stats.totalMisses++;
      saveIndex();
      return null;
    }

    const filePath = path.join(CACHE_DIR, entry.fileName);
    if (!fs.existsSync(filePath)) {
      delete index.entries[entry.hash];
      saveIndex();
      return null;
    }

    const audioBuffer = fs.readFileSync(filePath);
    entry.lastUsed = Date.now();
    entry.useCount++;
    index.stats.totalHits++;
    saveIndex();

    console.log(`[TTS-Learning] Cache HIT: ${entry.hash.substring(0, 8)}... (uses: ${entry.useCount}, emotion: ${entry.emotion})`);
    return audioBuffer;
  } catch (e) {
    console.error('[TTS-Learning] Cache read error:', e);
    return null;
  }
}

function findSimilarCached(text: string, emotion: string): CacheEntry | null {
  const index = loadIndex();
  const entries = Object.values(index.entries);
  if (entries.length === 0) return null;

  const normalizedInput = text
    .replace(/\u200c/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const inputWords = normalizedInput.split(/\s+/);
  if (inputWords.length < 3) return null;

  let bestMatch: CacheEntry | null = null;
  let bestScore = 0;
  const MIN_SIMILARITY = 0.7;

  for (const entry of entries) {
    if (entry.emotion !== emotion) continue;

    const entryNorm = entry.text
      .replace(/\u200c/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const entryWords = entryNorm.split(/\s+/);

    const commonWords = inputWords.filter(w => entryWords.includes(w));
    const similarity = commonWords.length / Math.max(inputWords.length, entryWords.length);

    if (similarity > bestScore && similarity >= MIN_SIMILARITY) {
      bestScore = similarity;
      bestMatch = entry;
    }
  }

  return bestMatch;
}

export function getCacheStats(): {
  totalEntries: number;
  totalHits: number;
  totalMisses: number;
  hitRate: number;
  totalSavedBytes: number;
  cacheReady: boolean;
  topEntries: Array<{ text: string; emotion: string; useCount: number }>;
} {
  const index = loadIndex();
  const entries = Object.values(index.entries);
  const total = index.stats.totalHits + index.stats.totalMisses;

  const sortedEntries = [...entries]
    .sort((a, b) => b.useCount - a.useCount)
    .slice(0, 10);

  return {
    totalEntries: entries.length,
    totalHits: index.stats.totalHits,
    totalMisses: index.stats.totalMisses,
    hitRate: total > 0 ? Math.round((index.stats.totalHits / total) * 100) : 0,
    totalSavedBytes: index.stats.totalSaved,
    cacheReady: entries.length > 0,
    topEntries: sortedEntries.map(e => ({
      text: e.text.substring(0, 60),
      emotion: e.emotion,
      useCount: e.useCount,
    })),
  };
}

export function preWarmCache(): void {
  const commonPhrases: Array<{ text: string; emotion: string }> = [
    { text: 'سلام، وقتتون بخیر', emotion: 'friendly' },
    { text: 'ممنون که وقت گذاشتید', emotion: 'friendly' },
    { text: 'الو؟ صدای من رو می‌شنوید؟', emotion: 'neutral' },
    { text: 'الو؟ هستید؟', emotion: 'neutral' },
    { text: 'لطفاً ادب رو رعایت کنید', emotion: 'firm' },
    { text: 'خداحافظ، روز خوبی داشته باشید', emotion: 'friendly' },
    { text: 'من اینجام که کمک کنم', emotion: 'empathetic' },
  ];

  console.log(`[TTS-Learning] Pre-warm check: ${commonPhrases.length} common phrases`);
}

export function isOfflineReady(): boolean {
  const stats = getCacheStats();
  return stats.totalEntries >= 5;
}

export function getOfflineStatus(): {
  ready: boolean;
  entriesCount: number;
  commonPhrasesReady: boolean;
  message: string;
} {
  const stats = getCacheStats();
  const hasBasicPhrases = stats.totalEntries >= 3;

  return {
    ready: stats.totalEntries > 0,
    entriesCount: stats.totalEntries,
    commonPhrasesReady: hasBasicPhrases,
    message: stats.totalEntries === 0
      ? 'موتور یادگیری هنوز شروع به کار نکرده. با اولین تماس، یادگیری شروع می‌شه.'
      : stats.totalEntries < 5
        ? `موتور یادگیری ${stats.totalEntries} عبارت ذخیره کرده. در حال یادگیری بیشتر...`
        : `موتور یادگیری آماده! ${stats.totalEntries} عبارت برای استفاده آفلاین ذخیره شده.`,
  };
}
