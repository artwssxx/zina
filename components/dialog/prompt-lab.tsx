"use client";

import {
  Bot, Check, ChevronDown, CircleHelp, FlaskConical, Layers, Lightbulb, ListChecks, Play, RotateCcw, Table2, Target, ThumbsUp,
  TrendingUp, type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote, Chip, Spinner } from "@/components/ui/misc";
import { LIFT, MONO } from "@/components/progress/visuals";
import { api, ApiError } from "@/lib/api";
import { award, checkBadges, XP } from "@/lib/game";
import { findConcept, useZina } from "@/lib/store";
import type { Concept, DialogMessage, DialogSession, Locale } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  clamp02, createSession, latestSession, patchSession, useAutoJob, type Job, type ModeProps,
} from "./session";
import { ScoreBar, StartOverButton, XpChip } from "./shared";

const MAX_ITER = 3;
const RUBRIC = ["goal", "context", "format", "constraints", "examples"] as const;
type RubricKey = (typeof RUBRIC)[number];

const PRESETS: { key: "checklist" | "kid" | "table"; icon: LucideIcon }[] = [
  { key: "checklist", icon: ListChecks },
  { key: "kid", icon: Lightbulb },
  { key: "table", icon: Table2 },
];

interface LabGrade extends Record<RubricKey, number> {
  goal_reached: boolean;
  strongest_part: string;
  improve_question: string;
}

interface LabReply {
  output: string;
  grade: LabGrade;
  total: number;
  improved: boolean;
}

interface LabResult {
  goal?: string;
  criteria?: string[];
  source?: "course" | "preset";
  best?: number;
  improvedXp?: boolean;
  xp?: number;
}

interface Goal {
  goal: string;
  criteria: string[];
  source: "course" | "preset";
  ref: string;
}

interface IterMeta {
  grade: LabGrade;
  total: number;
  improved: boolean;
}

function courseGoal(concept: Concept): Goal | null {
  const task = concept.tasks.find((t) => t.type === "prompt_lab" && typeof t.payload?.goal === "string" && t.payload.goal.trim());
  if (!task) return null;
  const crit = Array.isArray(task.payload.success_criteria) ? task.payload.success_criteria : [];
  return {
    goal: String(task.payload.goal).trim(),
    criteria: crit.map((c: unknown) => String(c).trim()).filter(Boolean),
    source: "course",
    ref: `task:${task.id}`,
  };
}

/** Pairs of (prompt, graded output). */
function iterationsOf(s: DialogSession | undefined) {
  const out: { prompt: string; output: string; meta: IterMeta }[] = [];
  if (!s) return out;
  for (let i = 0; i < s.messages.length; i++) {
    const m = s.messages[i];
    const next = s.messages[i + 1];
    if (m.role === "user" && next?.role === "assistant" && next.meta) {
      out.push({ prompt: m.content, output: next.content, meta: next.meta as unknown as IterMeta });
      i++;
    }
  }
  return out;
}

/* ------------------------------------------------------------- AI + rewards */

