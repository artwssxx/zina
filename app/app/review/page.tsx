"use client";

import {
  ArrowRight, CalendarCheck, Check, CircleDashed, Dumbbell, Map as MapIcon, Play, Plus, Repeat, Shuffle, Timer, X,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, EmptyState, Progress } from "@/components/ui/misc";
import { BoxStairs, SubjectIcon, useDayLabel } from "@/components/progress/visuals";
import { allItems, dueItems, interleave, nextDueDate, type ReviewItem } from "@/components/progress/compute";
import { useZina } from "@/lib/store";
import { isDue, XP } from "@/lib/game";
import { shuffle } from "@/lib/utils";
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
      <div className="space-y-6 animate-fade-up">
        <PageHeader />
        <EmptyState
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
      <div className="space-y-6">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => (results.length ? setFinished(true) : reset())} aria-label={t("leave")}>
            <X /> <span className="hidden sm:inline">{t("leave")}</span>
          </Button>
          <Progress value={results.length / total} tone="accent" className="h-2.5 flex-1" />
          <span className="shrink-0 text-sm font-bold tabular-nums text-fg-muted">{t("cardOf", { n: idx + 1, total })}</span>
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
    <div className="space-y-8 animate-fade-up">
      <PageHeader />

      {due.length > 0 ? (
        <DueStart due={due} onStart={() => start(due, false)} onPick={() => setPicker(true)} />
      ) : (
        <NothingDue hasSchedule={Object.keys(mastery).length > 0} onPractice={() => setPicker(true)} />
      )}

      {picker && (
        <Picker
          items={everything}
          onStart={(items) => start(items, true)}
          onClose={() => setPicker(false)}
        />
      )}

      <BoxesOverview />
    </div>
  );
}

function PageHeader() {
  const t = useTranslations("review");
  return (
    <header>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t("title")}</h1>
      <p className="mt-1 max-w-2xl text-fg-muted">{t("subtitle")}</p>
    </header>
  );
}

/* ---------------------------------------------------------- start (due) */

