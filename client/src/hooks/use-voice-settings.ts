import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

export interface VoiceSettings {
  id: number;
  speechRate: string;
  pitch: string;
  volume: string;
  angryCustomerRate: string;
  anxiousCustomerRate: string;
  cooperativeCustomerRate: string;
  shortPause: number;
  mediumPause: number;
  longPause: number;
  useFillers: boolean;
  fillerFrequency: string;
  isActive: boolean;
  updatedAt: string;
}

export function useVoiceSettings() {
  return useQuery<VoiceSettings>({
    queryKey: ["/api/voice/settings"],
  });
}

export function useUpdateVoiceSettings() {
  return useMutation({
    mutationFn: async (settings: Partial<VoiceSettings>) => {
      const res = await apiRequest("PUT", "/api/voice/settings", settings);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/voice/settings"] });
    },
  });
}

export type CustomerEmotion = "angry" | "anxious" | "cooperative" | "defensive" | "hopeful" | "resigned" | "neutral";

export function getAdjustedSpeechSettings(
  baseSettings: VoiceSettings | undefined,
  customerEmotion: CustomerEmotion
): { rate: number; pitch: number; volume: number; pauseMs: number } {
  const defaults = {
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0,
    pauseMs: 600,
  };
  
  if (!baseSettings) return defaults;
  
  const baseRate = parseFloat(baseSettings.speechRate) || 1.0;
  const basePitch = parseFloat(baseSettings.pitch) || 1.0;
  const baseVolume = parseFloat(baseSettings.volume) || 1.0;
  
  switch (customerEmotion) {
    case "angry":
      return {
        rate: parseFloat(baseSettings.angryCustomerRate) || 0.85,
        pitch: basePitch * 0.95,
        volume: baseVolume * 0.9,
        pauseMs: baseSettings.longPause || 900,
      };
    case "anxious":
      return {
        rate: parseFloat(baseSettings.anxiousCustomerRate) || 0.9,
        pitch: basePitch,
        volume: baseVolume * 0.95,
        pauseMs: baseSettings.mediumPause || 600,
      };
    case "defensive":
      return {
        rate: baseRate * 0.9,
        pitch: basePitch * 0.98,
        volume: baseVolume,
        pauseMs: baseSettings.mediumPause || 600,
      };
    case "cooperative":
      return {
        rate: parseFloat(baseSettings.cooperativeCustomerRate) || 1.05,
        pitch: basePitch * 1.02,
        volume: baseVolume,
        pauseMs: baseSettings.shortPause || 300,
      };
    case "hopeful":
      return {
        rate: baseRate * 1.0,
        pitch: basePitch * 1.03,
        volume: baseVolume,
        pauseMs: baseSettings.shortPause || 300,
      };
    case "resigned":
      return {
        rate: baseRate * 0.95,
        pitch: basePitch * 0.97,
        volume: baseVolume * 1.05,
        pauseMs: baseSettings.mediumPause || 600,
      };
    default:
      return {
        rate: baseRate,
        pitch: basePitch,
        volume: baseVolume,
        pauseMs: baseSettings.mediumPause || 600,
      };
  }
}

const PERSIAN_FILLERS = [
  "ببینید...",
  "راستش...",
  "خب...",
  "یعنی...",
  "اممم...",
  "متوجه‌ام...",
];

export function insertFillers(text: string, frequency: number = 0.15): string {
  if (frequency <= 0) return text;
  
  const sentences = text.split(/([.!?،؛])/);
  const result: string[] = [];
  
  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    if (sentence.match(/^[.!?،؛]$/)) {
      result.push(sentence);
      continue;
    }
    
    if (sentence.trim() && Math.random() < frequency && result.length > 0) {
      const filler = PERSIAN_FILLERS[Math.floor(Math.random() * PERSIAN_FILLERS.length)];
      result.push(" " + filler + " ");
    }
    result.push(sentence);
  }
  
  return result.join("").replace(/\s+/g, " ").trim();
}