async function labRun(id: string, locale: Locale) {
  const st = useZina.getState();
  const cur = st.dialogs[id];
  if (!cur) return;
  const r = (cur.result ?? {}) as LabResult;
  const last = cur.messages[cur.messages.length - 1];
  if (!last || last.role !== "user" || !r.goal) return;
  const prevIter = iterationsOf(cur).at(-1);
  const res = await api<LabReply>("/api/prompt-lab", {
    goal: r.goal,
    criteria: r.criteria ?? [],
    prompt: last.content,
    ...(prevIter ? { previous: prevIter.meta.total } : {}),
    locale,
  });
  const output = String(res.output ?? "").trim();
  if (!output || !res.grade) throw new ApiError("ai_invalid", "empty output", 200);
  const grade: LabGrade = {
    goal: clamp02(res.grade.goal),
    context: clamp02(res.grade.context),
    format: clamp02(res.grade.format),
    constraints: clamp02(res.grade.constraints),
    examples: clamp02(res.grade.examples),
    goal_reached: !!res.grade.goal_reached,
    strongest_part: String(res.grade.strongest_part ?? "").trim(),
    improve_question: String(res.grade.improve_question ?? "").trim(),
  };
  const total = RUBRIC.reduce((a, k) => a + grade[k], 0);
  const improved = !!prevIter && total > prevIter.meta.total;
  const meta: IterMeta = { grade, total, improved };

  const concept = findConcept(st, cur.concept_id)?.concept;
  // award once per lab session for an improved prompt
  const giveXp = improved && !r.improvedXp;
  const next = patchSession(id, (s) => {
    const rr = (s.result ?? {}) as LabResult;
    const messages: DialogMessage[] = [...s.messages, { role: "assistant", content: output, meta: meta as unknown as Record<string, unknown> }];
    const iters = messages.filter((m) => m.role === "assistant").length;
    return {
      ...s,
      messages,
      done: iters >= MAX_ITER,
      result: {
        ...rr,
        best: Math.max(rr.best ?? 0, total),
        ...(giveXp ? { improvedXp: true, xp: (rr.xp ?? 0) + XP.promptImproved } : {}),
      },
    };
  });
  if (!next) return;
  if (giveXp) award("prompt_improved", XP.promptImproved, concept?.title);
  const best = useZina.getState().counters.promptLabBest;
  if (total > best) useZina.getState().setCounter("promptLabBest", total);
  checkBadges();
}

/* ---------------------------------------------------------------- UI pieces */

