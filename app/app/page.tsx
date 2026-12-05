"use client";

import {
  ArrowRight, Brain, Check, ChevronRight, Flag, Flame, Footprints, Loader2, MessageCircleQuestion, PenLine, Plus,
  Scale, Snowflake, Swords, Target, Trophy, Undo2, Users,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, Segmented, Skeleton } from "@/components/ui/misc";
import { StepMeter } from "@/components/stairs";
import {
  ConceptStaircase, CountUp, FloorStairs, LIFT, MONO, PageHead, PANEL, StepBar, SubjectIcon, useDayLabel,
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
    <div className="space-y-10">
      <PageHead
        className="animate-fade-up"
        meta={format.dateTime(now, { weekday: "long", day: "numeric", month: "long" })}
        title={t(`greeting.${greetingKey(now.getHours())}`, { name })}
        sub={courseList.length ? t("subtitle") : t("subtitleNew")}
      />

      <Hero />

      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        <Quests />
        <ReviewCard courses={courses} mastery={mastery} />
      </div>

      <section aria-labelledby="continue-title">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="continue-title" className="text-2xl">
              {t("continueTitle")}
            </h2>
            {courseList.length > 0 && <p className="mt-1.5 text-sm text-fg-muted">{t("continueCaption")}</p>}
          </div>
          {courseList.length > 0 && (
            <Link href="/app/new" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Plus /> {t("newCourse")}
            </Link>
          )}
        </div>
        {courseList.length ? (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {courseList.map((c, i) => (
              <CourseCard key={c.id} course={c} attempts={attempts} notes={notes} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-5"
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
    <section
      aria-label={t("yourStairs")}
      className="animate-fade-up overflow-hidden rounded-2xl border-[1.5px] border-fg bg-card shadow-[6px_6px_0_0_var(--step)]"
      style={{ animationDelay: "60ms" }}
    >
      <div className="grid lg:grid-cols-[1.55fr_1fr]">
        {/* floors */}
        <div className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className={cn(MONO, "text-fg-faint")}>{t("yourStairs")}</p>
              <p className="mt-2 flex items-baseline gap-2.5">
                <CountUp value={floor} className="font-display text-6xl font-semibold leading-none tracking-tight sm:text-7xl" />
                <span className="font-display text-lg text-fg-muted">{t("floorLabel")}</span>
              </p>
            </div>
            <div className="text-right">
              <p className={cn(MONO, "text-fg-faint")}>{t("xpLabel")}</p>
              <CountUp value={xp} duration={900} className="mt-2 block font-display text-2xl font-semibold leading-none" />
            </div>
          </div>

          <FloorStairs className="mt-3" floor={floor} progress={progress} hereLabel={t("youAreHere", { n: floor })} />

          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold">{t("toNext", { left: XP_PER_FLOOR - inFloor, next: floor + 1 })}</p>
              <p className={cn(MONO, "shrink-0 text-fg-muted")}>
                {inFloor}/{XP_PER_FLOOR} XP
              </p>
            </div>
            <StepBar
              className="mt-2.5"
              value={inFloor}
              max={XP_PER_FLOOR}
              segments={10}
              size="lg"
              label={t("toNext", { left: XP_PER_FLOOR - inFloor, next: floor + 1 })}
            />
          </div>
        </div>

        {/* streak + goal */}
        <div className="flex flex-col border-t-[1.5px] border-fg bg-bg-soft lg:border-l-[1.5px] lg:border-t-0">
          <div className="flex-1 p-5 sm:p-7">
            <p className={cn(MONO, "flex items-center gap-1.5 text-fg-faint")}>
              <Flame className={cn("size-3.5", streak > 0 && "animate-pop text-[#9a5b00] dark:text-accent")} /> {t("streakLabel")}
            </p>
            <p className="mt-2 flex items-baseline gap-2">
              <CountUp value={streak} className="font-display text-5xl font-semibold leading-none" />
              <span className="text-sm font-semibold text-fg-muted">{t("streakUnit", { n: streak })}</span>
            </p>
            <p className="mt-2.5 text-sm leading-snug text-fg-muted">{streakNote}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-info" title={t("freezeHint")}>
              <Snowflake className="size-3.5" /> {t("freezes", { n: freezes })}
            </p>
          </div>

          <div className="flex-1 border-t-[1.5px] border-line-strong p-5 sm:p-7">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className={cn(MONO, "text-fg-faint")}>{tc("dailyGoal")}</p>
                <p className="mt-2 font-display text-4xl font-semibold leading-none">
                  {Math.min(done, goal)}
                  <span className="text-2xl text-fg-faint">/{goal}</span>
                </p>
              </div>
              <GoalSteps done={done} goal={goal} />
            </div>
            <p className={cn("mt-2.5 text-sm", reached ? "font-semibold text-fg" : "text-fg-muted")}>
              {reached ? t("goalDone") : t("goalLeft", { n: goal - done })}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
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
      </div>
    </section>
  );
}

/** One rising block per task of the daily goal; solved ones turn saffron, a reached goal gets a check stamp. */
function GoalSteps({ done, goal }: { done: number; goal: number }) {
  const reached = done >= goal;
  return (
    <div className="flex items-end gap-1" aria-hidden>
      {Array.from({ length: goal }, (_, i) => {
        const on = i < done;
        return (
          <span
            key={`${i}-${on ? 1 : 0}`}
            className={cn(
              "w-3.5 origin-bottom rounded-t-[3px]",
              on ? "animate-step-in border-[1.5px] border-fg bg-accent" : "border-[1.5px] border-dashed border-line-strong",
            )}
            style={{ height: 14 + i * 9, animationDelay: on ? `${i * 70}ms` : undefined }}
          />
        );
      })}
      {reached && (
        <span
          className="ml-1 grid size-7 animate-pop place-items-center self-start rounded-md border-[1.5px] border-fg bg-accent text-[#2b1f00] shadow-[2px_2px_0_0_var(--step)]"
          style={{ animationDelay: `${goal * 70 + 80}ms` }}
        >
          <Check className="size-4" strokeWidth={3} />
        </span>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- quests */

function Quests() {
  const t = useTranslations("today");
  const tg = useTranslations("game");
  const quests = useZina((s) => s.quests);
  const list = quests.date === todayKey() ? quests.list : [];
  const doneCount = list.filter((q) => q.done).length;

  return (
    <section className={cn(PANEL, "animate-fade-up")} style={{ animationDelay: "120ms" }} aria-labelledby="quests-title">
      <div className="flex items-start justify-between gap-4 p-5 sm:px-6">
        <div>
          <h2 id="quests-title" className="text-xl">
            {t("questsTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-fg-muted">{t("questsCaption")}</p>
        </div>
        {list.length > 0 && (
          <p className="shrink-0 font-display text-2xl font-semibold leading-none">
            {doneCount}
            <span className="text-fg-faint">/{list.length}</span>
          </p>
        )}
      </div>
      <ol className="divide-y divide-line border-t-[1.5px] border-line-strong">
        {list.length === 0
          ? [0, 1, 2].map((i) => (
              <li key={i} className="px-5 py-4 sm:px-6">
                <Skeleton className="h-10" />
              </li>
            ))
          : list.map((q, i) => {
              const Icon = QUEST_ICONS[q.key] ?? Flag;
              const label = tg.has(`quests.${q.key}`) ? tg(`quests.${q.key}`) : q.key;
              return (
                <li
                  key={q.key}
                  className="flex animate-fade-up items-center gap-4 px-5 py-4 sm:px-6"
                  style={{ animationDelay: `${180 + i * 70}ms` }}
                >
                  <span className={cn(MONO, "w-5 shrink-0 text-fg-faint")}>{String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-start gap-2 text-[15px] font-semibold leading-snug">
                      <Icon className="mt-0.5 size-4 shrink-0 text-fg-faint" />
                      <span>{label}</span>
                    </p>
                    <div className="mt-2 flex items-center gap-3 pl-6">
                      <StepBar
                        value={q.progress}
                        max={q.target}
                        segments={Math.min(q.target, 8)}
                        size="sm"
                        tone={q.done ? "accent" : "primary"}
                        className="w-28"
                        label={label}
                      />
                      <span className={cn(MONO, "text-fg-muted")}>
                        {Math.min(q.progress, q.target)}/{q.target}
                      </span>
                    </div>
                  </div>
                  {q.done ? (
                    <span className="grid size-9 shrink-0 animate-step-in place-items-center rounded-lg border-[1.5px] border-fg bg-accent text-[#2b1f00] shadow-[2px_2px_0_0_var(--step)]">
                      <Check className="size-4" strokeWidth={3} />
                      <span className="sr-only">{t("questDone")}</span>
                    </span>
                  ) : (
                    <span className="size-9 shrink-0 rounded-lg border-[1.5px] border-dashed border-line-strong" aria-hidden />
                  )}
                </li>
              );
            })}
      </ol>
    </section>
  );
}

/* ---------------------------------------------------------------- review */

function ReviewCard({ courses, mastery }: { courses: Record<string, Course>; mastery: Record<string, Mastery> }) {
  const t = useTranslations("today");
  const dayLabel = useDayLabel();
  const due = useMemo(() => dueItems(courses, mastery), [courses, mastery]);
  const next = useMemo(() => nextDueDate(mastery), [mastery]);
  const subjects = useMemo(() => [...new Set(due.map((d) => d.course.subject))].slice(0, 5), [due]);

  return (
    <section className={cn(PANEL, "flex animate-fade-up flex-col p-5 sm:p-6")} style={{ animationDelay: "180ms" }} aria-labelledby="review-title">
      <h2 id="review-title" className="text-xl">
        {t("reviewTitle")}
      </h2>
      {due.length > 0 ? (
        <>
          <div className="mt-5 flex items-end gap-4">
            <CountUp value={due.length} className="font-display text-6xl font-semibold leading-none" />
            <div className="flex -space-x-1.5 pb-1.5">
              {subjects.map((s) => (
                <SubjectIcon key={s} subject={s} size="sm" className="ring-2 ring-card" />
              ))}
            </div>
          </div>
          <p className="mt-2.5 text-sm text-fg-muted">{t("reviewDue", { n: due.length })}</p>
          <div className="flex-1" />
          <Link href="/app/review" className={buttonVariants({ className: "mt-6 w-full" })}>
            {t("reviewCta")} <ArrowRight />
          </Link>
        </>
      ) : (
        <>
          <p className="mt-5 flex items-center gap-2 text-lg font-semibold leading-snug">
            <Check className="size-5 shrink-0 text-primary" strokeWidth={2.5} /> {t("reviewNone")}
          </p>
          <p className="mt-2 text-sm text-fg-muted">{next ? t("reviewNext", { when: dayLabel(next) }) : t("reviewEmpty")}</p>
          <div className="flex-1" />
          {next && (
            <Link href="/app/review" className={buttonVariants({ variant: "outline", className: "mt-6 w-full" })}>
              {t("reviewPractice")}
            </Link>
          )}
        </>
      )}
      <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-fg-faint">{t("reviewWhy")}</p>
    </section>
  );
}

/* ---------------------------------------------------------------- course */

function CourseCard({
  course,
  attempts,
  notes,
  index,
}: {
  course: Course;
  attempts: Record<string, Attempt>;
  notes: Record<string, ConceptNotes>;
  index: number;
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
      className={cn(LIFT, "group flex animate-fade-up flex-col rounded-2xl bg-card p-5 sm:p-6")}
      style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <div className="flex items-start gap-3">
        <SubjectIcon subject={course.subject} size="sm" className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className={cn(MONO, "text-fg-faint")}>{subjectLabel}</p>
          <h3 className="mt-1 line-clamp-2 text-lg font-bold leading-snug">{course.title}</h3>
        </div>
        <ChevronRight className="mt-1 size-5 shrink-0 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
      </div>

      {concepts.length > 0 && (
        <div className="mt-5 flex items-end gap-5">
          <ConceptStaircase className="flex-1" steps={steps} titles={concepts.map((c) => c.title)} current={currentIdx} />
          <div className="shrink-0 text-right">
            <p className="font-display text-3xl font-semibold leading-none">
              {mastered}
              <span className="text-lg text-fg-faint">/{concepts.length}</span>
            </p>
            <p className={cn(MONO, "mt-1.5 text-fg-muted")}>{t("stepsDone")}</p>
          </div>
        </div>
      )}

      <div className="mt-5 border-t-[1.5px] border-dashed border-line-strong pt-4">
        {next ? (
          <>
            <p className={cn(MONO, "text-primary")}>{t("nextUp")}</p>
            <p className="mt-1.5 flex items-center gap-2 font-semibold">
              <StepMeter steps={next.steps} size={18} />
              <span className="truncate">{next.concept.title}</span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-fg-muted">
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
