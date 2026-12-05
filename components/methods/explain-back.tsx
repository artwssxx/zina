"use client";

import { CheckCircle2, MessageCircleQuestion } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote } from "@/components/ui/misc";
import { VoiceButton } from "@/components/voice/voice-button";
import { IdeaMeter } from "./idea-meter";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { stemCoverage } from "@/lib/text";
import { appendSpeech } from "@/lib/voice";
import type { Concept } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface ExplainResult {
  ok: boolean;
  covered_points: string[];
  misconception: string | null;
  feedback: string;
  own_words_violation?: boolean;
  overlap?: number;
}

/** "In your own words" box with the live idea meter. Used on the concept screen and before each hint step. */
export function ExplainBack({
  concept,
  material,
  context,
  priorAi,
  placeholder,
  title,
  submitLabel,
  onResult,
  initialConfirmed = [],
  compactMeter = false,
  className,
}: {
  concept: Concept;
  material: string;
  context?: string;
  priorAi?: string[];
  placeholder?: string;
  title?: string;
  submitLabel?: string;
  onResult?: (r: ExplainResult, text: string) => void;
  initialConfirmed?: string[];
  compactMeter?: boolean;
  className?: string;
}) {
  const t = useTranslations("methods");
  const th = useTranslations("hints");
  const tv = useTranslations("voice");
  const locale = useLocale();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<ExplainResult | null>(null);
  const [confirmed, setConfirmed] = useState<string[]>(initialConfirmed);
  // words still being spoken count for the live meter too, so it reacts while you talk
  const [spoken, setSpoken] = useState("");
  const live = useMemo(
    () => stemCoverage(spoken ? `${text} ${spoken}` : text, concept.key_points),
    [text, spoken, concept.key_points],
  );

  async function check() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<ExplainResult>("/api/explanation", { text, concept: conceptCtx(concept), locale, context, material, priorAi });
      setRes(r);
      setConfirmed((c) => [...new Set([...c, ...r.covered_points])]);
      onResult?.(r, text);
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("space-y-3", className)}>
      {title && <p className="font-bold">{title}</p>}
      <Textarea
        rows={4}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (res && !res.ok) setRes(null);
        }}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text");
          if (pasted.length > 120) {
            e.preventDefault();
            setErr(null);
            setRes({ ok: false, covered_points: [], misconception: null, feedback: t("pasteBlocked"), own_words_violation: false });
          }
        }}
        placeholder={placeholder ?? th("explainPlaceholder")}
      />
      <VoiceButton
        label={tv("explain")}
        onInterim={setSpoken}
        onText={(chunk) => {
          setText((prev) => appendSpeech(prev, chunk));
          setRes((r) => (r && !r.ok ? null : r));
        }}
      />
      <IdeaMeter points={concept.key_points} live={live} confirmed={confirmed} compact={compactMeter} />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={check} loading={busy} disabled={text.trim().length < 15}>
          {submitLabel ?? th("explainCheck")}
        </Button>
        {res?.ok && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary animate-fade-up">
            <CheckCircle2 className="size-4" /> {th("explainOk")}
          </span>
        )}
      </div>
      {err && <AiErrorNote code={err} onRetry={check} />}
      {res && !res.ok && res.own_words_violation && (
        <p className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-sm">{th("ownWords", { p: res.overlap ?? 60 })}</p>
      )}
      {res && res.feedback && !res.own_words_violation && (
        <div className={cn("flex gap-2.5 rounded-xl px-3.5 py-3 text-sm animate-fade-up", res.ok ? "bg-primary-soft" : "bg-bg-soft")}>
          <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-primary" />
          <div>
            {!res.ok && <p className="mb-1 font-semibold">{th("explainNo")}</p>}
            <p>{res.feedback}</p>
            {res.misconception && (
              <p className="mt-1.5 text-fg-muted">
                {t("misconceptionSeen")}: {concept.misconceptions.find((m) => m.id === res.misconception)?.text}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
