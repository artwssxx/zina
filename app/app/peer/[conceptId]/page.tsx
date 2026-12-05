"use client";

import { ArrowLeft, ClipboardCheck, RefreshCw, SearchX } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { ZinaAvatar } from "@/components/dialog/chat";
import { CompareRow, GradeRow, PEER_KEYS, StudentPaper, useCountUp, type PeerKey } from "@/components/peer/parts";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote, EmptyState, Skeleton } from "@/components/ui/misc";
import { VoiceButton } from "@/components/voice/voice-button";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award } from "@/lib/game";
import { findConcept, useZina } from "@/lib/store";
import type { Concept, Course } from "@/lib/types";
import { cn } from "@/lib/utils";
import { appendSpeech } from "@/lib/voice";

/** XP for grading close to Zina (agreement ≥ threshold). */
const PEER_XP = 15;
const PEER_THRESHOLD = 80;
const MIN_COMMENT = 10;

interface PeerTask {
  question: string;
  answer: string;
  sealed: string;
  peer_id: string;
}

interface PeerResult {
  ai_scores: Record<PeerKey, number>;
  reasons: Record<PeerKey, string>;
  improvement: string;
  agreement: number;
  per_criterion: { key: PeerKey; learner: number; ai: number; diff: number }[];
  feedback: string | null;
  feedback_error?: string;
}

