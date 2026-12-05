"use client";

import { DoorOpen, Lock, RefreshCw, Timer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AiErrorNote } from "@/components/ui/misc";
import { HintStairs } from "@/components/stairs";
import { ExplainBack } from "@/components/methods/explain-back";
import { HintKindLabel } from "./hint-kind";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award, progressQuest, XP } from "@/lib/game";
import { useZina } from "@/lib/store";
import type { Attempt, Concept, Course, Hint, Task } from "@/lib/types";
import { cn } from "@/lib/utils";

const THINK_SECONDS = 20;

export function HintLadder({
  course,
  concept,
  task,
  attempt,
  solved,
  onOpenExit,
}: {
  course: Course;
  concept: Concept;
  task: Task;
  attempt?: Attempt;
  solved: boolean;
  onOpenExit: () => void;
}) {
  const t = useTranslations("hints");
  const locale = useLocale();
  const update = useZina((s) => s.updateAttempt);
  const used = attempt?.hints_used ?? 0;
  const shown = attempt?.hints_shown ?? [];
  const fails = attempt?.fails ?? 0;
  const [busy, setBusy] = useState<"next" | "another" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [left, setLeft] = useState(THINK_SECONDS);

  const attempted = fails > 0 || !!attempt?.last_answer;
  useEffect(() => {
    if (used > 0 || attempted) return;
    const id = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [used, attempted]);

  const explainedStep = (step: number) => (attempt?.explanations ?? []).some((e) => e.step === step && e.ok);
  const nextLevel = Math.min(3, used + 1) as 1 | 2 | 3;
  const gateThink = used === 0 && !attempted && left > 0;
  const gateExplain = used >= 1 && used < 3 && !explainedStep(used);
  const exitOpen = used >= 3 || fails >= 3;

  async function request(another: boolean) {
    setBusy(another ? "another" : "next");
    setErr(null);
    const level = (another ? Math.max(1, used) : nextLevel) as 1 | 2 | 3;
    try {
      const h = await api<Hint & { generated: boolean; fallback?: boolean }>("/api/hint", {
        task,
        level,
        shownKinds: shown.filter((x) => x.level === level).map((x) => x.kind),
        lastAnswer: attempt?.last_answer,
        misconception: attempt?.last_misconception,
        concept: conceptCtx(concept),
        material: course.source_text,
        locale,
        another,
      });
      const hint: Hint = { level, kind: h.kind, text: h.fallback ? t("fallback") : h.text };
      update(task, course.id, {
        hints_used: another ? used : level,
        hints_shown: [...shown, hint],
        hint_kinds: [...(attempt?.hint_kinds ?? []), hint.kind],
      });
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      setBusy(null);
    }
  }

  const priorAi = shown.map((h) => h.text);

  return (
    <div className="rounded-xl border-[1.5px] border-line-strong bg-card p-4 md:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="font-bold">{t("title")}</p>
          <p className="text-xs text-fg-muted">{t("noPenalty")}</p>
        </div>
        <HintStairs used={used} />
      </div>

      {shown.length > 0 && (
        <ol className="mb-4 space-y-2.5">
          {shown.map((h, i) => (
            <li key={i} className="rounded-xl border border-line bg-bg-soft p-3.5 animate-fade-up">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-fg-faint">{t("level", { n: h.level })}</span>
                <HintKindLabel kind={h.kind} />
              </div>
              <p className="text-[15px] leading-relaxed">{h.text}</p>
            </li>
          ))}
        </ol>
      )}

      {!solved && (
        <div className="space-y-3">
          {gateExplain && (
            <div className="rounded-xl border border-primary/25 p-3.5">
              <ExplainBack
                key={`exp-${used}`}
                concept={concept}
                material={course.source_text}
                context={`${task.prompt}`}
                priorAi={priorAi}
                title={t("explainFirst")}
                compactMeter
                onResult={(r, text) => {
                  const entry = {
                    step: used,
                    text,
                    ok: r.ok,
                    covered_points: r.covered_points,
                    misconception: r.misconception,
                    feedback: r.feedback,
                    at: new Date().toISOString(),
                  };
                  update(task, course.id, {
                    explanations: [...(attempt?.explanations ?? []), entry],
                    last_misconception: r.misconception ?? attempt?.last_misconception ?? null,
                  });
                  if (r.ok) {
                    award("explanation_ok", XP.explanationOk);
                    progressQuest("own_words");
                  }
                }}
              />
            </div>
          )}

          {used < 3 && (
            <Button
              className="w-full"
              variant={used === 0 ? "secondary" : "outline"}
              onClick={() => request(false)}
              loading={busy === "next"}
              disabled={gateThink || gateExplain || !!busy}
            >
              {gateThink ? (
                <>
                  <Timer /> {t("thinkShort", { s: left })}
                </>
              ) : gateExplain ? (
                <>
                  <Lock /> {t("take", { n: nextLevel })}
                </>
              ) : (
                t("take", { n: nextLevel })
              )}
            </Button>
          )}
          {gateThink && <p className="text-center text-xs text-fg-muted">{t("thinkTimer", { s: left })}</p>}
          {gateThink && (
            <div className="h-1 overflow-hidden rounded-full bg-bg-sunk">
              <div className="h-full bg-primary/50 transition-[width] duration-1000 ease-linear" style={{ width: `${((THINK_SECONDS - left) / THINK_SECONDS) * 100}%` }} />
            </div>
          )}
          {used >= 1 && (
            <Button variant="ghost" size="sm" className="w-full" onClick={() => request(true)} loading={busy === "another"} disabled={!!busy}>
              <RefreshCw /> {t("another")}
            </Button>
          )}
          {err && <AiErrorNote code={err} onRetry={() => request(busy === "another")} />}

          <div className={cn("rounded-xl border border-dashed p-3.5", exitOpen ? "border-accent bg-accent-soft/50" : "border-line")}>
            <div className="flex items-start gap-3">
              <DoorOpen className={cn("mt-0.5 size-5 shrink-0", exitOpen ? "text-[#9a5b00] dark:text-accent" : "text-fg-faint")} />
              <div className="flex-1">
                <p className="text-sm font-bold">{t("honestExit")}</p>
                <p className="text-xs text-fg-muted">{exitOpen ? t("honestExitBody") : t("honestExitLocked")}</p>
              </div>
            </div>
            {exitOpen && (
              <Button variant="accent" size="sm" className="mt-3 w-full" onClick={onOpenExit}>
                {t("honestExit")}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
