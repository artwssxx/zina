"use client";

import {
  ArrowRight, Brain, Check, ChevronRight, Flag, Flame, Footprints, Loader2, MessageCircleQuestion, PenLine, Plus,
  Repeat, Scale, Snowflake, Swords, Target, Trophy, Undo2, Users, Zap,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Chip, EmptyState, Progress, Segmented, Skeleton } from "@/components/ui/misc";
import { StepMeter } from "@/components/stairs";
import {
  ConceptStaircase, FloorStairs, ProgressRing, SubjectIcon, useDayLabel,
} from "@/components/progress/visuals";
import {
  dueItems, freezesLeft, isBuilding, nextDueDate, nextStep, orderedConcepts, stepsOf,
} from "@/components/progress/compute";
import { useZina } from "@/lib/store";
import { ensureQuests, floorOf, floorProgress, XP_PER_FLOOR } from "@/lib/game";
import type { Attempt, ConceptNotes, Course, Mastery } from "@/lib/types";
import { cn, daysBetween, todayKey } from "@/lib/utils";

const QUEST_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  no_hints: Footprints,
  explain_newbie: Users,
  close_weak: Target,
  socratic: MessageCircleQuestion,
  own_words: PenLine,
  debate: Swords,
  reverse_question: Undo2,
  thinking_task: Brain,
  honest_bet: Scale,
};

const GOALS = [1, 3, 5] as const;

function greetingKey(h: number) {
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "day";
  if (h >= 18 && h < 23) return "evening";
  return "night";
}

