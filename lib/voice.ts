/**
 * Browser speech-to-text (Web Speech API) helpers. Nothing is stored and no service of ours is called:
 * the browser does the recognition itself.
 */
import type { Locale } from "@/lib/types";

/** Minimal typing of the Web Speech API recognizer (not part of TypeScript's DOM lib). */
export interface SpeechRecognizer extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((ev: Event) => void) | null;
  onend: ((ev: Event) => void) | null;
  onerror: ((ev: Event & { error: string; message?: string }) => void) | null;
  onresult: ((ev: Event & { resultIndex: number; results: SpeechRecognitionResultList }) => void) | null;
  onsoundstart: ((ev: Event) => void) | null;
  onsoundend: ((ev: Event) => void) | null;
  onspeechstart: ((ev: Event) => void) | null;
  onspeechend: ((ev: Event) => void) | null;
}

type RecognizerCtor = new () => SpeechRecognizer;

export function recognizerCtor(): RecognizerCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechSupported(): boolean {
  return recognizerCtor() !== null;
}

const LANG: Record<Locale, string> = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" };

export function speechLang(locale: string): string {
  return LANG[locale as Locale] ?? "ru-RU";
}

export type VoiceError = "denied" | "unavailable" | "no_mic" | "network" | "language" | "silence" | "generic";

export function voiceErrorOf(code: string): VoiceError | null {
  switch (code) {
    case "aborted":
      return null;
    case "not-allowed":
      return "denied";
    case "service-not-allowed":
      return "unavailable";
    case "audio-capture":
      return "no_mic";
    case "network":
      return "network";
    case "language-not-supported":
      return "language";
    case "no-speech":
      return "silence";
    default:
      return "generic";
  }
}

/**
 * Appends a dictated chunk to existing text: one space between them, a capital letter at the start of the text
 * or after a finished sentence.
 */
export function appendSpeech(prev: string, chunk: string): string {
  const c = chunk.replace(/\s+/g, " ").trim();
  if (!c) return prev;
  const startSentence = !prev.trim() || /[.!?…]\s*$/.test(prev);
  const piece = startSentence ? c.charAt(0).toLocaleUpperCase() + c.slice(1) : c;
  if (!prev) return piece;
  return /\s$/.test(prev) ? prev + piece : `${prev} ${piece}`;
}
