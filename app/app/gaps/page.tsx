"use client";

import { AlertTriangle, Baby, Lightbulb, Map as MapIcon, Plus, Repeat } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Chip, EmptyState, Segmented } from "@/components/ui/misc";
import { StepMeter } from "@/components/stairs";
import {
  BoxStairs, CountUp, MONO, PageHead, PANEL, StepBar, SubjectIcon, useDayLabel, useEntered,
} from "@/components/progress/visuals";
import { CalibrationMap } from "@/components/progress/calibration-map";
import {
  misconceptionsOf, orderedConcepts, rubricAverages, RUBRIC_KEYS, stepsOf, type MisconceptionHit,
} from "@/components/progress/compute";
import { useZina } from "@/lib/store";
import { isDue } from "@/lib/game";
import type { Course, Mastery } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function GapsPage() {
  const t = useTranslations("gaps");
  const courses = useZina((s) => s.courses);
  const courseOrder = useZina((s) => s.courseOrder);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("course");
    if (id) setPicked(id);
  }, []);

  const list = useMemo(() => courseOrder.map((id) => courses[id]).filter(Boolean), [courseOrder, courses]);
  const course = (picked && courses[picked]) || list[0];

  return (
    <div className="space-y-10">
      <PageHead className="animate-fade-up" title={t("title")} sub={t("subtitle")} />

      {!course ? (
        <>
          <EmptyState
            className="animate-fade-up"
            icon={<MapIcon />}
            title={t("empty.title")}
            body={t("empty.body")}
            action={
              <Link href="/app/new" className={buttonVariants({ size: "lg" })}>
                <Plus /> {t("empty.cta")}
              </Link>
            }
          />
          <CalibrationSection />
        </>
      ) : (
        <>
          {list.length > 1 && (
            <div className="-mx-4 -mt-4 overflow-x-auto px-4 pb-1 scrollbar-thin md:mx-0 md:px-0" role="tablist" aria-label={t("course")}>
              <div className="inline-flex w-max gap-1 rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-1">
                {list.map((c) => {
                  const active = c.id === course.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPicked(c.id)}
                      className={cn(
                        "flex h-10 max-w-[260px] items-center gap-2 rounded-lg pl-1.5 pr-3.5 text-sm font-semibold transition-colors",
                        active ? "bg-fg text-bg" : "text-fg-muted hover:bg-card hover:text-fg",
                      )}
                    >
                      <SubjectIcon subject={c.subject} size="sm" />
                      <span className="truncate">{c.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <CourseGaps key={course.id} course={course} />
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- course */

function CourseGaps({ course }: { course: Course }) {
  const t = useTranslations("gaps");
  const attemptsMap = useZina((s) => s.attempts);
  const notes = useZina((s) => s.notes);
  const mastery = useZina((s) => s.mastery);

  const concepts = useMemo(() => orderedConcepts(course), [course]);
  const conceptIds = useMemo(() => concepts.map((c) => c.id), [concepts]);
  const attempts = useMemo(() => Object.values(attemptsMap).filter((a) => a.course_id === course.id), [attemptsMap, course.id]);
  const traps = useMemo(() => misconceptionsOf(course, attempts), [course, attempts]);
  const rubric = useMemo(() => rubricAverages(attempts), [attempts]);
  const rows = useMemo(
    () =>
      concepts.map((c) => ({
        concept: c,
        steps: stepsOf(attemptsMap, notes, c),
        mastery: mastery[c.id],
        traps: traps.filter((x) => x.concept.id === c.id).reduce((s, x) => s + x.count, 0),
      })),
    [concepts, attemptsMap, notes, mastery, traps],
  );
  const muddy = useMemo(
    () => concepts.filter((c) => notes[c.id]?.muddiest?.trim()).map((c) => ({ concept: c, text: notes[c.id]!.muddiest!.trim() })),
    [concepts, notes],
  );

  const mastered = rows.filter((r) => r.steps >= 3).length;
  const strength = rows.length ? rows.reduce((s, r) => s + (r.mastery?.score ?? 0), 0) / rows.length : 0;
  const dueCount = rows.filter((r) => isDue(r.mastery?.due_at)).length;

  const stats = [
    { key: "mastered", value: mastered, suffix: `/${rows.length}`, alert: false },
    { key: "strength", value: Math.round(strength * 100), suffix: "%", alert: false },
    { key: "due", value: dueCount, suffix: "", alert: false },
    { key: "traps", value: traps.length, suffix: "", alert: traps.length > 0 },
  ] as const;

  return (
    <div className="space-y-12">
      <dl className={cn(PANEL, "grid animate-fade-up grid-cols-2 gap-[1.5px] overflow-hidden bg-line-strong lg:grid-cols-4")}>
        {stats.map(({ key, value, suffix, alert }) => (
          <div key={key} className="bg-card p-4 sm:p-5">
            <dt className={cn(MONO, alert ? "text-error" : "text-fg-faint")}>{t(`stats.${key}`)}</dt>
            <dd className={cn("mt-2.5 font-display text-3xl font-semibold leading-none sm:text-4xl", alert && "text-error")}>
              <CountUp value={value} />
              {suffix && <span className="text-xl text-fg-faint sm:text-2xl">{suffix}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="concepts-title" className="animate-fade-up" style={{ animationDelay: "80ms" }}>
        <h2 id="concepts-title" className="text-2xl">
          {t("table.title")}
        </h2>
        <p className="mt-1.5 text-sm text-fg-muted">{t("table.legend")}</p>
        {rows.length === 0 ? (
          <p className="mt-5 rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("noConcepts")}</p>
        ) : (
          <div className={cn(PANEL, "mt-5 overflow-hidden")}>
            <div className={cn(MONO, "hidden grid-cols-[minmax(0,1fr)_140px_170px] items-center gap-4 border-b-[1.5px] border-line-strong bg-bg-soft px-5 py-3 text-fg-faint lg:grid")}>
              <span className="pl-[80px]">{t("table.concept")}</span>
              <span>{t("table.mastery")}</span>
              <span>{t("table.box")}</span>
            </div>
            <ul className="divide-y divide-line">
              {rows.map((r, i) => (
                <ConceptRow key={r.concept.id} index={i} course={course} {...r} />
              ))}
            </ul>
          </div>
        )}
      </section>

      <CalibrationSection conceptIds={conceptIds} />

      <div className="grid gap-5 lg:grid-cols-2">
        <RubricCard rubric={rubric} />
        <TrapsCard traps={traps} />
      </div>

      <section aria-labelledby="muddy-title">
        <h2 id="muddy-title" className="text-2xl">
          {t("muddy.title")}
        </h2>
        <p className="mt-1.5 text-sm text-fg-muted">{t("muddy.caption")}</p>
        {muddy.length === 0 ? (
          <p className="mt-5 rounded-xl border-[1.5px] border-dashed border-line-strong p-5 text-sm text-fg-muted">{t("muddy.empty")}</p>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {muddy.map(({ concept, text }, i) => (
              <div
                key={concept.id}
                className={cn(
                  "relative flex animate-fade-up flex-col rounded-md border-[1.5px] border-fg/80 bg-accent-soft p-4 pt-5 shadow-[3px_3px_0_0_var(--step)]",
                  i % 3 === 0 ? "-rotate-1" : i % 3 === 1 ? "rotate-[0.6deg]" : "rotate-[-0.4deg]",
                )}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <span className="absolute -top-2.5 left-1/2 h-4 w-14 -translate-x-1/2 rounded-[2px] border border-fg/20 bg-accent/70" aria-hidden />
                <p className={cn(MONO, "text-[#7a5600] dark:text-accent")}>{concept.title}</p>
                <p className="mt-2 flex-1 whitespace-pre-wrap text-[15px] leading-relaxed">{text}</p>
                <Link
                  href={`/app/course/${course.id}?concept=${encodeURIComponent(concept.id)}&explain=1`}
                  className={buttonVariants({ variant: "link", size: "sm", className: "mt-3 self-start" })}
                >
                  <Lightbulb /> {t("muddy.explain")}
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- row */

function ConceptRow({
  index,
  course,
  concept,
  steps,
  mastery,
  traps,
}: {
  index: number;
  course: Course;
  concept: Course["concepts"][number];
  steps: number;
  mastery?: Mastery;
  traps: number;
}) {
  const t = useTranslations("gaps");
  const dayLabel = useDayLabel();
  const pct = Math.round((mastery?.score ?? 0) * 100);
  const due = isDue(mastery?.due_at);
  const weak = !!mastery && steps > 0 && (mastery.score < 0.5 || (traps > 0 && steps < 3));
  const action = "h-11 lg:h-9";

  return (
    <li
      className={cn(
        "grid animate-fade-up gap-x-4 gap-y-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_140px_170px] lg:items-center",
        weak && "bg-error-soft/50 shadow-[inset_4px_0_0_0_var(--error)]",
      )}
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn(MONO, "w-6 shrink-0 text-right text-fg-faint")}>{String(index + 1).padStart(2, "0")}</span>
        <StepMeter steps={steps} size={26} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{concept.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-fg-muted">{t(`steps.${Math.max(0, Math.min(3, steps))}`)}</span>
            {weak && (
              <Chip tone="error">
                <AlertTriangle /> {t("table.weak")}
              </Chip>
            )}
            {traps > 0 && <Chip tone="neutral">{t("table.traps", { n: traps })}</Chip>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-6 pl-9 lg:contents">
        <div className="w-32 lg:w-auto">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-fg-muted lg:hidden">{t("table.mastery")}</span>
            <span className="font-mono font-semibold tabular-nums">{mastery ? `${pct}%` : "—"}</span>
          </div>
          <StepBar
            className="mt-1.5"
            value={mastery ? pct : 0}
            max={100}
            segments={10}
            size="sm"
            tone={pct >= 80 ? "accent" : pct >= 50 ? "primary" : "error"}
            label={t("table.mastery")}
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          {mastery ? (
            <>
              <BoxStairs box={mastery.leitner_box} size={20} />
              <div className="leading-tight">
                <p className="font-semibold">{t("table.boxN", { n: mastery.leitner_box })}</p>
                <p className={cn(due ? "font-semibold text-primary" : "text-fg-muted")}>
                  {due ? t("table.dueNow") : dayLabel(mastery.due_at)}
                </p>
              </div>
            </>
          ) : (
            <span className="text-fg-faint">{t("table.notStarted")}</span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pl-9 lg:col-span-3 lg:pl-[80px]">
        <Link
          href={`/app/review?concept=${encodeURIComponent(concept.id)}`}
          className={buttonVariants({ variant: due ? "primary" : "secondary", size: "sm", className: action })}
        >
          <Repeat /> {t("actions.review")}
        </Link>
        <Link
          href={`/app/course/${course.id}?concept=${encodeURIComponent(concept.id)}&explain=1`}
          className={buttonVariants({ variant: "outline", size: "sm", className: action })}
        >
          <Lightbulb /> {t("actions.explain")}
        </Link>
        <Link
          href={`/app/dialog/newbie/${encodeURIComponent(concept.id)}`}
          className={buttonVariants({ variant: "outline", size: "sm", className: action })}
        >
          <Baby /> {t("actions.newbie")}
        </Link>
      </div>
    </li>
  );
}

/* ---------------------------------------------------------------- rubric */

function RubricCard({ rubric }: { rubric: ReturnType<typeof rubricAverages> }) {
  const t = useTranslations("gaps.rubric");
  const entered = useEntered(150);
  return (
    <section className={cn(PANEL, "p-5 sm:p-6")} aria-labelledby="rubric-title">
      <h2 id="rubric-title" className="text-xl">
        {t("title")}
      </h2>
      <p className="mt-1.5 text-sm text-fg-muted">{t("caption")}</p>
      {rubric.n === 0 ? (
        <p className="mt-5 rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
      ) : (
        <>
          <ul className="mt-5 space-y-4">
            {RUBRIC_KEYS.map((k, i) => {
              const v = rubric.avg[k];
              const weakest = rubric.weakest === k;
              return (
                <li key={k}>
                  <div className="flex items-center gap-2 text-sm">
                    <span className={cn("font-semibold", weakest && "text-error")}>{t(k)}</span>
                    {weakest && <Chip tone="error">{t("weakest")}</Chip>}
                    <span className="ml-auto font-display text-base font-semibold tabular-nums">
                      {v.toFixed(1)}
                      <span className="text-xs text-fg-faint">/2</span>
                    </span>
                  </div>
                  <div className="relative mt-2 h-3.5 overflow-hidden rounded-[4px] border-[1.5px] border-line-strong bg-bg-sunk">
                    <div
                      className={cn(
                        "h-full border-r-[1.5px] border-fg transition-[width] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]",
                        weakest ? "bg-error" : v >= 1.5 ? "bg-accent" : "bg-primary",
                      )}
                      style={{ width: entered ? `${Math.max(3, (v / 2) * 100)}%` : 0, transitionDelay: `${i * 80}ms` }}
                    />
                    <span className="absolute inset-y-0 left-1/2 w-px bg-fg/25" aria-hidden />
                  </div>
                </li>
              );
            })}
          </ul>
          {rubric.weakest && (
            <p className="mt-6 flex items-start gap-2.5 rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-3.5 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-[#9a5b00] dark:text-accent" />
              <span>{t(`tips.${rubric.weakest}`)}</span>
            </p>
          )}
          <p className={cn(MONO, "mt-4 text-fg-faint")}>{t("basedOn", { n: rubric.n })}</p>
        </>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- traps */

function TrapsCard({ traps }: { traps: MisconceptionHit[] }) {
  const t = useTranslations("gaps.traps");
  return (
    <section className={cn(PANEL, "p-5 sm:p-6")} aria-labelledby="traps-title">
      <h2 id="traps-title" className="text-xl">
        {t("title")}
      </h2>
      <p className="mt-1.5 text-sm text-fg-muted">{t("caption")}</p>
      {traps.length === 0 ? (
        <p className="mt-5 rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {traps.slice(0, 8).map((x, i) => (
            <li
              key={`${x.concept.id}:${x.id}`}
              className="flex animate-fade-up items-start gap-3 py-3"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <span className="mt-0.5 shrink-0 rounded-md border-[1.5px] border-error px-1.5 py-px font-mono text-xs font-semibold tabular-nums text-error">
                ×{x.count}
              </span>
              <div className="min-w-0">
                <p className="text-[15px] leading-snug">{x.text}</p>
                <p className="mt-1 text-xs text-fg-muted">{x.concept.title}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- calibration */

function CalibrationSection({ conceptIds }: { conceptIds?: string[] }) {
  const t = useTranslations("gaps.calibration");
  const [scope, setScope] = useState<"all" | "course">("all");
  return (
    <section
      className="animate-fade-up rounded-2xl border-[1.5px] border-fg bg-card p-5 shadow-[6px_6px_0_0_var(--step)] sm:p-7"
      style={{ animationDelay: "120ms" }}
      aria-labelledby="calibration-title"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <h2 id="calibration-title" className="text-2xl">
            {t("title")}
          </h2>
          <p className="mt-1.5 text-sm text-fg-muted">{t("caption")}</p>
        </div>
        {conceptIds && (
          <Segmented
            size="sm"
            value={scope}
            onChange={setScope}
            options={[
              { value: "all", label: t("scopeAll") },
              { value: "course", label: t("scopeCourse") },
            ]}
            className="shrink-0 self-start"
          />
        )}
      </div>
      <CalibrationMap key={scope} className="mt-7" conceptIds={scope === "course" ? conceptIds : undefined} />
    </section>
  );
}