export default function TodayPage() {
  const t = useTranslations("today");
  const format = useFormatter();
  const profile = useZina((s) => s.profile);
  const courses = useZina((s) => s.courses);
  const courseOrder = useZina((s) => s.courseOrder);
  const mastery = useZina((s) => s.mastery);
  const attempts = useZina((s) => s.attempts);
  const notes = useZina((s) => s.notes);

  useEffect(() => {
    ensureQuests();
  }, []);

  const courseList = useMemo(() => courseOrder.map((id) => courses[id]).filter(Boolean), [courseOrder, courses]);
  const now = new Date();
  const name = profile.name.trim() || t("friend");

  return (
    <div className="space-y-8 animate-fade-up">
      <header>
        <p className="text-sm font-semibold text-fg-faint first-letter:uppercase">
          {format.dateTime(now, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {t(`greeting.${greetingKey(now.getHours())}`, { name })}
        </h1>
        <p className="mt-1 text-fg-muted">{courseList.length ? t("subtitle") : t("subtitleNew")}</p>
      </header>

      <Hero />

      <div className="grid gap-4 md:grid-cols-5">
        <Quests className="md:col-span-3" />
        <ReviewCard className="md:col-span-2" courses={courses} mastery={mastery} />
      </div>

      <section aria-labelledby="continue-title">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="continue-title" className="text-xl font-bold">
              {t("continueTitle")}
            </h2>
            {courseList.length > 0 && <p className="mt-0.5 text-sm text-fg-muted">{t("continueCaption")}</p>}
          </div>
          {courseList.length > 0 && (
            <Link href="/app/new" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              <Plus /> {t("newCourse")}
            </Link>
          )}
        </div>
        {courseList.length ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {courseList.map((c) => (
              <CourseCard key={c.id} course={c} attempts={attempts} notes={notes} />
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-4"
            icon={<StairsIcon />}
            title={t("emptyTitle")}
            body={t("emptyBody")}
            action={
              <Link href="/app/new" className={buttonVariants({ size: "lg" })}>
                <Plus /> {t("emptyCta")}
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}

function StairsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
      <path d="M3 20h5v-5h5v-5h5V5h3" />
    </svg>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  const t = useTranslations("today");
  const tc = useTranslations("common");
  const profile = useZina((s) => s.profile);
  const quests = useZina((s) => s.quests);
  const setProfile = useZina((s) => s.setProfile);

  const xp = profile.xp;
  const floor = floorOf(xp);
  const inFloor = xp % XP_PER_FLOOR;
  const progress = floorProgress(xp);

  const today = todayKey();
  const gap = profile.last_active_date ? daysBetween(profile.last_active_date, today) : null;
  const freezes = freezesLeft(profile);
  const alive = gap !== null && (gap <= 1 || (gap === 2 && freezes > 0));
  const streak = alive ? profile.streak : 0;
  const streakNote =
    gap === 0
      ? t("streakToday")
      : gap === 1
        ? t("streakAtRisk")
        : gap === 2 && freezes > 0 && profile.streak > 0
          ? t("streakFreezeSaves")
          : t("streakStart");

  const goal = profile.daily_goal;
  const done = quests.date === today ? quests.solvedToday : 0;
  const reached = done >= goal;

  return (
    <Card className="overflow-hidden">
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        <section className="p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-fg-faint">{t("yourStairs")}</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight">{tc("floor", { n: floor })}</p>
              <p className="text-sm text-fg-muted">{t("totalXp", { xp })}</p>
            </div>
            <Chip tone="accent" className="px-3 py-1 text-sm tabular-nums">
              <Zap /> {inFloor}/{XP_PER_FLOOR} XP
            </Chip>
          </div>
          <FloorStairs className="mt-5" floor={floor} progress={progress} hereLabel={t("youAreHere", { n: floor })} />
          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold">{t("toNext", { left: XP_PER_FLOOR - inFloor, next: floor + 1 })}</span>
              <span className="tabular-nums text-fg-muted">{Math.round(progress * 100)}%</span>
            </div>
            <Progress value={progress} tone="accent" className="mt-2 h-2.5" />
          </div>
        </section>

        <section className="grid content-center gap-6 border-t border-line bg-bg-soft p-5 sm:p-7 lg:border-l lg:border-t-0">
          <div className="flex items-center gap-4">
            <span
              className={cn(
                "grid size-14 shrink-0 place-items-center rounded-2xl",
                streak ? "bg-accent-soft text-[#9a5b00] dark:text-accent" : "bg-bg-sunk text-fg-faint",
              )}
            >
              <Flame className={cn("size-7", streak > 0 && "animate-pop")} />
            </span>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight">{streak ? t("streakDays", { n: streak }) : t("streakZero")}</p>
              <p className="mt-0.5 text-sm text-fg-muted">{streakNote}</p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-info" title={t("freezeHint")}>
                <Snowflake className="size-3.5" /> {t("freezes", { n: freezes })}
              </p>
            </div>
          </div>

          <div className="h-px bg-line" />

          <div className="flex items-center gap-4">
            <ProgressRing value={goal ? done / goal : 0} tone={reached ? "accent" : "primary"} size={84}>
              {reached ? (
                <Check className="size-7 animate-pop text-[#9a5b00] dark:text-accent" />
              ) : (
                <span className="text-lg font-extrabold tabular-nums">
                  {Math.min(done, goal)}
                  <span className="text-sm text-fg-faint">/{goal}</span>
                </span>
              )}
            </ProgressRing>
            <div className="min-w-0">
              <p className="font-bold">{tc("dailyGoal")}</p>
              <p className="text-sm text-fg-muted">{reached ? t("goalDone") : t("goalLeft", { n: goal - done })}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Segmented
                  size="sm"
                  value={goal}
                  onChange={(v) => setProfile({ daily_goal: v })}
                  options={GOALS.map((v) => ({ value: v, label: v }))}
                />
                <span className="text-xs text-fg-faint">{t("goalUnit")}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- quests */

function Quests({ className }: { className?: string }) {
  const t = useTranslations("today");
  const tg = useTranslations("game");
  const quests = useZina((s) => s.quests);
  const list = quests.date === todayKey() ? quests.list : [];
  const doneCount = list.filter((q) => q.done).length;

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Flag className="size-5 text-primary" /> {t("questsTitle")}
          </CardTitle>
          <p className="mt-1 text-sm text-fg-muted">{t("questsCaption")}</p>
        </div>
        {list.length > 0 && (
          <Chip tone={doneCount === list.length ? "accent" : "neutral"} className="shrink-0 tabular-nums">
            {doneCount}/{list.length}
          </Chip>
        )}
      </CardHeader>
      <CardContent className="space-y-2.5">
        {list.length === 0
          ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)
          : list.map((q, i) => {
              const Icon = QUEST_ICONS[q.key] ?? Flag;
              const label = tg.has(`quests.${q.key}`) ? tg(`quests.${q.key}`) : q.key;
              return (
                <div
                  key={q.key}
                  className={cn(
                    "flex animate-fade-up items-center gap-3 rounded-xl border p-3 transition-colors",
                    q.done ? "border-accent/50 bg-accent-soft" : "border-line bg-card",
                  )}
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl",
                      q.done ? "bg-accent text-[#3d2c00]" : "bg-primary-soft text-primary",
                    )}
                  >
                    {q.done ? <Check className="size-5 animate-pop" /> : <Icon className="size-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug">{label}</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Progress value={q.target ? q.progress / q.target : 0} tone={q.done ? "accent" : "primary"} className="h-1.5" />
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-fg-muted">
                        {q.progress}/{q.target}
                      </span>
                    </div>
                  </div>
                  {q.done && <span className="sr-only">{t("questDone")}</span>}
                </div>
              );
            })}
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- review */

function ReviewCard({
  className,
  courses,
  mastery,
}: {
  className?: string;
  courses: Record<string, Course>;
  mastery: Record<string, Mastery>;
}) {
  const t = useTranslations("today");
  const dayLabel = useDayLabel();
  const due = useMemo(() => dueItems(courses, mastery), [courses, mastery]);
  const next = useMemo(() => nextDueDate(mastery), [mastery]);
  const subjects = useMemo(() => [...new Set(due.map((d) => d.course.subject))].slice(0, 5), [due]);

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Repeat className="size-5 text-primary" /> {t("reviewTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {due.length > 0 ? (
          <>
            <div className="flex items-end gap-3">
              <span className="text-5xl font-extrabold leading-none tabular-nums">{due.length}</span>
              <div className="flex -space-x-2 pb-1">
                {subjects.map((s) => (
                  <SubjectIcon key={s} subject={s} size="sm" className="ring-2 ring-card" />
                ))}
              </div>
            </div>
            <p className="mt-2 text-sm text-fg-muted">{t("reviewDue", { n: due.length })}</p>
            <div className="flex-1" />
            <Link href="/app/review" className={buttonVariants({ className: "mt-5 w-full" })}>
              {t("reviewCta")} <ArrowRight />
            </Link>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
                <Check className="size-5" />
              </span>
              <p className="font-semibold leading-snug">{t("reviewNone")}</p>
            </div>
            <p className="mt-3 text-sm text-fg-muted">
              {next ? t("reviewNext", { when: dayLabel(next) }) : t("reviewEmpty")}
            </p>
            <div className="flex-1" />
            {next && (
              <Link href="/app/review" className={buttonVariants({ variant: "outline", className: "mt-5 w-full" })}>
                {t("reviewPractice")}
              </Link>
            )}
          </>
        )}
        <p className="mt-4 text-xs leading-relaxed text-fg-faint">{t("reviewWhy")}</p>
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- course */

function CourseCard({
  course,
  attempts,
  notes,
}: {
  course: Course;
  attempts: Record<string, Attempt>;
  notes: Record<string, ConceptNotes>;
}) {
  const t = useTranslations("today");
  const tc = useTranslations("common");
  const concepts = useMemo(() => orderedConcepts(course), [course]);
  const steps = useMemo(() => concepts.map((c) => stepsOf(attempts, notes, c)), [concepts, attempts, notes]);
  const next = useMemo(() => nextStep(course, attempts, notes), [course, attempts, notes]);
  const mastered = steps.filter((s) => s >= 3).length;
  const building = isBuilding(course);
  const currentIdx = next ? concepts.findIndex((c) => c.id === next.concept.id) : -1;
  const href = next ? `/app/course/${course.id}?concept=${encodeURIComponent(next.concept.id)}` : `/app/course/${course.id}`;
  const subjectLabel = tc.has(`subjects.${course.subject}`) ? tc(`subjects.${course.subject}`) : tc("subjects.other");

  return (
    <Link
      href={href}
      className="group flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="flex items-start gap-3">
        <SubjectIcon subject={course.subject} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-fg-muted">{subjectLabel}</p>
          <h3 className="mt-0.5 line-clamp-2 font-bold leading-snug">{course.title}</h3>
        </div>
        <ChevronRight className="mt-1 size-5 shrink-0 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>

      {concepts.length > 0 && (
        <div className="mt-5 flex items-end gap-4">
          <ConceptStaircase className="flex-1" steps={steps} titles={concepts.map((c) => c.title)} current={currentIdx} />
          <div className="shrink-0 text-right">
            <p className="text-2xl font-extrabold leading-none tabular-nums">
              {mastered}
              <span className="text-base font-bold text-fg-faint">/{concepts.length}</span>
            </p>
            <p className="mt-1 text-xs text-fg-muted">{t("stepsDone")}</p>
          </div>
        </div>
      )}

      <div className="mt-4 rounded-xl bg-bg-soft p-3">
        {next ? (
          <>
            <p className="text-[11px] font-bold uppercase tracking-wide text-primary">{t("nextUp")}</p>
            <p className="mt-1 flex items-center gap-2 font-semibold">
              <StepMeter steps={next.steps} size={18} />
              <span className="truncate">{next.concept.title}</span>
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-fg-muted">
              {next.concept.status === "pending" || next.concept.status === "building" ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> {t("building")}
                </>
              ) : next.taskIndex >= 0 && next.taskTotal > 0 ? (
                t("taskOf", { n: next.taskIndex + 1, total: next.taskTotal })
              ) : (
                t("studyConcept")
              )}
            </p>
          </>
        ) : concepts.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-fg-muted">
            {building && <Loader2 className="size-4 animate-spin" />} {building ? t("building") : t("noConcepts")}
          </p>
        ) : (
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Trophy className="size-4 shrink-0 text-[#9a5b00] dark:text-accent" /> {t("courseDone")}
          </p>
        )}
      </div>
    </Link>
  );
}
