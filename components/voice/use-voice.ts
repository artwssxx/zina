"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { recognizerCtor, speechSupported, voiceErrorOf, type SpeechRecognizer, type VoiceError } from "@/lib/voice";

/** Stop listening after this much silence (no sound, no recognized words). */
const SILENCE_MS = 8000;

export type VoiceStatus = "idle" | "starting" | "listening";

const noopSubscribe = () => () => {};

/** Only one microphone at a time on the page: starting a new one stops the previous one. */
let activeStop: (() => void) | null = null;

/**
 * Web Speech API dictation. `onText` receives each FINAL phrase; `onInterim` the live, not yet final words.
 * Restarts itself when the browser ends a session early (mobile Chrome does), until the learner stops or goes silent.
 */
export function useVoiceInput({
  lang,
  onText,
  onInterim,
  disabled,
}: {
  lang: string;
  onText: (chunk: string) => void;
  onInterim?: (text: string) => void;
  disabled?: boolean;
}) {
  const supported = useSyncExternalStore(noopSubscribe, speechSupported, () => false);
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [hearing, setHearing] = useState(false);
  const [interim, setInterimState] = useState("");
  const [notice, setNotice] = useState<VoiceError | "unsupported" | null>(null);

  const onTextRef = useRef(onText);
  const onInterimRef = useRef(onInterim);
  useEffect(() => {
    onTextRef.current = onText;
    onInterimRef.current = onInterim;
  });

  const recRef = useRef<SpeechRecognizer | null>(null);
  const wantRef = useRef(false);
  const lastActivity = useRef(0);
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopRef = useRef<() => void>(() => {});

  const setInterim = useCallback((v: string) => {
    setInterimState(v);
    onInterimRef.current?.(v);
  }, []);

  const showNotice = useCallback((n: VoiceError | "unsupported" | null) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(n);
    // a quiet "turned off because of silence" note disappears by itself; real problems stay until the next try
    if (n === "silence") noticeTimer.current = setTimeout(() => setNotice(null), 4500);
  }, []);

  const clearSilence = useCallback(() => {
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    silenceTimer.current = null;
  }, []);

  const finish = useCallback(() => {
    wantRef.current = false;
    clearSilence();
    recRef.current = null;
    setStatus("idle");
    setHearing(false);
    setInterim("");
    if (activeStop === stopRef.current) activeStop = null;
  }, [clearSilence, setInterim]);

  const armSilence = useCallback(() => {
    lastActivity.current = Date.now();
    clearSilence();
    silenceTimer.current = setTimeout(() => {
      if (!wantRef.current) return;
      wantRef.current = false;
      showNotice("silence");
      try {
        recRef.current?.stop();
      } catch {
        finish();
      }
    }, SILENCE_MS);
  }, [clearSilence, finish, showNotice]);

  const startSession = useCallback(() => {
    const Ctor = recognizerCtor();
    if (!Ctor) {
      finish();
      showNotice("unsupported");
      return;
    }
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    const startedAt = Date.now();
    const handled = new Set<number>();
    // Android Chrome repeats the whole session text in every final result: keep only the new tail there.
    const cumulative = typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
    let lastFinal = "";
    let failed = false;

    rec.onstart = () => {
      if (recRef.current !== rec) return;
      setStatus("listening");
      armSilence();
    };
    const heard = () => {
      if (recRef.current !== rec) return;
      setHearing(true);
      armSilence();
    };
    const quiet = () => {
      if (recRef.current === rec) setHearing(false);
    };
    rec.onsoundstart = heard;
    rec.onspeechstart = heard;
    rec.onsoundend = quiet;
    rec.onspeechend = quiet;
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const txt = r[0]?.transcript ?? "";
        if (r.isFinal) {
          if (handled.has(i)) continue;
          handled.add(i);
          let chunk = txt.trim();
          if (cumulative && lastFinal && chunk.toLowerCase().startsWith(lastFinal.toLowerCase())) {
            chunk = chunk.slice(lastFinal.length).trim();
          }
          if (cumulative) lastFinal = txt.trim();
          if (chunk) onTextRef.current(chunk);
        } else {
          live += txt;
        }
      }
      if (recRef.current !== rec) return; // a stopped session only delivers its trailing final phrase
      setInterim(live.trim());
      armSilence();
    };
    rec.onerror = (e) => {
      const v = voiceErrorOf(e.error);
      if (!v) return;
      failed = true;
      if (recRef.current !== rec) return;
      wantRef.current = false;
      showNotice(v);
    };
    rec.onend = () => {
      if (recRef.current !== rec) return;
      const stillWanted =
        wantRef.current && !failed && Date.now() - startedAt > 1000 && Date.now() - lastActivity.current < SILENCE_MS;
      if (stillWanted) {
        try {
          startSession();
          return;
        } catch {
          /* fall through */
        }
      }
      finish();
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      recRef.current = null;
      finish();
      showNotice("generic");
    }
  }, [armSilence, finish, lang, setInterim, showNotice]);

  const stop = useCallback(() => {
    wantRef.current = false;
    clearSilence();
    const rec = recRef.current;
    if (!rec) {
      finish();
      return;
    }
    // stop() (not abort) lets the browser still deliver the last phrase (its handlers keep emitting final
    // text); the UI goes idle right away
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
    recRef.current = null;
    setStatus("idle");
    setHearing(false);
    setInterim("");
    if (activeStop === stopRef.current) activeStop = null;
  }, [clearSilence, finish, setInterim]);

  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  const start = useCallback(() => {
    if (!speechSupported()) {
      showNotice("unsupported");
      return;
    }
    if (activeStop && activeStop !== stopRef.current) activeStop();
    activeStop = stopRef.current;
    showNotice(null);
    wantRef.current = true;
    lastActivity.current = Date.now();
    setStatus("starting");
    startSession();
  }, [showNotice, startSession]);

  const toggle = useCallback(() => {
    if (status === "idle") start();
    else stop();
  }, [start, status, stop]);

  // stop when the host gets disabled (e.g. waiting for the AI) or unmounts
  useEffect(() => {
    if (disabled && recRef.current) stop();
  }, [disabled, stop]);

  useEffect(
    () => () => {
      wantRef.current = false;
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
      const rec = recRef.current;
      recRef.current = null;
      if (rec) {
        try {
          rec.abort();
        } catch {
          /* ignore */
        }
      }
      if (activeStop === stopRef.current) activeStop = null;
    },
    [],
  );

  return { supported, status, hearing, interim, notice, start, stop, toggle, dismiss: () => showNotice(null) };
}