function DueStart({ due, onStart, onPick }: { due: ReviewItem[]; onStart: () => void; onPick: () => void }) {
  const t = useTranslations("review");
  const minutes = Math.max(1, Math.round(due.length * 1.5));
  const courseCount = new Set(due.map((d) => d.course.id)).size;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">{t("todayKicker")}</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">{t("dueCount", { n: due.length })}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-muted">
            <span className="inline-flex items-center gap-1.5">
              <Timer className="size-4" /> {t("minutes", { n: minutes })}
            </span>
            {courseCount > 1 && (
              <span className="inline-flex items-center gap-1.5">
                <Shuffle className="size-4" /> {t("fromCourses", { n: courseCount })}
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

      <div className="border-t border-line bg-bg-soft px-5 py-4 sm:px-7">
        <ol className="flex flex-wrap gap-2">
          {due.slice(0, 10).map((d, i) => (
            <li
              key={d.concept.id}
              className="flex max-w-full animate-fade-up items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-3 text-sm"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <SubjectIcon subject={d.course.subject} size="sm" className="size-6 rounded-full [&_svg]:size-3.5" />
              <span className="truncate font-medium">{d.concept.title}</span>
            </li>
          ))}
          {due.length > 10 && (
            <li className="rounded-full px-3 py-1 text-sm font-semibold text-fg-muted">+{due.length - 10}</li>
          )}
        </ol>
        <p className="mt-4 flex items-start gap-2.5 text-sm text-fg-muted">
          <Shuffle className="mt-0.5 size-4 shrink-0 text-info" />
          <span>{t("interleaving")}</span>
        </p>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------- nothing due */

function NothingDue({ hasSchedule, onPractice }: { hasSchedule: boolean; onPractice: () => void }) {
  const t = useTranslations("review");
  const mastery = useZina((s) => s.mastery);
  const dayLabel = useDayLabel();
  const next = useMemo(() => nextDueDate(mastery), [mastery]);
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      <div className="mb-5 flex items-end gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="w-8 animate-step-in rounded-t-md rounded-b-sm bg-accent"
            style={{ height: 16 + i * 14, animationDelay: `${i * 80}ms`, opacity: 0.45 + i * 0.18 }}
          />
        ))}
        <div className="ml-1 grid size-10 animate-pop place-items-center rounded-xl bg-primary-soft text-primary" style={{ animationDelay: "380ms" }}>
          <CalendarCheck className="size-5" />
        </div>
      </div>
      <h2 className="text-xl font-bold">{hasSchedule ? t("empty.title") : t("empty.titleNone")}</h2>
      <p className="mt-1 max-w-md text-fg-muted">
        {hasSchedule && next ? t("empty.body", { when: dayLabel(next) }) : t("empty.noneScheduled")}
      </p>
      <Button variant="outline" className="mt-6" onClick={onPractice}>
        <Dumbbell /> {t("empty.practice")}
      </Button>
      <p className="mt-2 max-w-sm text-xs text-fg-faint">{t("empty.practiceNote")}</p>
    </div>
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
    <Card className="animate-fade-up p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Dumbbell className="size-5 text-primary" /> {t("practice.title")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">{t("practice.body")}</p>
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
        <div className="mt-5 space-y-5">
          {groups.map((g) => (
            <div key={g[0].course.id}>
              <p className="mb-2 flex items-center gap-2 text-sm font-bold">
                <SubjectIcon subject={g[0].course.subject} size="sm" className="size-6 [&_svg]:size-3.5" />
                <span className="truncate">{g[0].course.title}</span>
              </p>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {g.map((it) => (
                  <li key={it.concept.id}>
                    <button
                      type="button"
                      onClick={() => onStart([it])}
                      className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-bg-soft"
                    >
                      <BoxStairs box={it.mastery?.leitner_box ?? 0} />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{it.concept.title}</span>
                      {isDue(it.mastery?.due_at) && <Chip tone="primary">{t("practice.dueChip")}</Chip>}
                      <ArrowRight className="size-4 shrink-0 text-fg-faint" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------- Leitner boxes */

const BOX_DAYS = [1, 3, 7, 14];

function BoxesOverview() {
  const t = useTranslations("review");
  const mastery = useZina((s) => s.mastery);
  const courses = useZina((s) => s.courses);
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
    <section aria-labelledby="boxes-title">
      <h2 id="boxes-title" className="text-lg font-bold">
        {t("boxes.title")}
      </h2>
      <p className="mt-0.5 text-sm text-fg-muted">{t("boxes.caption")}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counts.map((n, i) => (
          <div key={i} className="flex flex-col rounded-2xl border border-line bg-card p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <BoxStairs box={i + 1} size={22} />
              <span className="text-2xl font-extrabold tabular-nums">{n}</span>
            </div>
            <p className="mt-3 text-sm font-bold">{t("box", { n: i + 1 })}</p>
            <p className="text-xs text-fg-muted">{t("boxes.every", { n: BOX_DAYS[i] })}</p>
            <Progress value={total ? n / total : 0} tone={i === 3 ? "accent" : "primary"} className="mt-3 h-1.5" />
          </div>
        ))}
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

  const tiles = [
    { key: "yes", n: yes, icon: Check, cls: "bg-accent-soft text-[#7a5600] dark:text-accent" },
    { key: "partly", n: partly, icon: CircleDashed, cls: "bg-info-soft text-info" },
    { key: "no", n: no, icon: X, cls: "bg-bg-sunk text-fg-muted" },
  ] as const;

  return (
    <Card className="mx-auto max-w-xl animate-pop p-6 text-center sm:p-9">
      <div className="mx-auto mb-5 flex h-24 w-40 items-end justify-center gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="w-8 animate-step-in rounded-t-md rounded-b-sm bg-accent"
            style={{ height: 20 + i * 22, animationDelay: `${i * 90}ms`, opacity: 0.45 + i * 0.18 }}
          />
        ))}
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight">{t("summary.title")}</h1>
      <p className="mt-1 text-fg-muted">{t("summary.body", { n: results.length })}</p>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {tiles.map(({ key, n, icon: Icon, cls }) => (
          <div key={key} className="rounded-xl border border-line p-3">
            <span className={`mx-auto grid size-9 place-items-center rounded-xl ${cls}`}>
              <Icon className="size-4.5" />
            </span>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{n}</p>
            <p className="text-xs leading-tight text-fg-muted">{t(`grade.${key}`)}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {xp > 0 && (
          <Chip tone="accent" className="px-3 py-1 text-sm tabular-nums">
            +{xp} XP
          </Chip>
        )}
        {climbed > 0 && <Chip tone="primary" className="px-3 py-1 text-sm">{t("summary.climbed", { n: climbed })}</Chip>}
        {practice && <Chip className="px-3 py-1 text-sm">{t("summary.practice")}</Chip>}
      </div>
      {next && <p className="mt-4 text-sm text-fg-muted">{t("summary.nextDue", { when: dayLabel(next) })}</p>}
      {no + partly > 0 && <p className="mt-2 text-sm text-fg-muted">{t("summary.tip")}</p>}

      <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link href="/app" className={buttonVariants()}>
          {tc("toToday")}
        </Link>
        <Link href="/app/gaps" className={buttonVariants({ variant: "outline" })}>
          <MapIcon /> {tc("nav.gaps")}
        </Link>
        <Button variant="ghost" onClick={onAgain}>
          <Repeat /> {t("summary.again")}
        </Button>
      </div>
    </Card>
  );
}
