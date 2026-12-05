"use client";

import {
  ArrowRight, Baby, BrainCircuit, CheckCircle2, Circle, Languages, Loader2, MessagesSquare, Sparkles, Swords,
  Lightbulb, ListChecks, Telescope,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { AiErrorNote, Chip, EmptyState, Skeleton } from "@/components/ui/misc";
import { StepMeter } from "@/components/stairs";
import { ExplainMenu } from "@/components/course/explain-menu";
import { ExplainBack } from "@/components/methods/explain-back";
import { FirstGuess } from "@/components/methods/first-guess";
import { ReverseQuestion } from "@/components/methods/reverse-question";
import { Muddiest } from "@/components/methods/muddiest";
import { BeforeAfter } from "@/components/methods/before-after";
import { TranslateBanner } from "@/components/course/translate-banner";
import { CourseActions } from "@/components/course/course-actions";
import { conceptSteps, useZina } from "@/lib/store";
import { useShallow } from "zustand/react/shallow";
import { award, progressQuest, XP } from "@/lib/game";
import { buildTasks } from "@/lib/build-course";
import { SUBJECT_META } from "@/lib/subjects";
import { isThinking, type Concept, type Course } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "understand" | "tasks" | "think";

function Staircase({ course, selected, onSelect }: { course: Course; selected: string; onSelect: (id: string) => void }) {
  const t = useTranslations("course");
  const state = useZina(useShallow((s) => ({ attempts: s.attempts, notes: s.notes })));
  const n = course.concepts.length;
  return (
    <ol className="flex flex-col-reverse gap-2" aria-label={t("staircase")}>
      {course.concepts.map((c, i) => {
        const steps = conceptSteps(state, c);
        const active = c.id === selected;
        return (
          <li key={c.id} style={{ ["--indent" as string]: `${(i / Math.max(1, n - 1)) * 56}px` }} className="md:pl-[var(--indent)]">
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all",
                active ? "border-primary bg-primary-soft shadow-soft" : "border-line bg-card hover:border-line-strong hover:shadow-soft",
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold",
                  steps === 3 ? "bg-accent text-[#3d2c00]" : active ? "bg-primary text-primary-fg" : "bg-bg-sunk text-fg-muted",
                )}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block font-bold leading-snug">{c.title}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-fg-muted">
                  {c.status === "ready" ? (
                    t("tasksN", { n: c.tasks.length })
                  ) : c.status === "error" ? (
                    <span className="text-error">{t("tasksError")}</span>
                  ) : (
                    <>
                      <Loader2 className="size-3 animate-spin" /> {t("tasksBuilding")}
                    </>
                  )}
                </span>
              </span>
              <StepMeter steps={steps} size={22} />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function TaskList({ course, concept }: { course: Course; concept: Concept }) {
  const t = useTranslations("course");
  const tt = useTranslations("types");
  const attempts = useZina((s) => s.attempts);
  if (concept.status === "error")
    return <AiErrorNote code={concept.error} onRetry={() => buildTasks(course.id, concept.id)} />;
  if (concept.status !== "ready")
    return (
      <div className="space-y-2">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <p className="flex items-center gap-2 text-sm text-fg-muted"><Loader2 className="size-4 animate-spin" /> {t("tasksBuildingLong")}</p>
      </div>
    );
  return (
    <div className="space-y-2.5">
      {concept.tasks.map((task, i) => {
        const a = attempts[task.id];
        const solved = a && a.status !== "in_progress";
        return (
          <Link
            key={task.id}
            href={`/app/task/${task.id}`}
            className="group flex items-start gap-3 rounded-2xl border border-line bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", solved ? "bg-accent text-[#3d2c00]" : "bg-bg-sunk text-fg-faint")}>
              {solved ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="mb-1 flex flex-wrap items-center gap-1.5">
                <Chip tone={isThinking(task.type) ? "primary" : "neutral"}>
                  {isThinking(task.type) ? <BrainCircuit /> : <ListChecks />}
                  {tt(`names.${task.type}`)}
                </Chip>
                <span className="text-xs text-fg-faint">{isThinking(task.type) ? tt("thinking") : tt("warmup")}</span>
                {a?.status === "solved_self" && <Chip tone="accent">{t("selfSolved")}</Chip>}
              </span>
              <span className="line-clamp-2 text-[15px] font-semibold">{task.prompt}</span>
              {a && a.status === "in_progress" && <span className="mt-1 block text-xs text-fg-muted">{t("inProgress", { n: a.hints_used })}</span>}
            </span>
            <ArrowRight className="mt-1 size-4 shrink-0 text-fg-faint transition-transform group-hover:translate-x-0.5" />
            <span className="sr-only">{i + 1}</span>
          </Link>
        );
      })}
    </div>
  );
}

function ThinkModes({ concept, course }: { concept: Concept; course: Course }) {
  const t = useTranslations("course");
  const modes = [
    { kind: "newbie", icon: Baby, tone: "bg-accent-soft text-[#7a5600] dark:text-accent" },
    { kind: "socratic", icon: MessagesSquare, tone: "bg-primary-soft text-primary" },
    { kind: "debate", icon: Swords, tone: "bg-error-soft text-error" },
    ...(course.subject === "ai_prompting" || concept.tasks.some((x) => x.type === "prompt_lab")
      ? [{ kind: "prompt_lab", icon: Sparkles, tone: "bg-info-soft text-info" }]
      : []),
  ] as const;
  return (
    <div className="space-y-6">
      <div className="grid gap-2.5 sm:grid-cols-2">
        {modes.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.kind}
              href={`/app/dialog/${m.kind}/${concept.id}`}
              className="group flex items-start gap-3 rounded-2xl border border-line bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", m.tone)}>
                <Icon className="size-5" />
              </span>
              <span>
                <span className="block font-bold">{t(`modes.${m.kind}.title`)}</span>
                <span className="block text-sm text-fg-muted">{t(`modes.${m.kind}.body`)}</span>
              </span>
            </Link>
          );
        })}
      </div>
      <div className="rounded-2xl border border-line bg-card p-4 shadow-soft md:p-5">
        <ReverseQuestion concept={concept} />
      </div>
      <div className="rounded-2xl border border-line bg-card p-4 shadow-soft md:p-5">
        <Muddiest conceptId={concept.id} />
      </div>
    </div>
  );
}

