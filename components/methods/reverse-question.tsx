"use client";

import { Repeat2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote, Chip } from "@/components/ui/misc";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award, progressQuest, XP } from "@/lib/game";
import { useZina } from "@/lib/store";
import type { Concept } from "@/lib/types";
import { cn } from "@/lib/utils";

interface R {
  level: "recall" | "understanding" | "deep";
  fits: boolean;
  feedback: string;
  push: string;
}

/** Generation effect: the learner invents a QUESTION for a given answer. Recall-questions are fine, "why/how" ones are better. */
export function ReverseQuestion({ concept }: { concept: Concept }) {
  const t = useTranslations("methods");
  const locale = useLocale();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<R | null>(null);
  const answer = concept.reverse_answer || concept.title;
  async function send() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<R>("/api/judge", { kind: "reverse_question", answer, question: q, concept: conceptCtx(concept), locale });
      setRes(r);
      if (r.fits && r.level !== "recall") {
        award("reverse_question", XP.reverseQuestion);
        useZina.getState().bump("reverseQuestions");
        progressQuest("reverse_question");
      }
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      setBusy(false);
    }
  }
  const levels = ["recall", "understanding", "deep"] as const;
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-info-soft text-info"><Repeat2 className="size-5" /></span>
        <div>
          <p className="font-bold">{t("reverse.title")}</p>
          <p className="text-sm text-fg-muted">{t("reverse.body")}</p>
        </div>
      </div>
      <div className="mb-3 rounded-xl border border-dashed border-line-strong bg-bg-soft px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-fg-faint">{t("reverse.answerIs")}</span>
        <p className="text-lg font-bold">{answer}</p>
      </div>
      <Textarea rows={2} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("reverse.placeholder")} />
      <Button className="mt-3" onClick={send} loading={busy} disabled={q.trim().length < 8}>
        {t("reverse.check")}
      </Button>
      {err && <AiErrorNote className="mt-3" code={err} onRetry={send} />}
      {res && (
        <div className="mt-4 space-y-2 animate-fade-up">
          <div className="flex gap-1.5">
            {levels.map((l) => (
              <span
                key={l}
                className={cn(
                  "flex-1 rounded-lg px-2 py-1.5 text-center text-xs font-bold",
                  levels.indexOf(l) <= levels.indexOf(res.level) ? "bg-accent text-[#3d2c00]" : "bg-bg-sunk text-fg-faint",
                )}
              >
                {t(`reverse.levels.${l}`)}
              </span>
            ))}
          </div>
          {!res.fits && <Chip tone="error">{t("reverse.notFits")}</Chip>}
          <p className="text-sm">{res.feedback}</p>
          <p className="text-sm font-semibold text-primary">{res.push}</p>
        </div>
      )}
    </div>
  );
}
