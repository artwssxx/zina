"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import { VoiceButton } from "@/components/voice/voice-button";
import { splitSentences } from "@/lib/utils";
import { appendSpeech } from "@/lib/voice";
import type { TaskModule, TaskViewProps } from "./types";

type A = { text: string };

function View({ value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const n = value?.text ? splitSentences(value.text).length : 0;
  const textRef = useRef(value?.text ?? "");
  useEffect(() => {
    textRef.current = value?.text ?? "";
  }, [value?.text]);
  return (
    <div>
      <Textarea
        value={value?.text ?? ""}
        disabled={disabled}
        rows={6}
        placeholder={t("open.placeholder")}
        onChange={(e) => onChange({ text: e.target.value })}
      />
      <div className="mt-1.5 flex items-start justify-between gap-3">
        <p className="text-xs text-fg-faint">{t("open.counter", { n })}</p>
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
  );
}

const mod: TaskModule<A> = { View, isComplete: (v) => (v?.text?.trim().length ?? 0) > 40, evidence: true };
export default mod;
