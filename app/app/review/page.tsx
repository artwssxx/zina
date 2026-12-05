"use client";

import { ArrowRight, Dumbbell, Map as MapIcon, Play, Plus, Repeat, Shuffle, Timer, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Chip, EmptyState } from "@/components/ui/misc";
import {
  BoxStairs, ClimbArt, CountUp, MONO, PageHead, PANEL, STAMP, StepBar, SubjectIcon, useDayLabel, useEntered,
} from "@/components/progress/visuals";
import { allItems, dueItems, interleave, nextDueDate, type ReviewItem } from "@/components/progress/compute";
import { useZina } from "@/lib/store";
import { isDue, XP } from "@/lib/game";
import { cn, shuffle } from "@/lib/utils";
import { Flashcard, type CardResult } from "./flashcard";

interface Session {
  items: ReviewItem[];
  practice: boolean;
}

export default function ReviewPage() {
  const t = useTranslations("review");
  const courses = useZina((s) => s.courses);
  const courseOrder = useZina((s) => s.courseOrder);
  const mastery = useZina((s) => s.mastery);

  const due = useMemo(() => interleave(dueItems(courses, mastery)), [courses, mastery]);
  const everything = useMemo(() => allItems(courses, courseOrder, mastery), [courses, courseOrder, mastery]);

  const [session, setSession] = useState<Session | null>(null);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<CardResult[]>([]);
  const [finished, setFinished] = useState(false);
  const [picker, setPicker] = useState(false);

  const start = (items: ReviewItem[], practice: boolean) => {
    if (!items.length) return;
    setSession({ items, practice });
    setIdx(0);
    setResults([]);
    setFinished(false);
    setPicker(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Deep link from the gap map: /app/review?concept=<id> opens that one concept.
  const deepLinked = useRef(false);
  useEffect(() => {
    if (deepLinked.current) return;
    deepLinked.current = true;
    const id = new URLSearchParams(window.location.search).get("concept");
    if (!id) return;
    const hit = everything.find((it) => it.concept.id === id);
    if (hit) start([hit], !isDue(hit.mastery?.due_at));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => {
    setSession(null);
    setResults([]);
    setFinished(false);
    setIdx(0);
  };

  if (!courseOrder.length) {
    return (
      <div className="space-y-8">
        <PageHead className="animate-fade-up" title={t("title")} sub={t("subtitle")} />
        <EmptyState
          className="animate-fade-up"
          icon={<Repeat />}
          title={t("noCourses.title")}
          body={t("noCourses.body")}
          action={
            <Link href="/app/new" className={buttonVariants({ size: "lg" })}>
              <Plus /> {t("noCourses.cta")}
            </Link>
          }
        />
      </div>
    );
  }

  if (session && finished) {
    return <Summary results={results} practice={session.practice} onAgain={reset} />;
  }

  if (session) {
    const item = session.items[idx];
    const total = session.items.length;
    if (!item) {
      return <Summary results={results} practice={session.practice} onAgain={reset} />;
    }
    return (
      <div className="space-y-5">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => (results.length ? setFinished(true) : reset())} aria-label={t("leave")}>
            <X /> <span className="hidden sm:inline">{t("leave")}</span>
          </Button>
          <StepBar
            className="flex-1"
            value={results.length}
            max={total}
            segments={Math.min(total, 20)}
            label={t("cardOf", { n: idx + 1, total })}
          />
          <span className={cn(MONO, "shrink-0 text-fg-muted")}>{t("cardOf", { n: idx + 1, total })}</span>
        </div>
        {session.practice && (
          <p className="mx-auto flex max-w-2xl items-center gap-2 text-sm text-fg-muted">
            <Dumbbell className="size-4 text-primary" /> {t("practice.banner")}
          </p>
        )}
        <Flashcard
          key={`${item.concept.id}-${idx}`}
          item={item}
          isLast={idx === total - 1}
          onNext={(r) => {
            setResults((rs) => [...rs, r]);
            if (idx >= total - 1) setFinished(true);
            else setIdx(idx + 1);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <PageHead className="animate-fade-up" title={t("title")} sub={t("subtitle")} />

      {due.length > 0 ? (
        <DueStart due={due} onStart={() => start(due, false)} onPick={() => setPicker(true)} />
      ) : (
        <NothingDue hasSchedule={Object.keys(mastery).length > 0} onPractice={() => setPicker(true)} />
      )}

      {picker && <Picker items={everything} onStart={(items) => start(items, true)} onClose={() => setPicker(false)} />}

      <BoxesOverview />
    </div>
  );
}

/* ---------------------------------------------------------- start (due) */

function DueStart({ due, onStart, onPick }: { due: ReviewItem[]; onStart: () => void; onPick: () => void }) {
  const t = useTranslations("review");
  const minutes = Math.max(1, Math.round(due.length * 1.5));
  const courseCount = new Set(due.map((d) => d.course.id)).size;
  return (
    <section
      className="animate-fade-up overflow-hidden rounded-2xl border-[1.5px] border-fg bg-card shadow-[6px_6px_0_0_var(--step)]"
      style={{ animationDelay: "60ms" }}
    >
      <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-end sm:p-7">
        <div className="flex-1">
          <p className={cn(MONO, "text-primary")}>{t("todayKicker")}</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <CountUp value={due.length} className="font-display text-6xl font-semibold leading-none sm:text-7xl" />
            <span className="font-display text-lg text-fg-muted">{t("dueUnit", { n: due.length })}</span>
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-fg-muted">
            <span className="inline-flex items-center gap-1.5">
              <Timer className="size-3.5" /> {t("minutes", { n: minutes })}
            </span>
            {courseCount > 1 && (
              <span className="inline-flex items-center gap-1.5">
                <Shuffle className="size-3.5" /> {t("fromCourses", { n: courseCount })}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <Button size="lg" onClick={onStart} className="w-full sm:w-auto">
            <Play /> {t("start")}
          </Button>
          <Button variant="link" size="sm" onClick={onPick}>
            {t("pickManually")}
          </Button>
        </div>
      </div>

      <div className="border-t-[1.5px] border-fg bg-bg-soft px-5 py-4 sm:px-7">
        <ol className="flex flex-wrap gap-2">
          {due.slice(0, 10).map((d, i) => (
            <li
              key={d.concept.id}
              className="flex max-w-full animate-fade-up items-center gap-2 rounded-md border border-line-strong bg-card py-1 pl-1 pr-2.5 text-sm"
              style={{ animationDelay: `${120 + i * 40}ms` }}
            >
              <SubjectIcon subject={d.course.subject} size="sm" className="size-6 rounded-[5px] [&_svg]:size-3.5" />
              <span className="truncate font-medium">{d.concept.title}</span>
            </li>
          ))}
          {due.length > 10 && <li className={cn(MONO, "self-center px-2 text-fg-muted")}>+{due.length - 10}</li>}
        </ol>
        <p className="mt-4 flex items-start gap-2.5 text-sm text-fg-muted">
          <Shuffle className="mt-0.5 size-4 shrink-0 text-info" />
          <span>{t("interleaving")}</span>
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- nothing due */

function NothingDue({ hasSchedule, onPractice }: { hasSchedule: boolean; onPractice: () => void }) {
  const t = useTranslations("review");
  const mastery = useZina((s) => s.mastery);
  const dayLabel = useDayLabel();
  const next = useMemo(() => nextDueDate(mastery), [mastery]);
  return (
    <section className="tile-pattern flex animate-fade-up flex-col items-center rounded-2xl border-[1.5px] border-dashed border-line-strong px-6 py-12 text-center">
      <ClimbArt className="mb-6" />
      <h2 className="text-2xl">{hasSchedule ? t("empty.title") : t("empty.titleNone")}</h2>
      <p className="mt-2 max-w-md text-fg-muted">
        {hasSchedule && next ? t("empty.body", { when: dayLabel(next) }) : t("empty.noneScheduled")}
      </p>
      <Button variant="secondary" className="mt-6" onClick={onPractice}>
        <Dumbbell /> {t("empty.practice")}
      </Button>
      <p className="mt-3 max-w-sm text-xs text-fg-faint">{t("empty.practiceNote")}</p>
    </section>
  );
}

/* ---------------------------------------------------------- practice picker */

function Picker({ items, onStart, onClose }: { items: ReviewItem[]; onStart: (items: ReviewItem[]) => void; onClose: () => void }) {
  const t = useTranslations("review");
  const groups = useMemo(() => {
    const m = new Map<string, ReviewItem[]>();
    for (const it of items) {
      const g = m.get(it.course.id) ?? [];
      g.push(it);
      m.set(it.course.id, g);
    }
    return [...m.values()];
  }, [items]);
  const mixSize = Math.min(5, items.length);

  return (
    <section className={cn(PANEL, "animate-fade-up p-5 sm:p-7")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl">
            <Dumbbell className="size-5 text-primary" /> {t("practice.title")}
          </h2>
          <p className="mt-1.5 text-sm text-fg-muted">{t("practice.body")}</p>
        </div>
        <div className="flex gap-2">
          {mixSize > 1 && (
            <Button size="sm" onClick={() => onStart(interleave(shuffle(items).slice(0, mixSize), String(Date.now())))}>
              <Shuffle /> {t("practice.mix", { n: mixSize })}
            </Button>
          )}
          <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label={t("practice.close")}>
            <X />
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-5 rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("practice.none")}</p>
      ) : (
        <div className="mt-6 space-y-6">
          {groups.map((g) => (
            <div key={g[0].course.id}>
              <p className="mb-2 flex items-center gap-2 text-sm font-bold">
                <SubjectIcon subject={g[0].course.subject} size="sm" className="size-6 rounded-[5px] [&_svg]:size-3.5" />
                <span className="truncate">{g[0].course.title}</span>
              </p>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border-[1.5px] border-line-strong">
                {g.map((it) => (
                  <li key={it.concept.id}>
                    <button
                      type="button"
                      onClick={() => onStart([it])}
                      className="group flex min-h-12 w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-bg-soft"
                    >
                      <BoxStairs box={it.mastery?.leitner_box ?? 0} />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{it.concept.title}</span>
                      {isDue(it.mastery?.due_at) && <Chip tone="primary">{t("practice.dueChip")}</Chip>}
                      <ArrowRight className="size-4 shrink-0 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------- Leitner boxes */

const BOX_DAYS = [1, 3, 7, 14];

/** The four Leitner boxes drawn as a staircase: higher box = higher step, fill = share of your topics. */
function BoxesOverview() {
  const t = useTranslations("review");
  const mastery = useZina((s) => s.mastery);
  const courses = useZina((s) => s.courses);
  const entered = useEntered(250);
  const counts = useMemo(() => {
    const c = [0, 0, 0, 0];
    for (const m of Object.values(mastery)) {
      if (!courses[m.course_id]) continue;
      const b = Math.max(1, Math.min(4, m.leitner_box || 1));
      c[b - 1]++;
    }
    return c;
  }, [mastery, courses]);
  const total = counts.reduce((a, b) => a + b, 0);

  return (
    <section aria-labelledby="boxes-title" className="animate-fade-up" style={{ animationDelay: "120ms" }}>
      <h2 id="boxes-title" className="text-2xl">
        {t("boxes.title")}
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm text-fg-muted">{t("boxes.caption")}</p>
      <div className={cn(PANEL, "mt-5 px-5 pb-5 pt-6 sm:px-8 sm:pt-8")}>
        <div className="flex items-end gap-3 sm:gap-6">
          {counts.map((n, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col items-center">
              <CountUp value={n} className="font-display text-3xl font-semibold leading-none sm:text-4xl" />
              <div
                className="relative mt-3 w-full origin-bottom animate-step-in overflow-hidden rounded-t-lg border-[1.5px] border-b-0 border-fg bg-bg-soft"
                style={{ height: 44 + i * 30, animationDelay: `${i * 90}ms` }}
              >
                <div
                  className={cn(
                    "absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]",
                    i === 3 ? "bg-accent" : "bg-primary/75",
                  )}
                  style={{ height: entered && total ? `${(n / total) * 100}%` : 0, transitionDelay: `${i * 90}ms` }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="h-[1.5px] bg-fg" aria-hidden />
        <div className="mt-3 flex gap-3 sm:gap-6">
          {counts.map((_, i) => (
            <div key={i} className="min-w-0 flex-1 text-center">
              <p className={cn(MONO, "text-fg")}>{t("box", { n: i + 1 })}</p>
              <p className="mt-0.5 text-xs leading-tight text-fg-muted">{t("boxes.every", { n: BOX_DAYS[i] })}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- summary */

function Summary({ results, practice, onAgain }: { results: CardResult[]; practice: boolean; onAgain: () => void }) {
  const t = useTranslations("review");
  const tc = useTranslations("common");
  const mastery = useZina((s) => s.mastery);
  const dayLabel = useDayLabel();
  const next = useMemo(() => nextDueDate(mastery), [mastery]);
  const yes = results.filter((r) => r.grade === "yes").length;
  const partly = results.filter((r) => r.grade === "partly").length;
  const no = results.filter((r) => r.grade === "no").length;
  const xp = results.filter((r) => r.counted && r.grade === "yes").length * XP.review;
  const climbed = results.filter((r) => r.counted && r.toBox > r.fromBox).length;

  const cells = [
    { key: "yes", n: yes, mark: "bg-accent border-fg" },
    { key: "partly", n: partly, mark: "bg-info border-fg" },
    { key: "no", n: no, mark: "bg-bg-sunk border-line-strong" },
  ] as const;

  return (
    <section className="mx-auto max-w-xl animate-fade-up rounded-2xl border-[1.5px] border-fg bg-card p-6 text-center shadow-[6px_6px_0_0_var(--step)] sm:p-9">
      <ClimbArt className="mx-auto mb-6" />
      <h1 className="text-3xl">{t("summary.title")}</h1>
      <p className="mt-2 text-fg-muted">{t("summary.body", { n: results.length })}</p>

      <div className="mt-7 grid grid-cols-3 divide-x-[1.5px] divide-line-strong rounded-xl border-[1.5px] border-line-strong">
        {cells.map(({ key, n, mark }, i) => (
          <div key={key} className="animate-fade-up px-2 py-4" style={{ animationDelay: `${200 + i * 80}ms` }}>
            <CountUp value={n} className="font-display text-3xl font-semibold leading-none" />
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs leading-tight text-fg-muted">
              <span className={cn("size-2.5 shrink-0 rounded-[2px] border", mark)} aria-hidden />
              {t(`grade.${key}`)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {xp > 0 && (
          <span className={STAMP} style={{ animationDelay: "480ms" }}>
            +{xp} XP
          </span>
        )}
        {climbed > 0 && <Chip tone="primary" className="px-3 py-1 text-sm">{t("summary.climbed", { n: climbed })}</Chip>}
        {practice && <Chip className="px-3 py-1 text-sm">{t("summary.practice")}</Chip>}
      </div>
      {next && <p className="mt-4 text-sm text-fg-muted">{t("summary.nextDue", { when: dayLabel(next) })}</p>}
      {no + partly > 0 && <p className="mt-2 text-sm text-fg-muted">{t("summary.tip")}</p>}

      <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Link href="/app" className={buttonVariants()}>
          {tc("toToday")}
        </Link>
        <Link href="/app/gaps" className={buttonVariants({ variant: "secondary" })}>
          <MapIcon /> {tc("nav.gaps")}
        </Link>
        <Button variant="ghost" onClick={onAgain}>
          <Repeat /> {t("summary.again")}
        </Button>
      </div>
    </section>
  );
}
