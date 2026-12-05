"use client";

import {
  AlertTriangle, Baby, Brain, CalendarClock, Gauge, Lightbulb, Map as MapIcon, Plus, Repeat, StickyNote, Target,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Chip, EmptyState, Segmented } from "@/components/ui/misc";
import { StepMeter } from "@/components/stairs";
import { BoxStairs, SubjectIcon, useDayLabel } from "@/components/progress/visuals";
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
    <div className="space-y-8 animate-fade-up">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-fg-muted">{t("subtitle")}</p>
      </header>

      {!course ? (
        <>
          <EmptyState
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
            <div className="-mx-4 overflow-x-auto px-4 scrollbar-thin md:mx-0 md:px-0" role="tablist" aria-label={t("course")}>
              <div className="flex w-max gap-2 pb-1">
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
                        "flex h-11 max-w-[260px] items-center gap-2 rounded-xl border pl-1.5 pr-3.5 text-sm font-semibold transition-colors",
                        active ? "border-primary bg-primary-soft text-primary" : "border-line bg-card text-fg-muted hover:bg-bg-soft hover:text-fg",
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
    { key: "mastered", icon: Target, value: `${mastered}/${rows.length}` },
    { key: "strength", icon: Gauge, value: `${Math.round(strength * 100)}%` },
    { key: "due", icon: CalendarClock, value: String(dueCount) },
    { key: "traps", icon: AlertTriangle, value: String(traps.length) },
  ] as const;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ key, icon: Icon, value }) => (
          <div key={key} className="rounded-2xl border border-line bg-card p-4 shadow-soft">
            <div className="flex items-center gap-2 text-xs font-semibold text-fg-muted">
              <Icon className={cn("size-4", key === "traps" && traps.length ? "text-error" : "text-primary")} />
              {t(`stats.${key}`)}
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="concepts-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="concepts-title" className="text-lg font-bold">
              {t("table.title")}
            </h2>
            <p className="mt-0.5 text-sm text-fg-muted">{t("table.legend")}</p>
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="mt-4 rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("noConcepts")}</p>
        ) : (
          <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-card shadow-soft">
            <div className="hidden grid-cols-[minmax(0,1fr)_120px_170px] items-center gap-4 border-b border-line bg-bg-soft px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-fg-faint lg:grid">
              <span className="pl-8">{t("table.concept")}</span>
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

      <div className="grid gap-4 lg:grid-cols-2">
        <RubricCard rubric={rubric} />
        <TrapsCard traps={traps} />
      </div>

      <section aria-labelledby="muddy-title">
        <h2 id="muddy-title" className="flex items-center gap-2 text-lg font-bold">
          <StickyNote className="size-5 text-[#9a5b00] dark:text-accent" /> {t("muddy.title")}
        </h2>
        <p className="mt-0.5 text-sm text-fg-muted">{t("muddy.caption")}</p>
        {muddy.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line-strong p-5 text-sm text-fg-muted">{t("muddy.empty")}</p>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {muddy.map(({ concept, text }, i) => (
              <div
                key={concept.id}
                className={cn(
                  "relative flex animate-fade-up flex-col rounded-lg bg-accent-soft p-4 pt-5 shadow-soft",
                  i % 3 === 0 ? "-rotate-1" : i % 3 === 1 ? "rotate-[0.6deg]" : "rotate-[-0.4deg]",
                )}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <span className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 rounded-sm bg-accent/60" aria-hidden />
                <p className="text-xs font-bold uppercase tracking-wide text-[#7a5600] dark:text-accent">{concept.title}</p>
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
        "grid gap-x-4 gap-y-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_120px_170px] lg:items-center",
        weak && "bg-error-soft/40",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="w-5 shrink-0 text-right text-xs font-bold tabular-nums text-fg-faint">{index + 1}</span>
        <StepMeter steps={steps} size={26} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{concept.title}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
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

      <div className="flex items-center gap-6 pl-8 lg:contents">
        <div className="w-28 lg:w-auto">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-fg-muted lg:hidden">{t("table.mastery")}</span>
            <span className="font-bold tabular-nums">{mastery ? `${pct}%` : "—"}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg-sunk">
            <div
              className={cn("h-full rounded-full transition-[width] duration-500", pct >= 80 ? "bg-accent" : pct >= 50 ? "bg-primary" : "bg-error")}
              style={{ width: `${mastery ? Math.max(4, pct) : 0}%` }}
            />
          </div>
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

      <div className="flex flex-wrap gap-2 pl-8 lg:col-span-3 lg:pl-[78px]">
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
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Brain className="size-5 text-primary" /> {t("title")}
        </CardTitle>
        <p className="text-sm text-fg-muted">{t("caption")}</p>
      </CardHeader>
      <CardContent>
        {rubric.n === 0 ? (
          <p className="rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
        ) : (
          <>
            <ul className="space-y-1.5">
              {RUBRIC_KEYS.map((k) => {
                const v = rubric.avg[k];
                const weakest = rubric.weakest === k;
                return (
                  <li key={k} className={cn("rounded-xl px-3 py-2.5", weakest && "bg-error-soft")}>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold">{t(k)}</span>
                      {weakest && <Chip tone="error">{t("weakest")}</Chip>}
                      <span className="ml-auto font-bold tabular-nums">
                        {v.toFixed(1)}
                        <span className="font-normal text-fg-faint">/2</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-bg-sunk">
                      <div
                        className={cn("h-full rounded-full transition-[width] duration-700", weakest ? "bg-error" : v >= 1.5 ? "bg-accent" : "bg-primary")}
                        style={{ width: `${Math.max(3, (v / 2) * 100)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            {rubric.weakest && (
              <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-line p-3 text-sm">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-[#9a5b00] dark:text-accent" />
                <span>{t(`tips.${rubric.weakest}`)}</span>
              </p>
            )}
            <p className="mt-3 text-xs text-fg-faint">{t("basedOn", { n: rubric.n })}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- traps */

function TrapsCard({ traps }: { traps: MisconceptionHit[] }) {
  const t = useTranslations("gaps.traps");
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <AlertTriangle className="size-5 text-error" /> {t("title")}
        </CardTitle>
        <p className="text-sm text-fg-muted">{t("caption")}</p>
      </CardHeader>
      <CardContent>
        {traps.length === 0 ? (
          <p className="rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
        ) : (
          <ul className="space-y-2">
            {traps.slice(0, 8).map((x) => (
              <li key={`${x.concept.id}:${x.id}`} className="flex items-start gap-3 rounded-xl border border-line p-3">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-error-soft text-xs font-extrabold tabular-nums text-error">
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
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- calibration */

function CalibrationSection({ conceptIds }: { conceptIds?: string[] }) {
  const t = useTranslations("gaps.calibration");
  const [scope, setScope] = useState<"all" | "course">("all");
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 p-5 pb-0 sm:flex-row sm:items-start sm:justify-between sm:p-7 sm:pb-0">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">{t("kicker")}</p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight">{t("title")}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("caption")}</p>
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
      <div className="p-5 sm:p-7">
        <CalibrationMap conceptIds={scope === "course" ? conceptIds : undefined} />
      </div>
    </Card>
  );
}