function GoalCard({ goal, onChange }: { goal: Goal; onChange?: () => void }) {
  const t = useTranslations("dialog.lab");
  return (
    <section className="rounded-2xl border-[1.5px] border-fg bg-card p-5 shadow-[6px_6px_0_0_var(--step)] md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(MONO, "inline-flex items-center gap-1.5 text-primary")}>
          <Target className="size-3.5" /> {t("goalTitle")}
        </span>
        {goal.source === "course" && <Chip tone="primary">{t("fromCourse")}</Chip>}
        <div className="flex-1" />
        {onChange && (
          <Button variant="ghost" size="sm" onClick={onChange}>
            <Layers /> {t("changeGoal")}
          </Button>
        )}
      </div>
      <p className="mt-3 font-display text-lg font-semibold leading-snug text-fg text-pretty md:text-xl">{goal.goal}</p>
      {goal.criteria.length > 0 && (
        <div className="mt-5">
          <p className={cn(MONO, "text-fg-faint")}>{t("criteria")}</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {goal.criteria.map((c, i) => (
              <li key={i} className="flex items-start gap-2 rounded-lg border-[1.5px] border-line-strong bg-bg-soft px-3 py-2 text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" /> {c}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function PresetPicker({ concept, onPick }: { concept: Concept; onPick: (g: Goal) => void }) {
  const t = useTranslations("dialog.lab");
  const topic = concept.title;
  return (
    <section className="space-y-4" aria-labelledby="lab-pick">
      <div className="max-w-2xl">
        <h2 id="lab-pick" className="text-2xl">
          {t("pickTitle")}
        </h2>
        <p className="mt-1.5 text-fg-muted">{t("pickBody")}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {PRESETS.map(({ key, icon: Icon }, i) => {
          const goal: Goal = {
            goal: t(`presets.${key}.goal`, { topic }),
            criteria: [t(`presets.${key}.c1`, { topic }), t(`presets.${key}.c2`, { topic }), t(`presets.${key}.c3`, { topic })],
            source: "preset",
            ref: `preset:${key}`,
          };
          return (
            <div key={key} className="animate-fade-up" style={{ animationDelay: `${i * 70}ms` }}>
              <button
                type="button"
                onClick={() => onPick(goal)}
                className={cn(LIFT, "group flex h-full w-full flex-col rounded-2xl bg-card p-5 text-left")}
              >
                <span className={cn(MONO, "flex items-center gap-2 text-fg-faint")}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <Icon className="size-3.5 text-primary" />
                  {t(`presets.${key}.name`)}
                </span>
                <span className="mt-3 font-bold leading-snug text-fg">{goal.goal}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PromptEditor({
  initial,
  iteration,
  disabled,
  onRun,
  onFinish,
}: {
  initial: string;
  iteration: number;
  disabled?: boolean;
  onRun: (prompt: string) => void;
  onFinish?: () => void;
}) {
  const t = useTranslations("dialog.lab");
  const [value, setValue] = useState(initial);
  const run = () => {
    const v = value.trim();
    if (v && !disabled) onRun(v);
  };
  return (
    <section className="animate-fade-up rounded-2xl border-[1.5px] border-primary bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="lab-prompt" className="font-display text-base font-semibold">
          {iteration === 1 ? t("promptLabel") : t("improveLabel")}
        </label>
        <span className={cn(MONO, "flex items-center gap-2 text-fg-muted")}>
          <span className="flex items-end gap-1" aria-hidden>
            {Array.from({ length: MAX_ITER }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "w-3.5 rounded-t-[2px] border-[1.5px]",
                  i < iteration - 1 ? "border-fg bg-accent" : i === iteration - 1 ? "border-fg bg-primary" : "border-dashed border-line-strong",
                )}
                style={{ height: 8 + i * 4 }}
              />
            ))}
          </span>
          {t("attempt", { n: iteration, total: MAX_ITER })}
        </span>
      </div>
      {iteration > 1 && <p className="mt-1 text-sm text-fg-muted">{t("improveHint")}</p>}
      <Textarea
        id="lab-prompt"
        value={value}
        maxLength={4000}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            run();
          }
        }}
        placeholder={t("placeholder")}
        className="mt-3 min-h-36"
        disabled={disabled}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={run} disabled={!value.trim() || disabled}>
          <Play /> {t("run")}
        </Button>
        {onFinish && (
          <Button variant="ghost" onClick={onFinish} disabled={disabled}>
            {t("finish")}
          </Button>
        )}
        <span className="ml-auto hidden font-mono text-[11px] text-fg-faint md:inline">{t("runHint")}</span>
      </div>
    </section>
  );
}

function IterationCard({ index, prompt, output, meta, open }: { index: number; prompt: string; output: string; meta: IterMeta; open: boolean }) {
  const t = useTranslations("dialog.lab");
  const g = meta.grade;
  return (
    <details open={open} className="group animate-fade-up rounded-2xl border-[1.5px] border-line-strong bg-card open:border-fg">
      <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-5 [&::-webkit-details-marker]:hidden">
        <span className={cn(MONO, "text-fg-faint")}>{String(index + 1).padStart(2, "0")}</span>
        <span className="font-bold">{t("attemptShort", { n: index + 1 })}</span>
        {meta.improved && (
          <Chip tone="primary">
            <TrendingUp /> {t("improved")}
          </Chip>
        )}
        <Chip tone={g.goal_reached ? "accent" : "neutral"}>
          {g.goal_reached ? <Check /> : <Target />}
          {g.goal_reached ? t("reached") : t("notReached")}
        </Chip>
        <span className="ml-auto font-display text-2xl font-semibold tabular-nums">
          {meta.total}
          <span className="text-sm text-fg-faint">/10</span>
        </span>
        <ChevronDown className="size-4 text-fg-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-5 border-t-[1.5px] border-line-strong p-4 md:p-5">
        <div>
          <p className={cn(MONO, "text-fg-faint")}>{t("yourPrompt")}</p>
          <p className="mt-1.5 whitespace-pre-wrap rounded-r-xl border-l-4 border-primary bg-bg-soft p-3 font-mono text-[13px] leading-relaxed text-fg-muted">{prompt}</p>
        </div>
        <div>
          <p className={cn(MONO, "flex items-center gap-1.5 text-fg-faint")}>
            <Bot className="size-3.5" /> {t("output")}
          </p>
          <div className="mt-1.5 max-h-[420px] overflow-y-auto rounded-xl border-[1.5px] border-line-strong bg-bg p-4 scrollbar-thin">
            <Markdown>{output}</Markdown>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3.5">
            <p className={cn(MONO, "text-fg-faint")}>{t("rubricTitle")}</p>
            {RUBRIC.map((k) => (
              <ScoreBar key={k} label={t(`rubric.${k}`)} value={g[k]} />
            ))}
          </div>
          <div className="space-y-3">
            {g.strongest_part && (
              <div className="rounded-xl border-[1.5px] border-primary/50 bg-primary-soft p-4">
                <p className={cn(MONO, "flex items-center gap-2 text-primary")}>
                  <ThumbsUp className="size-3.5" /> {t("strongest")}
                </p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-fg">{g.strongest_part}</p>
              </div>
            )}
            {g.improve_question && (
              <div className="rounded-xl border-[1.5px] border-info/50 bg-info-soft p-4">
                <p className={cn(MONO, "flex items-center gap-2 text-info")}>
                  <CircleHelp className="size-3.5" /> {t("improveQuestion")}
                </p>
                <p className="mt-1.5 text-[15px] font-semibold leading-relaxed text-fg">{g.improve_question}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </details>
  );
}

/** Mini line: prompt score per attempt (0–10). */
function ScoreLine({ totals }: { totals: number[] }) {
  const t = useTranslations("dialog.lab");
  const W = 260;
  const H = 128;
  const padL = 30;
  const padR = 18;
  const padT = 20;
  const padB = 26;
  const x = (i: number) => padL + (i * (W - padL - padR)) / (MAX_ITER - 1);
  const y = (v: number) => padT + (1 - v / 10) * (H - padT - padB);
  const pts = totals.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={totals.length ? totals.map((v, i) => t("scorePoint", { n: i + 1, v })).join(", ") : t("scoreEmpty")}
    >
      {[0, 5, 10].map((v) => (
        <g key={v}>
          <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} className={v === 0 ? "stroke-fg" : "stroke-line-strong"} strokeWidth={v === 0 ? 1.5 : 1} strokeDasharray={v === 0 ? undefined : "3 4"} />
          <text x={padL - 8} y={y(v) + 3.5} textAnchor="end" className="fill-fg-faint font-mono text-[10px]">
            {v}
          </text>
        </g>
      ))}
      {totals.length > 1 && (
        <polyline points={pts} fill="none" className="stroke-primary" strokeWidth={2.5} strokeLinejoin="miter" strokeLinecap="square" />
      )}
      {Array.from({ length: MAX_ITER }, (_, i) => {
        const v = totals[i];
        return (
          <g key={i}>
            {v === undefined ? (
              <circle cx={x(i)} cy={y(0)} r={5} fill="none" className="stroke-line-strong" strokeDasharray="2 3" />
            ) : (
              <>
                <rect x={x(i) - 6} y={y(v) - 6} width={12} height={12} rx={2} className="animate-pop fill-accent stroke-fg" strokeWidth={1.5} style={{ animationDelay: `${i * 90}ms`, transformBox: "fill-box", transformOrigin: "center" }} />
                <text x={x(i)} y={y(v) - 12} textAnchor="middle" className="fill-fg font-mono text-[11px] font-bold">
                  {v}
                </text>
              </>
            )}
            <text x={x(i)} y={H - 6} textAnchor="middle" className="fill-fg-faint font-mono text-[10px] font-semibold">
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SidePanel({ totals }: { totals: number[] }) {
  const t = useTranslations("dialog.lab");
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border-[1.5px] border-line-strong bg-card p-5">
        <p className={cn(MONO, "text-fg-faint")}>{t("scoreLine")}</p>
        <div className="mt-3">
          <ScoreLine totals={totals} />
        </div>
        <p className={cn(MONO, "mt-1 text-center text-fg-faint")}>{t("scoreAxis")}</p>
      </section>
      <section className="rounded-2xl border-[1.5px] border-dashed border-line-strong bg-bg-soft p-5">
        <p className="font-display text-base font-semibold">{t("checklistTitle")}</p>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {RUBRIC.map((k) => (
            <li key={k} className="py-2 text-sm">
              <span className="block font-semibold text-fg">{t(`rubric.${k}`)}</span>
              <span className="block text-fg-muted">{t(`rubricHint.${k}`)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-fg-muted">{t("noAnswers")}</p>
      </section>
    </div>
  );
}

/* --------------------------------------------------------------------- mode */

export function PromptLabMode({ course, concept, locale }: ModeProps) {
  const t = useTranslations("dialog.lab");
  const fromCourse = useMemo(() => courseGoal(concept), [concept]);
  const [sessionId, setSessionId] = useState<string | null>(
    () => latestSession(useZina.getState().dialogs, concept.id, "prompt_lab")?.id ?? null,
  );
  const session = useZina((s) => (sessionId ? s.dialogs[sessionId] : undefined));
  const [picked, setPicked] = useState<Goal | null>(null);

  const job: Job = useMemo(() => {
    if (!session || session.done) return null;
    const last = session.messages[session.messages.length - 1];
    if (!last || last.role !== "user") return null;
    const id = session.id;
    return { key: `${id}:${session.messages.length}`, run: () => labRun(id, locale) };
  }, [session, locale]);
  const { waiting, error, retry } = useAutoJob(job);

  const iters = iterationsOf(session);
  const totals = iters.map((it) => it.meta.total);
  const r = (session?.result ?? {}) as LabResult;

  const sessionGoal: Goal | null =
    session && r.goal ? { goal: r.goal, criteria: r.criteria ?? [], source: r.source ?? "preset", ref: session.level ?? "" } : null;
  const goal = sessionGoal ?? fromCourse ?? picked;

  const restart = () => {
    setSessionId(null);
    setPicked(null);
  };

  const run = (prompt: string) => {
    if (!goal) return;
    let id = session && !session.done ? session.id : null;
    if (!id) {
      const s = createSession({
        concept_id: concept.id,
        course_id: course.id,
        kind: "prompt_lab",
        level: goal.ref,
        result: { goal: goal.goal, criteria: goal.criteria, source: goal.source },
      });
      id = s.id;
      setSessionId(id);
    }
    patchSession(id, (s) => ({ ...s, messages: [...s.messages, { role: "user", content: prompt }] }));
  };

  const finish = () => {
    if (!session) return;
    patchSession(session.id, (s) => ({ ...s, done: true }));
    checkBadges();
  };

  if (!goal) return <PresetPicker concept={concept} onPick={setPicked} />;

  const iteration = iters.length + 1;
  const lastPrompt = iters.at(-1)?.prompt ?? "";
  const showEditor = !session?.done && !waiting && !error && iteration <= MAX_ITER;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="primary" className="py-1 text-sm">
            <FlaskConical /> {t("sandbox")}
          </Chip>
          <div className="flex-1" />
          {session && <StartOverButton onClick={restart} />}
        </div>

        <GoalCard goal={goal} onChange={!session && !fromCourse ? () => setPicked(null) : undefined} />

        {iters.map((it, i) => (
          <IterationCard key={i} index={i} prompt={it.prompt} output={it.output} meta={it.meta} open={i === iters.length - 1} />
        ))}

        {waiting && (
          <div className="flex animate-fade-up items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-line-strong bg-card p-5" role="status">
            <Spinner />
            <span className="font-semibold text-fg-muted">{t("running")}</span>
          </div>
        )}
        {error && <AiErrorNote code={error} onRetry={retry} />}

        {showEditor && (
          <PromptEditor
            key={`${sessionId ?? "new"}-${iteration}`}
            initial={lastPrompt}
            iteration={iteration}
            onRun={run}
            onFinish={iters.length > 0 ? finish : undefined}
          />
        )}

        {session?.done && (
          <section
            className="animate-fade-up rounded-2xl border-[1.5px] border-fg bg-accent-soft p-5 shadow-[6px_6px_0_0_var(--step)] md:p-6"
            aria-live="polite"
          >
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 animate-step-in place-items-center rounded-lg border-[1.5px] border-fg bg-accent text-[#2b1f00] shadow-[3px_3px_0_0_var(--step)]">
                <Check className="size-6" strokeWidth={3} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl leading-tight">{t("doneTitle")}</h2>
                <p className="mt-0.5 text-sm text-fg-muted">{t("doneBody", { best: r.best ?? 0, n: iters.length })}</p>
              </div>
              {r.xp ? <XpChip amount={r.xp} /> : null}
            </div>
            <p className="mt-3 text-sm text-fg">{(r.best ?? 0) >= 9 ? t("bestHigh") : t("bestLow")}</p>
            <div className="mt-5">
              <Button onClick={restart}>
                <RotateCcw /> {t("again")}
              </Button>
            </div>
          </section>
        )}
      </div>

      <aside className="lg:sticky lg:top-24">
        <SidePanel totals={totals} />
      </aside>
    </div>
  );
}