function Understand({ course, concept, openExplain }: { course: Course; concept: Concept; openExplain: boolean }) {
  const t = useTranslations("course");
  const notes = useZina((s) => s.notes[concept.id]);
  const [revealed, setRevealed] = useState(!!notes?.first_guess);
  useEffect(() => setRevealed(!!useZina.getState().notes[concept.id]?.first_guess), [concept.id]);
  if (!revealed) return <FirstGuess concept={concept} onDone={() => setRevealed(true)} />;
  return (
    <div className="space-y-6">
      {notes?.first_guess && notes.first_guess !== "—" && (
        <div className="flex items-start gap-2.5 rounded-xl bg-accent-soft/60 px-4 py-3 text-sm">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-[#9a5b00] dark:text-accent" />
          <p>
            <span className="font-semibold">{t("yourGuess")}: </span>
            {notes.first_guess}
            <span className="text-fg-muted"> — {t("guessCompare")}</span>
          </p>
        </div>
      )}
      <article className="rounded-2xl border border-line bg-card p-5 shadow-soft md:p-6">
        <Markdown>{concept.explanation}</Markdown>
      </article>
      <div className="rounded-2xl border border-line bg-card p-4 shadow-soft md:p-5" id="explain">
        <ExplainMenu course={course} concept={concept} defaultOpen={openExplain} />
      </div>
      <div className="rounded-2xl border border-primary/25 bg-card p-4 shadow-soft md:p-5">
        <div className="mb-3 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Telescope className="size-5" /></span>
          <div>
            <p className="font-bold">{t("ownWordsTitle")}</p>
            <p className="text-sm text-fg-muted">{t("ownWordsBody")}</p>
          </div>
        </div>
        <ExplainBack
          key={concept.id}
          concept={concept}
          material={course.source_text}
          context={t("ownWordsContext")}
          submitLabel={t("ownWordsCheck")}
          placeholder={t("ownWordsPlaceholder")}
          onResult={(r, text) => {
            if (r.ok) {
              const first = !useZina.getState().notes[concept.id]?.explain_back;
              useZina.getState().setNotes(concept.id, { explain_back: text });
              if (first) award("explanation_ok", XP.explanationOk);
              progressQuest("own_words");
            }
          }}
        />
      </div>
      <div className="rounded-2xl border border-line bg-card p-4 shadow-soft md:p-5 empty:hidden">
        <BeforeAfter concept={concept} />
      </div>
    </div>
  );
}

export default function CoursePage() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const t = useTranslations("course");
  const tc = useTranslations("common");
  const locale = useLocale();
  const course = useZina((s) => s.courses[params.id]);
  const state = useZina(useShallow((s) => ({ attempts: s.attempts, notes: s.notes })));

  const firstOpen = useMemo(() => {
    if (!course) return "";
    const q = search.get("concept");
    if (q && course.concepts.some((c) => c.id === q)) return q;
    return (course.concepts.find((c) => conceptSteps(state, c) < 3) ?? course.concepts[0])?.id ?? "";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id]);
  const [selected, setSelected] = useState(firstOpen);
  const [tab, setTab] = useState<Tab>("understand");
  useEffect(() => setSelected(firstOpen), [firstOpen]);

  useEffect(() => {
    if (course && course.concepts.some((c) => c.status === "pending" || c.status === "building")) void buildTasks(course.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id]);

  if (!course)
    return (
      <EmptyState
        icon={<Circle />}
        title={tc("notFound")}
        body={tc("notFoundBody")}
        action={<Button onClick={() => router.push("/app")}>{tc("toToday")}</Button>}
      />
    );

  const meta = SUBJECT_META[course.subject] ?? SUBJECT_META.other;
  const Icon = meta.icon;
  const concept = course.concepts.find((c) => c.id === selected) ?? course.concepts[0];
  const allTasks = course.concepts.flatMap((c) => c.tasks);
  const thinkingShare = allTasks.length ? Math.round((allTasks.filter((x) => isThinking(x.type)).length / allTasks.length) * 100) : 0;
  const totalSteps = course.concepts.reduce((a, c) => a + conceptSteps(state, c), 0);

  return (
    <div>
      <header
        className="relative mb-6 overflow-hidden rounded-3xl border border-line p-5 md:p-7"
        style={{ ["--tint" as string]: meta.tint, ["--tint-dark" as string]: meta.darkTint, ["--ink" as string]: meta.ink }}
      >
        <div className="absolute inset-0 bg-[var(--tint)] opacity-70 dark:bg-[var(--tint-dark)]" />
        <div className="relative">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1 text-xs font-bold text-[var(--ink)] dark:text-fg">
              <Icon className="size-3.5" /> {tc(`subjects.${course.subject}`)}
            </span>
            <Chip>
              <Languages /> {course.locale.toUpperCase()}
            </Chip>
            {course.origin === "sample" && <Chip>{t("sample")}</Chip>}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{course.title}</h1>
          {course.summary && <p className="mt-2 max-w-3xl text-fg-muted">{course.summary}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="font-semibold">{t("conceptsN", { n: course.concepts.length })}</span>
            <span className="font-semibold">{t("tasksN", { n: allTasks.length })}</span>
            {allTasks.length > 0 && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                <BrainCircuit className="size-4" /> {t("thinkingShare", { p: thinkingShare })}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-fg-muted">
              <StepMeter steps={Math.round((totalSteps / Math.max(1, course.concepts.length * 3)) * 3)} size={18} />
              {t("stepsDone", { done: totalSteps, total: course.concepts.length * 3 })}
            </span>
            <div className="ml-auto">
              <CourseActions course={course} />
            </div>
          </div>
        </div>
      </header>

      {course.locale !== locale && <TranslateBanner course={course} />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">{t("staircase")}</h2>
            <span className="text-xs text-fg-faint">{t("bottomUp")}</span>
          </div>
          <div className="lg:sticky lg:top-24">
            <Staircase course={course} selected={concept?.id ?? ""} onSelect={(id) => { setSelected(id); setTab("understand"); }} />
          </div>
        </section>

        {concept && (
          <section className="min-w-0">
            <div className="mb-4">
              <p className="text-xs font-bold uppercase tracking-wide text-fg-faint">{t("stepN", { n: concept.order + 1 })}</p>
              <h2 className="text-xl font-extrabold md:text-2xl">{concept.title}</h2>
            </div>
            <div className="mb-5 inline-flex w-full rounded-xl border border-line bg-bg-soft p-1 sm:w-auto" role="tablist">
              {(["understand", "tasks", "think"] as Tab[]).map((k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
                  className={cn(
                    "h-10 flex-1 rounded-lg px-4 text-sm font-bold transition-colors sm:flex-none",
                    tab === k ? "bg-card text-fg shadow-soft" : "text-fg-muted hover:text-fg",
                  )}
                >
                  {t(`tabs.${k}`)}
                  {k === "tasks" && concept.status === "ready" && <span className="ml-1.5 text-fg-faint">{concept.tasks.length}</span>}
                </button>
              ))}
            </div>
            {tab === "understand" && <Understand course={course} concept={concept} openExplain={search.get("explain") === "1"} />}
            {tab === "tasks" && <TaskList course={course} concept={concept} />}
            {tab === "think" && <ThinkModes course={course} concept={concept} />}
            {tab === "understand" && concept.status === "ready" && (
              <Button className="mt-6 w-full sm:w-auto" size="lg" onClick={() => setTab("tasks")}>
                {t("toTasks")} <ArrowRight />
              </Button>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