function decode(v: string | string[] | undefined): string {
  const s = Array.isArray(v) ? v[0] : (v ?? "");
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const pad = (n: number) => String(n).padStart(2, "0");

function PeerHeader({ course, concept }: { course: Course; concept: Concept }) {
  const t = useTranslations("peer");
  return (
    <header className="space-y-3">
      <Link
        href={`/app/course/${course.id}?concept=${encodeURIComponent(concept.id)}`}
        className="-ml-1 inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-fg-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="size-4 shrink-0" />
        <span className="shrink-0">{t("back")}</span>
        <span className="truncate font-normal text-fg-faint">· {course.title}</span>
      </Link>
      <div>
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-fg-muted">
          <span className="font-mono text-xs font-bold uppercase tracking-wide text-primary">
            {t("step", { n: pad(concept.order + 1) })}
          </span>
          <span className="min-w-0">{concept.title}</span>
        </p>
        <h1 className="mt-1.5 text-3xl font-bold leading-tight tracking-tight md:text-5xl">
          <span className="step-underline">{t("title")}</span>
        </h1>
        <p className="mt-3 max-w-2xl text-fg-muted">{t("lead")}</p>
      </div>
    </header>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  const t = useTranslations("peer");
  const steps = [t("intro.read"), t("intro.grade"), t("intro.compare")];
  return (
    <section className="step-card relative overflow-hidden rounded-2xl bg-card p-5 md:p-7">
      <div className="tile-pattern pointer-events-none absolute -right-10 -top-10 size-44 opacity-80" aria-hidden />
      <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <h2 className="text-xl font-bold md:text-2xl">{t("intro.title")}</h2>
          <p className="mt-2 max-w-xl text-fg-muted">{t("intro.body")}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={onStart}>
              <ClipboardCheck /> {t("intro.start")}
            </Button>
            <span className="font-mono text-xs text-fg-muted">{t("intro.xp", { p: PEER_THRESHOLD, n: PEER_XP })}</span>
          </div>
        </div>
        {/* the flow as a small rising staircase */}
        <ol className="flex items-end gap-2" aria-label={t("title")}>
          {steps.map((s, i) => (
            <li
              key={s}
              className="flex w-[5.5rem] animate-step-in flex-col justify-end rounded-lg border-[1.5px] border-fg bg-bg-soft p-2 sm:w-28"
              style={{ height: 64 + i * 26, animationDelay: `${i * 110}ms` }}
            >
              <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-primary">{t("step", { n: pad(i + 1) })}</span>
              <span className="mt-0.5 text-xs font-semibold leading-tight">{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Loading() {
  const t = useTranslations("peer");
  return (
    <div className="grid gap-6 lg:grid-cols-2" role="status" aria-live="polite">
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-64 -rotate-[0.6deg]" />
        <p className="font-mono text-xs text-fg-muted">{t("generating")}</p>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-6 w-40" />
        {PEER_KEYS.map((k) => (
          <Skeleton key={k} className="h-14" />
        ))}
        <Skeleton className="h-24" />
      </div>
    </div>
  );
}

function GradeForm({
  scores,
  setScore,
  comment,
  setComment,
  busy,
  error,
  onCompare,
}: {
  scores: Partial<Record<PeerKey, number>>;
  setScore: (k: PeerKey, v: number) => void;
  comment: string;
  setComment: (fn: (prev: string) => string) => void;
  busy: boolean;
  error: string | null;
  onCompare: () => void;
}) {
  const t = useTranslations("peer");
  const missing = PEER_KEYS.filter((k) => scores[k] === undefined).length;
  const commentOk = comment.trim().length >= MIN_COMMENT;
  const ready = missing === 0 && commentOk;
  return (
    <section className="rounded-2xl border-[1.5px] border-line-strong bg-card p-4 md:p-5" aria-busy={busy}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">{t("rubric.title")}</h2>
        <span className="font-mono text-[11px] text-fg-muted">{t("rubric.scale")}</span>
      </div>
      <div className="mt-1 divide-y divide-line">
        {PEER_KEYS.map((k) => (
          <GradeRow key={k} k={k} value={scores[k]} onChange={(v) => setScore(k, v)} disabled={busy} />
        ))}
      </div>
      <div className="mt-4 space-y-2.5 border-t border-line pt-4">
        <label htmlFor="peer-comment" className="block font-semibold">
          {t("comment.label")}
        </label>
        <Textarea
          id="peer-comment"
          rows={3}
          value={comment}
          maxLength={1500}
          disabled={busy}
          placeholder={t("comment.placeholder")}
          onChange={(e) => {
            const v = e.target.value;
            setComment(() => v);
          }}
        />
        <VoiceButton disabled={busy} onText={(chunk) => setComment((prev) => appendSpeech(prev, chunk).slice(0, 1500))} />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={onCompare} loading={busy} disabled={!ready}>
          {busy ? t("comparing") : t("compare")}
        </Button>
        {!ready && !busy && (
          <span className="text-sm text-fg-muted">{missing > 0 ? t("missingScores", { n: missing }) : t("missingComment")}</span>
        )}
      </div>
      {error && <AiErrorNote className="mt-4" code={error} onRetry={onCompare} />}
    </section>
  );
}

function ResultPanel({
  result,
  comment,
  xp,
  busy,
  onRetryFeedback,
  onAnother,
  backHref,
}: {
  result: PeerResult;
  comment: string;
  xp: number;
  busy: boolean;
  onRetryFeedback: () => void;
  onAnother: () => void;
  backHref: string;
}) {
  const t = useTranslations("peer");
  const shown = useCountUp(result.agreement);
  const verdict = result.agreement >= PEER_THRESHOLD ? "high" : result.agreement >= 50 ? "mid" : "low";
  const sum = (pick: "learner" | "ai") => result.per_criterion.reduce((a, p) => a + p[pick], 0);
  return (
    <div className="space-y-5">
      {/* agreement: the big saffron number */}
      <section className="step-card relative overflow-hidden rounded-2xl bg-accent p-5 text-[#2b1f00] md:p-6" aria-live="polite">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wide">{t("result.agreement")}</p>
            <p className="mt-1 font-display text-6xl font-bold leading-none tabular-nums md:text-7xl">
              <span aria-hidden>{shown}%</span>
              <span className="sr-only">{result.agreement}%</span>
            </p>
          </div>
          {/* ten rising steps, lit up to the agreement */}
          <div className="flex h-14 items-end gap-[3px]" aria-hidden>
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "block w-2.5 rounded-[2px] border-[1.5px] border-[#2b1f00] transition-colors duration-300",
                  i < Math.round(shown / 10) ? "bg-[#2b1f00]" : "bg-transparent opacity-35",
                )}
                style={{ height: 10 + i * 4.5 }}
              />
            ))}
          </div>
        </div>
        <p className="mt-4 font-semibold">{t(`result.${verdict}`)}</p>
        <p className="mt-1 font-mono text-xs">{t("result.total", { you: sum("learner"), zina: sum("ai") })}</p>
        {xp > 0 ? (
          <p className="mt-3 inline-flex animate-pop rounded-lg border-[1.5px] border-[#2b1f00] bg-card px-3 py-1.5 font-display text-sm font-bold text-fg shadow-[3px_3px_0_0_var(--step)] [animation-delay:900ms]">
            {t("result.xp", { n: xp })}
          </p>
        ) : (
          <p className="mt-3 text-sm">{t("result.xpMiss", { n: PEER_XP, p: PEER_THRESHOLD })}</p>
        )}
      </section>

      <ol className="space-y-2.5">
        {result.per_criterion.map((p, i) => (
          <CompareRow key={p.key} k={p.key} learner={p.learner} ai={p.ai} diff={p.diff} reason={result.reasons[p.key]} index={i} />
        ))}
      </ol>

      <div className="grid animate-fade-up gap-3 sm:grid-cols-2 [animation-delay:700ms]">
        <section className="rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-fg-faint">{t("result.yourAdvice")}</p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{comment}</p>
        </section>
        <section className="rounded-xl border-[1.5px] border-primary/40 bg-primary-soft p-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-primary">{t("result.zinaAdvice")}</p>
          <p className="mt-1.5 text-sm leading-relaxed">{result.improvement}</p>
        </section>
      </div>

      <section className="animate-fade-up [animation-delay:850ms]">
        <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wide text-fg-faint">{t("result.feedback")}</p>
        {result.feedback ? (
          <div className="flex items-start gap-3">
            <ZinaAvatar />
            <p className="flex-1 rounded-2xl rounded-tl-md border-[1.5px] border-fg bg-card px-4 py-3 text-[15px] leading-relaxed shadow-[3px_3px_0_0_var(--step)]">
              {result.feedback}
            </p>
          </div>
        ) : busy ? (
          <Skeleton className="h-20" />
        ) : (
          <AiErrorNote code={result.feedback_error} onRetry={onRetryFeedback} />
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button size="lg" onClick={onAnother}>
          <RefreshCw /> {t("result.another")}
        </Button>
        <Link href={backHref} className={buttonVariants({ variant: "ghost", size: "md" })}>
          <ArrowLeft /> {t("back")}
        </Link>
      </div>
    </div>
  );
}

export default function PeerPage() {
  const t = useTranslations("peer");
  const locale = useLocale();
  const params = useParams<{ conceptId: string }>();
  const conceptId = decode(params?.conceptId);
  const courses = useZina((s) => s.courses);
  const found = useMemo(() => findConcept({ courses }, conceptId), [courses, conceptId]);

  const [peer, setPeer] = useState<PeerTask | null>(null);
  const [genBusy, setGenBusy] = useState(false);
  const [genErr, setGenErr] = useState<string | null>(null);
  const [scores, setScores] = useState<Partial<Record<PeerKey, number>>>({});
  const [comment, setComment] = useState("");
  const [cmpBusy, setCmpBusy] = useState(false);
  const [cmpErr, setCmpErr] = useState<string | null>(null);
  const [result, setResult] = useState<PeerResult | null>(null);
  const [xp, setXp] = useState(0);

  const asked = useRef<string[]>([]);
  const awarded = useRef(new Set<string>());
  const ctrl = useRef<AbortController | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => ctrl.current?.abort(), []);

  if (!found) {
    return (
      <EmptyState
        className="mx-auto mt-6 max-w-xl"
        icon={<SearchX />}
        title={t("notFound.title")}
        body={t("notFound.body")}
        action={
          <Link href="/app" className={buttonVariants({ variant: "primary" })}>
            {t("notFound.action")}
          </Link>
        }
      />
    );
  }

  const { course, concept } = found;
  const backHref = `/app/course/${course.id}?concept=${encodeURIComponent(concept.id)}`;

  async function generate() {
    ctrl.current?.abort();
    const ac = new AbortController();
    ctrl.current = ac;
    setGenBusy(true);
    setGenErr(null);
    setPeer(null);
    setResult(null);
    setScores({});
    setComment("");
    setCmpErr(null);
    setXp(0);
    try {
      const r = await api<PeerTask>(
        "/api/peer",
        { action: "generate", concept: conceptCtx(concept), material: course.source_text, locale, avoid: asked.current.slice(-5) },
        { signal: ac.signal },
      );
      if (ac.signal.aborted) return;
      asked.current.push(r.question);
      setPeer(r);
    } catch (e) {
      if (ac.signal.aborted || (e as Error).name === "AbortError") return;
      setGenErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      if (!ac.signal.aborted) setGenBusy(false);
    }
  }

  async function compare() {
    if (!peer || cmpBusy) return;
    setCmpBusy(true);
    setCmpErr(null);
    try {
      const r = await api<PeerResult>("/api/peer", {
        action: "compare",
        peer_id: peer.peer_id,
        sealed: peer.sealed,
        learner: { scores, comment: comment.trim() },
        concept: conceptCtx(concept),
        locale,
      });
      const first = !result;
      setResult(r);
      if (r.agreement >= PEER_THRESHOLD && !awarded.current.has(peer.peer_id)) {
        awarded.current.add(peer.peer_id);
        award("peer_review", PEER_XP);
        setXp(PEER_XP);
      }
      if (first) {
        requestAnimationFrame(() => {
          const el = panelRef.current;
          if (!el || el.getBoundingClientRect().top < window.innerHeight * 0.6) return;
          const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
          el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        });
      }
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "generic";
      if (result) setResult({ ...result, feedback: null, feedback_error: code });
      else setCmpErr(code);
    } finally {
      setCmpBusy(false);
    }
  }

  function another() {
    topRef.current?.scrollIntoView({ block: "start" });
    void generate();
  }

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-6 md:space-y-8">
      <PeerHeader course={course} concept={concept} />

      {!peer && !genBusy && !genErr && <Intro onStart={generate} />}
      {genBusy && <Loading />}
      {genErr && !genBusy && <AiErrorNote code={genErr} onRetry={generate} />}

      {peer && !genBusy && (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
          <div className="animate-fade-up lg:sticky lg:top-24">
            <StudentPaper question={peer.question} answer={peer.answer} />
          </div>
          <div ref={panelRef} className="scroll-mt-24">
            {result ? (
              <ResultPanel
                key={peer.peer_id}
                result={result}
                comment={comment.trim()}
                xp={xp}
                busy={cmpBusy}
                onRetryFeedback={compare}
                onAnother={another}
                backHref={backHref}
              />
            ) : (
              <GradeForm
                scores={scores}
                setScore={(k, v) => setScores((s) => ({ ...s, [k]: v }))}
                comment={comment}
                setComment={(fn) => setComment(fn)}
                busy={cmpBusy}
                error={cmpErr}
                onCompare={compare}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
