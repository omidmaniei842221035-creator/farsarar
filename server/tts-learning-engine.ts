
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { ManaTTSEngine } from './manatts-engine';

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
const manaTTS = ManaTTSEngine.getInstance();

function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function generateHash(text: string, emotion: string, voiceId: string): string {
  const normalized = text.replace(/\u200c/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  return crypto.createHash('md5').update(`${normalized}|${emotion}|${voiceId}`).digest('hex');
}

function loadIndex(): CacheIndex {
  if (cacheIndex) return cacheIndex;
  ensureCacheDir();
  if (fs.existsSync(INDEX_FILE)) {
    try {
      cacheIndex = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
      return cacheIndex!;
    } catch (e) {}
  }
  cacheIndex = { version: 1, entries: {}, stats: { totalCached: 0, totalHits: 0, totalMisses: 0, totalSaved: 0, lastCleanup: Date.now() } };
  return cacheIndex;
}

export class TTSLearningEngine {
  async synthesize(text: string, emotion: string = 'neutral') {
    const cached = getCachedAudio(text, emotion, 'mana-default');
    if (cached) return cached;

    const audio = await manaTTS.generateSpeech(text, { isColloquial: true, emotions: [emotion] });
    if (audio.length > 0) {
      cacheAudio(text, emotion, 'mana-default', text, audio);
    }
    return audio;
  }
}

export function cacheAudio(text: string, emotion: string, voiceId: string, taggedText: string, audioBuffer: Buffer) {
  try {
    const index = loadIndex();
    const hash = generateHash(text, emotion, voiceId);
    if (index.entries[hash]) return;
    const fileName = `${hash}.mp3`;
    fs.writeFileSync(path.join(CACHE_DIR, fileName), audioBuffer);
    index.entries[hash] = { hash, text: text.substring(0, 200), emotion, voiceId, taggedText: taggedText.substring(0, 300), fileName, size: audioBuffer.length, createdAt: Date.now(), lastUsed: Date.now(), useCount: 1, textLength: text.length };
    index.stats.totalCached++;
    index.stats.totalSaved += audioBuffer.length;
    fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2));
  } catch (e) {}
}

export function getCachedAudio(text: string, emotion: string, voiceId: string): Buffer | null {
  try {
    const index = loadIndex();
    const hash = generateHash(text, emotion, voiceId);
    const entry = index.entries[hash];
    if (!entry) return null;
    const filePath = path.join(CACHE_DIR, entry.fileName);
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath);
  } catch (e) { return null; }
}

export function getCacheStats() {
  const index = loadIndex();
  return { totalEntries: Object.keys(index.entries).length, totalHits: index.stats.totalHits };
}

export function getOfflineStatus() {
  const stats = getCacheStats();
  return {
    ready: stats.totalEntries > 0,
    entriesCount: stats.totalEntries,
    message: stats.totalEntries === 0 ? 'موتور مانا در حال آماده‌سازی...' : `موتور مانا فعال شد (${stats.totalEntries} الگو)`
  };
}
