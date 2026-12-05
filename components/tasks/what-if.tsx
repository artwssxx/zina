"use client";

import { useEffect, useId, useRef } from "react";
import { Shuffle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import { VoiceButton } from "@/components/voice/voice-button";
import { splitSentences } from "@/lib/utils";
import { appendSpeech } from "@/lib/voice";
import type { TaskModule, TaskViewProps } from "./types";

type A = { text: string };

const STARTERS = ["first", "because", "then", "finally"] as const;

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const id = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  const text = value?.text ?? "";
  const scenario = String(task.payload.scenario ?? "");
  const n = text.trim() ? splitSentences(text).length : 0;
  const textRef = useRef(text);
  useEffect(() => {
    textRef.current = text;
  }, [text]);

  const insert = (phrase: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const pad = before && !/\s$/.test(before) ? " " : "";
    const ins = pad + phrase + " ";
    const next = before + ins + after;
    onChange({ text: next });
    const caret = before.length + ins.length;
    requestAnimationFrame(() => {
      if (!ref.current) return;
      ref.current.focus();
      ref.current.setSelectionRange(caret, caret);
    });
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-primary-soft/60 px-4 py-4 sm:px-5">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
          <Shuffle className="size-4" aria-hidden />
          {t("what_if.label")}
        </div>
        <p className="text-[16px] font-semibold leading-snug text-fg">{scenario}</p>
      </div>

      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
          {t("what_if.prompt")}
        </label>
        {!disabled && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={t("what_if.startersLabel")}>
            <span className="mr-0.5 text-xs text-fg-faint">{t("what_if.startersLabel")}:</span>
            {STARTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => insert(t(`what_if.starters.${s}`))}
                className="h-8 rounded-full border border-line-strong bg-card px-3 text-xs font-semibold text-fg-muted transition-colors hover:border-primary/50 hover:bg-primary-soft hover:text-primary"
              >
                {t(`what_if.startersShown.${s}`)}
              </button>
            ))}
          </div>
        )}
        <Textarea
          id={id}
          ref={ref}
          rows={6}
          value={text}
          disabled={disabled}
          placeholder={t("what_if.placeholder")}
          onChange={(e) => onChange({ text: e.target.value })}
        />
        <div className="mt-1.5 flex items-start justify-between gap-3">
          <p className="text-xs text-fg-faint">{t("what_if.counter", { n })}</p>
          {!disabled && (
            <VoiceButton
              variant="icon"
              onText={(chunk) => {
                const next = appendSpeech(textRef.current, chunk);
                textRef.current = next;
                onChange({ text: next });
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

const mod: TaskModule<A> = { View, isComplete: (v) => (v?.text?.trim().length ?? 0) > 40, evidence: true };
export default mod;
