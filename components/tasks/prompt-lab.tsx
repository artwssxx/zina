"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Bot, CircleCheck, CircleDashed, HelpCircle, Play, Sparkles, Target, TrendingUp } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote, Chip } from "@/components/ui/misc";
import { api, ApiError } from "@/lib/api";
import { award, checkBadges, XP } from "@/lib/game";
import { useZina } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

const CRITERIA = ["goal", "context", "format", "constraints", "examples"] as const;
type Crit = (typeof CRITERIA)[number];

type Grade = Record<Crit, number> & { goal_reached: boolean; strongest_part: string; improve_question: string };
type Iteration = { prompt: string; output: string; total: number; grade: Grade; improved?: boolean };
type A = {
  prompt: string;
  best_total: number;
  goal_reached: boolean;
  strongest_part: string;
  improve_question: string;
  iterations: Iteration[];
};

const MAX_ITER = 3;

function bestOf(its: Iteration[]): Iteration | undefined {
  let best: Iteration | undefined;
  for (const it of its) {
    if (!best || it.total > best.total || (it.total === best.total && (it.grade.goal_reached || !best.grade.goal_reached))) best = it;
  }
  return best;
}

function RubricBars({ grade, total }: { grade: Grade; total: number }) {
  const t = useTranslations("types");
  return (
    <div className="rounded-xl border border-line bg-card p-3.5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-bold">{t("prompt_lab.rubric")}</p>
        <span className="text-sm font-extrabold tabular-nums">
          {total}
          <span className="font-semibold text-fg-faint">/10</span>
        </span>
      </div>
      <ul className="grid grid-cols-5 gap-2 sm:gap-3">
        {CRITERIA.map((c) => {
          const s = Math.max(0, Math.min(2, Math.round(grade[c] ?? 0)));
          return (
            <li key={c} className="min-w-0" aria-label={t("prompt_lab.critScore", { name: t(`prompt_lab.crit.${c}`), n: s })}>
              <div className="flex h-12 items-end gap-0.5" aria-hidden>
                {[1, 2].map((k) => (
                  <span
                    key={k}
                    className={cn("flex-1 rounded-t-md transition-colors duration-500", k <= s ? (s === 2 ? "bg-accent" : "bg-primary") : "bg-bg-sunk")}
                    style={{ height: `${k * 50}%` }}
                  />
                ))}
              </div>
              <p className="mt-1.5 truncate text-center text-[11px] font-semibold text-fg-muted" title={t(`prompt_lab.crit.${c}`)}>
                {t(`prompt_lab.crit.${c}`)}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function IterationView({ it, n }: { it: Iteration; n: number }) {
  const t = useTranslations("types");
  return (
    <div className="animate-fade-up space-y-3">
      <div className="rounded-2xl border border-line bg-bg-soft p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-card text-fg-muted shadow-soft">
            <Bot className="size-4" aria-hidden />
          </span>
          <p className="text-sm font-bold">{t("prompt_lab.output", { n })}</p>
          <span className="ml-auto flex items-center gap-1.5">
            {it.improved && (
              <Chip tone="accent" className="animate-pop">
                <TrendingUp /> {t("prompt_lab.improved", { xp: XP.promptImproved })}
              </Chip>
            )}
            {it.grade.goal_reached ? (
              <Chip tone="primary">
                <CircleCheck /> {t("prompt_lab.reached")}
              </Chip>
            ) : (
              <Chip tone="neutral">
                <CircleDashed /> {t("prompt_lab.notReached")}
              </Chip>
            )}
          </span>
        </div>
        <div className="max-h-80 overflow-y-auto rounded-xl border border-line bg-card px-4 py-3 scrollbar-thin">
          <Markdown className="text-[15px]">{it.output || "—"}</Markdown>
        </div>
      </div>
      <RubricBars grade={it.grade} total={it.total} />
      <div className="grid gap-2 sm:grid-cols-2">
        {it.grade.strongest_part && (
          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-card p-3 text-sm">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <p>
              <span className="font-semibold">{t("prompt_lab.strongest")}: </span>
              <span className="text-fg-muted">{it.grade.strongest_part}</span>
            </p>
          </div>
        )}
        {it.grade.improve_question && (
          <div className="flex items-start gap-2.5 rounded-xl border border-info/30 bg-info-soft p-3 text-sm">
            <HelpCircle className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
            <p>
              <span className="font-semibold">{t("prompt_lab.question")}: </span>
              <span className="text-fg">{it.grade.improve_question}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const locale = useLocale();
  const id = useId();
  const goal = String(task.payload.goal ?? "");
  const criteria: string[] = Array.isArray(task.payload.success_criteria) ? task.payload.success_criteria : [];
  const its: Iteration[] = value?.iterations ?? [];
  const latest = useRef(its);
  useEffect(() => {
    latest.current = value?.iterations ?? [];
  }, [value]);

  const [draft, setDraft] = useState(its[its.length - 1]?.prompt ?? "");
  const [view, setView] = useState<number>(Math.max(0, its.length - 1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const left = MAX_ITER - its.length;
  const best = bestOf(its);

  const run = async () => {
    const prompt = draft.trim();
    if (!prompt || busy || latest.current.length >= MAX_ITER) return;
    setBusy(true);
    setError(null);
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    const prev = latest.current[latest.current.length - 1];
    try {
      const r = await api<{ output: string; grade: Grade; total: number; improved: boolean }>(
        "/api/prompt-lab",
        { goal, criteria, prompt, previous: prev?.total, locale },
        { signal: ctrl.signal },
      );
      const total = Math.max(0, Math.min(10, Math.round(Number(r.total) || 0)));
      const it: Iteration = { prompt, output: String(r.output ?? ""), total, grade: r.grade, improved: !!r.improved };
      const next = [...latest.current, it];
      latest.current = next;
      const b = bestOf(next)!;
      onChange({
        prompt: b.prompt,
        best_total: b.total,
        goal_reached: !!b.grade.goal_reached,
        strongest_part: b.grade.strongest_part ?? "",
        improve_question: b.grade.improve_question ?? "",
        iterations: next,
      });
      setView(next.length - 1);
      // gamification: never select new objects from the store in render — read/write via getState() here
      const s = useZina.getState();
      if (total > s.counters.promptLabBest) s.setCounter("promptLabBest", total);
      if (r.improved) award("prompt_improved", XP.promptImproved, t("prompt_lab.xpLabel"));
      checkBadges();
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError(e instanceof ApiError ? e.code : "generic");
    } finally {
      if (abort.current === ctrl) setBusy(false);
    }
  };

  const shown = its[Math.min(view, its.length - 1)];

  return (
    <div className="space-y-4">
      {/* goal */}
      <div className="rounded-2xl border border-line bg-card p-4 shadow-soft">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <Target className="size-4.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-fg-muted">{t("prompt_lab.goal")}</p>
            <p className="text-[15px] font-bold leading-snug">{goal}</p>
          </div>
        </div>
        {criteria.length > 0 && (
          <div className="mt-3 border-t border-line pt-3">
            <p className="mb-1.5 text-xs font-semibold text-fg-muted">{t("prompt_lab.criteria")}</p>
            <ul className="space-y-1">
              {criteria.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-fg-faint" aria-hidden />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* iteration dots */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5" role="tablist" aria-label={t("prompt_lab.attempts")}>
          {Array.from({ length: MAX_ITER }, (_, i) => {
            const it = its[i];
            const isBest = !!it && it === best;
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={!!it && view === i}
                disabled={!it}
                onClick={() => setView(i)}
                aria-label={it ? t("prompt_lab.attemptScore", { n: i + 1, total: it.total }) : t("prompt_lab.attemptEmpty", { n: i + 1 })}
                className={cn(
                  "grid h-8 min-w-8 place-items-center rounded-full px-2 text-xs font-bold tabular-nums transition-colors disabled:cursor-default",
                  it
                    ? view === i
                      ? "bg-primary text-primary-fg shadow-soft"
                      : "border border-line-strong bg-card text-fg hover:border-primary/50"
                    : "border border-dashed border-line-strong text-fg-faint",
                  isBest && its.length > 1 && view !== i && "border-accent",
                )}
              >
                {it ? it.total : i + 1}
              </button>
            );
          })}
        </div>
        <span className="text-sm font-semibold text-fg-muted tabular-nums">
          {t("prompt_lab.counter", { n: Math.min(its.length + (left > 0 && !disabled ? 1 : 0), MAX_ITER), max: MAX_ITER })}
        </span>
        {best && its.length > 1 && (
          <span className="ml-auto text-xs text-fg-faint">{t("prompt_lab.best", { total: best.total })}</span>
        )}
      </div>

      {/* composer */}
      {!disabled && left > 0 && (
        <div className="rounded-2xl border border-line-strong bg-card p-3 shadow-soft focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15">
          <label htmlFor={id} className="mb-1 block px-1 text-sm font-bold">
            {its.length ? t("prompt_lab.improveLabel") : t("prompt_lab.promptLabel")}
          </label>
          <Textarea
            id={id}
            rows={5}
            value={draft}
            disabled={busy}
            placeholder={t("prompt_lab.placeholder")}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                void run();
              }
            }}
            className="border-0 bg-transparent px-1 focus:ring-0"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1">
            <span className="text-xs text-fg-faint">{t("prompt_lab.left", { n: left })}</span>
            <Button onClick={run} loading={busy} disabled={draft.trim().length < 10}>
              {!busy && <Play />} {busy ? t("prompt_lab.running") : t("prompt_lab.run")}
            </Button>
          </div>
        </div>
      )}
      {!disabled && left === 0 && (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-fg-muted">{t("prompt_lab.noneLeft")}</p>
      )}

      {error && !busy && <AiErrorNote code={error} onRetry={run} />}

      {busy && (
        <div className="space-y-2 rounded-2xl border border-line bg-bg-soft p-4" aria-live="polite">
          <p className="flex items-center gap-2 text-sm text-fg-muted">
            <Bot className="size-4 animate-pulse" aria-hidden /> {t("prompt_lab.thinking")}
          </p>
          <div className="h-3 w-3/4 animate-pulse rounded bg-bg-sunk" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-bg-sunk" />
        </div>
      )}

      {shown && !busy && (
        <div key={view}>
          {its.length > 1 && (
            <details className="mb-3 rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm">
              <summary className="cursor-pointer font-semibold text-fg-muted">{t("prompt_lab.showPrompt", { n: view + 1 })}</summary>
              <p className="mt-2 whitespace-pre-wrap text-fg">{shown.prompt}</p>
            </details>
          )}
          <IterationView it={shown} n={view + 1} />
        </div>
      )}
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => (v?.iterations?.length ?? 0) >= 1,
};
export default mod;
