"use client";

import {
  ArrowRight, CircleHelp, Crosshair, Info, PenLine, RotateCcw, Scale, ShieldCheck, Swords, ThumbsUp,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote, Spinner } from "@/components/ui/misc";
import { MONO } from "@/components/progress/visuals";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award, checkBadges, progressQuest, XP } from "@/lib/game";
import { findConcept, useZina } from "@/lib/store";
import type { Concept, DialogSession, Locale } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChatThread, Composer, type ChatItem } from "./chat";
import {
  clamp02, createSession, latestSession, patchResult, patchSession, toApiMessages, useAutoJob, userTurns,
  type Job, type ModeProps,
} from "./session";
import { CRISP_CHAT, ScoreBar, StageStairs, StartOverButton, XpChip } from "./shared";

const ROUNDS = 3;
const STEELMAN_TRIES = 2;
const FAIR_AT = 70;

interface SteelmanAttempt {
  text: string;
  signature?: number;
  missing?: string;
  fair?: boolean;
}

interface Verdict {
  reasoning: number;
  evidence: number;
  responsiveness: number;
  strongest_argument: string;
  weakest_spot: string;
  one_question_to_go_deeper: string;
}

interface DebateResult {
  claim?: string;
  claimIsTopic?: boolean;
  steelman?: SteelmanAttempt[];
  unlocked?: boolean;
  wantVerdict?: boolean;
  verdict?: Verdict;
  xp?: number;
}

const resultOf = (s: DialogSession) => (s.result ?? {}) as DebateResult;

export function debateClaim(concept: Concept): { claim: string; isTopic: boolean } {
  const c = concept.debate_claim?.trim();
  return c ? { claim: c, isTopic: false } : { claim: concept.title, isTopic: true };
}

/* ------------------------------------------------------------- AI + rewards */

async function debateTurn(id: string, conceptId: string, locale: Locale) {
  const st = useZina.getState();
  const cur = st.dialogs[id];
  const found = findConcept(st, conceptId);
  if (!cur || !found) return;
  const { course, concept } = found;
  const claim = resultOf(cur).claim ?? debateClaim(concept).claim;
  const res = await api<{ reply: string }>("/api/dialog", {
    action: "turn",
    kind: "debate",
    claim,
    concept: conceptCtx(concept),
    material: course.source_text,
    messages: toApiMessages(cur.messages),
    locale,
  });
  const reply = String(res.reply ?? "").trim();
  if (!reply) throw new ApiError("ai_invalid", "empty reply", 200);
  patchSession(id, (s) => ({ ...s, messages: [...s.messages, { role: "assistant", content: reply }] }));
}

async function steelmanCheck(id: string, conceptId: string, locale: Locale) {
  const st = useZina.getState();
  const cur = st.dialogs[id];
  const found = findConcept(st, conceptId);
  if (!cur || !found) return;
  const r = resultOf(cur);
  const attempts = r.steelman ?? [];
  const last = attempts[attempts.length - 1];
  if (!last) return;
  const res = await api<{ signature: number; missing: string; fair: boolean }>("/api/dialog", {
    action: "steelman",
    kind: "debate",
    claim: r.claim ?? debateClaim(found.concept).claim,
    opening: cur.messages[0]?.content ?? "",
    restatement: last.text,
    concept: conceptCtx(found.concept),
    locale,
  });
  const raw = Math.round(Number(res.signature));
  const signature = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
  const fair = !!res.fair || signature >= FAIR_AT;
  patchSession(id, (s) => {
    const rr = resultOf(s);
    const list = [...(rr.steelman ?? [])];
    const idx = list.length - 1;
    if (idx < 0) return s;
    list[idx] = { ...list[idx], signature, fair, missing: String(res.missing ?? "").trim() };
    return { ...s, result: { ...rr, steelman: list } };
  });
}

async function debateVerdict(id: string, conceptId: string, locale: Locale) {
  const st = useZina.getState();
  const cur = st.dialogs[id];
  const found = findConcept(st, conceptId);
  if (!cur || !found) return;
  const r = resultOf(cur);
  const res = await api<Verdict>("/api/dialog", {
    action: "verdict",
    kind: "debate",
    claim: r.claim ?? debateClaim(found.concept).claim,
    messages: toApiMessages(cur.messages),
    concept: conceptCtx(found.concept),
    locale,
  });
  const verdict: Verdict = {
    reasoning: clamp02(res.reasoning),
    evidence: clamp02(res.evidence),
    responsiveness: clamp02(res.responsiveness),
    strongest_argument: String(res.strongest_argument ?? "").trim(),
    weakest_spot: String(res.weakest_spot ?? "").trim(),
    one_question_to_go_deeper: String(res.one_question_to_go_deeper ?? "").trim(),
  };
  const next = patchSession(id, (s) => ({ ...s, done: true, result: { ...resultOf(s), verdict } }));
  if (!next) return;
  // rewards
  const store = useZina.getState();
  store.bump("debates");
  progressQuest("debate");
  if (verdict.reasoning >= 2) {
    award("debate_good", XP.debateGood, found.concept.title);
    patchResult(id, { xp: XP.debateGood });
  }
  checkBadges();
}

function debateJob(session: DialogSession | undefined, conceptId: string, locale: Locale): Job {
  if (!session || session.done) return null;
  const id = session.id;
  const r = resultOf(session);
  if (session.messages.length === 0) return { key: `${id}:open`, run: () => debateTurn(id, conceptId, locale) };
  const attempts = r.steelman ?? [];
  const lastA = attempts[attempts.length - 1];
  if (!r.unlocked) {
    if (lastA && lastA.signature === undefined)
      return { key: `${id}:sm:${attempts.length}`, run: () => steelmanCheck(id, conceptId, locale) };
    return null;
  }
  const last = session.messages[session.messages.length - 1];
  if (last?.role === "user") return { key: `${id}:turn:${session.messages.length}`, run: () => debateTurn(id, conceptId, locale) };
  if (r.wantVerdict && !r.verdict) return { key: `${id}:verdict`, run: () => debateVerdict(id, conceptId, locale) };
  return null;
}

/* ---------------------------------------------------------------- UI pieces */

function PositionCard({ claim, isTopic, note }: { claim: string; isTopic?: boolean; note?: boolean }) {
  const t = useTranslations("dialog.debate");
  return (
    <section className="rounded-2xl border-[1.5px] border-fg bg-card p-5 md:p-6">
      <p className={cn(MONO, "flex items-center gap-2 text-primary")}>
        <LogoMark className="size-5" /> {t(isTopic ? "positionLabelTopic" : "positionLabel")}
      </p>
      <blockquote className="mt-4 border-l-4 border-accent pl-4 font-display text-lg font-semibold leading-snug text-fg text-pretty md:text-xl">
        {claim}
      </blockquote>
      {note && <p className="mt-4 text-sm text-fg-muted">{t("positionNote")}</p>}
    </section>
  );
}

function Intro({ claim, isTopic, onStart }: { claim: string; isTopic: boolean; onStart: () => void }) {
  const t = useTranslations("dialog.debate");
  const steps = ["position", "steelman", "rounds", "verdict"] as const;
  return (
    <div className="animate-fade-up space-y-5">
      <PositionCard claim={claim} isTopic={isTopic} note />
      <section className="rounded-2xl border-[1.5px] border-line-strong bg-card p-5 md:p-6">
        <h2 className="text-xl">{t("howTitle")}</h2>
        <ol className="mt-5 grid items-end gap-3 sm:grid-cols-4">
          {steps.map((k, i) => (
            <li
              key={k}
              className="flex animate-fade-up flex-col rounded-lg border-[1.5px] border-line-strong bg-bg-soft p-3.5 sm:min-h-[var(--h)] sm:rounded-b-none sm:border-b-0"
              style={{ animationDelay: `${100 + i * 80}ms`, ["--h" as string]: `${120 + i * 26}px` }}
            >
              <span className={cn(MONO, "text-primary")}>{String(i + 1).padStart(2, "0")}</span>
              <span className="mt-1.5 block font-bold leading-snug">{t(`stages.${k}`)}</span>
              <span className="mt-1 block text-sm leading-snug text-fg-muted">{t(`stageHints.${k}`)}</span>
            </li>
          ))}
        </ol>
        <div className="hidden h-[1.5px] bg-fg sm:block" aria-hidden />
        <p className="mt-5 flex items-start gap-2 text-sm text-fg-muted">
          <Scale className="mt-0.5 size-4 shrink-0 text-primary" /> {t("notVictory")}
        </p>
        <Button size="lg" className="mt-6" onClick={onStart}>
          <Swords /> {t("accept")}
        </Button>
      </section>
    </div>
  );
}

/** Semicircle gauge: "Would Zina sign this?" 0–100 with the 70% fairness mark. */
function SignatureGauge({ value }: { value: number | null }) {
  const t = useTranslations("dialog.debate");
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value ?? 0));
    return () => cancelAnimationFrame(id);
  }, [value]);
  const R = 80;
  const C = Math.PI * R;
  const arc = "M 20 100 A 80 80 0 0 1 180 100";
  const tone =
    value === null ? "stroke-line-strong" : value >= FAIR_AT ? "stroke-primary" : value >= 40 ? "stroke-accent" : "stroke-error";
  const a = Math.PI * (1 - FAIR_AT / 100);
  const pt = (r: number) => ({ x: 100 + r * Math.cos(a), y: 100 - r * Math.sin(a) });
  const t1 = pt(66);
  const t2 = pt(94);
  const lbl = pt(110);
  return (
    <figure className="mx-auto w-full max-w-[240px]">
      <div className="relative">
        <svg viewBox="0 0 200 112" className="w-full overflow-visible" aria-hidden>
          <path d={arc} fill="none" className="stroke-bg-sunk" strokeWidth={16} strokeLinecap="round" />
          <path
            d={arc}
            fill="none"
            className={cn(tone, "transition-[stroke-dashoffset] duration-700 ease-out")}
            strokeWidth={16}
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - shown / 100)}
          />
          <line x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} className="stroke-fg-muted" strokeWidth={2} strokeLinecap="round" />
          <text x={lbl.x} y={lbl.y} className="fill-fg-muted text-[10px] font-bold" textAnchor="middle">
            {t("gaugeFair")}
          </text>
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex justify-center">
          {value === null ? (
            <Spinner className="mb-2 size-7" />
          ) : (
            <span key={value} className="animate-pop font-display text-4xl font-semibold tabular-nums text-fg">
              {value}%
            </span>
          )}
        </div>
      </div>
      <figcaption className="mt-2 text-center text-sm font-semibold text-fg-muted">{t("gaugeLabel")}</figcaption>
      {value !== null && <span className="sr-only">{t("gaugeSr", { n: value })}</span>}
    </figure>
  );
}

function SteelmanCard({
  session,
  waiting,
  error,
  onRetry,
}: {
  session: DialogSession;
  waiting: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const t = useTranslations("dialog.debate");
  const r = resultOf(session);
  const attempts = r.steelman ?? [];
  const checked = attempts.filter((a) => a.signature !== undefined);
  const last = attempts[attempts.length - 1];
  const pending = !!last && last.signature === undefined;
  const lastChecked = checked[checked.length - 1];
  const fair = !!lastChecked?.fair;
  const canContinue = fair || checked.length >= STEELMAN_TRIES;
  const [draft, setDraft] = useState(() => last?.text ?? "");

  if (r.unlocked) {
    const best = checked.reduce((m, a) => Math.max(m, a.signature ?? 0), 0);
    return (
      <div className="flex items-center gap-3 rounded-xl border-[1.5px] border-line-strong bg-bg-soft px-4 py-3">
        <ShieldCheck className={cn("size-5 shrink-0", fair ? "text-primary" : "text-fg-muted")} />
        <p className="text-sm text-fg-muted">
          <span className="font-bold text-fg">{t("steelmanShort")}</span> {t("steelmanSummary", { n: best })}
        </p>
      </div>
    );
  }

  const submit = () => {
    const text = draft.trim();
    if (!text || pending) return;
    patchResult(session.id, { steelman: [...attempts, { text }] });
  };

  return (
    <section className="animate-fade-up rounded-2xl border-[1.5px] border-primary bg-card p-5 md:p-6" aria-labelledby="steelman-title">
      <p className={cn(MONO, "text-primary")}>{t("steelmanStep")}</p>
      <h2 id="steelman-title" className="mt-2 text-xl leading-tight md:text-2xl">
        {t("steelmanTitle")}
      </h2>
      <p className="mt-1.5 leading-relaxed text-fg-muted">{t("steelmanBody")}</p>
      <p className="mt-4 flex items-start gap-2.5 rounded-xl border-[1.5px] border-info/50 bg-info-soft p-3.5 text-sm text-fg">
        <Info className="mt-0.5 size-4 shrink-0 text-info" /> {t("steelmanWhy")}
      </p>

      {(lastChecked || pending) && (
        <div className="mt-6 grid gap-5 md:grid-cols-[240px_minmax(0,1fr)] md:items-center">
          <SignatureGauge value={pending ? null : (lastChecked?.signature ?? 0)} />
          <div aria-live="polite">
            {pending ? (
              <p className="font-semibold text-fg-muted">{t("measuring")}</p>
            ) : (
              lastChecked && (
                <>
                  <p className={cn("font-bold", fair ? "text-primary" : "text-fg")}>{fair ? t("fair") : t("notFair")}</p>
                  {lastChecked.missing && (
                    <div className="mt-3 rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-3.5">
                      <p className={cn(MONO, "text-fg-faint")}>{t("missing")}</p>
                      <p className="mt-1 text-[15px] leading-relaxed text-fg">{lastChecked.missing}</p>
                    </div>
                  )}
                  {checked.length > 1 && (
                    <p className="mt-2 font-mono text-[11px] text-fg-faint tabular-nums">
                      {checked.map((a, i) => t("tryN", { n: i + 1, v: a.signature ?? 0 })).join(" · ")}
                    </p>
                  )}
                </>
              )
            )}
          </div>
        </div>
      )}

      {error && <AiErrorNote code={error} onRetry={onRetry} className="mt-5" />}

      {!canContinue && !pending && !waiting && (
        <div className="mt-5">
          <label htmlFor="steelman" className="mb-1.5 flex items-center justify-between gap-2 text-sm font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <PenLine className="size-4 text-primary" /> {t("steelmanLabel")}
            </span>
            <span className={cn(MONO, "text-fg-muted")}>{t("attempt", { n: checked.length + 1, total: STEELMAN_TRIES })}</span>
          </label>
          <Textarea
            id="steelman"
            value={draft}
            maxLength={3000}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("steelmanPlaceholder")}
            className="min-h-28"
          />
          <Button className="mt-3" onClick={submit} disabled={!draft.trim()}>
            <ShieldCheck /> {checked.length ? t("steelmanRecheck") : t("steelmanCheck")}
          </Button>
        </div>
      )}

      {canContinue && !pending && (
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t-[1.5px] border-dashed border-line-strong pt-5">
          <Button onClick={() => patchResult(session.id, { unlocked: true })}>
            <Swords /> {t("toDebate")}
          </Button>
          {!fair && <p className="text-sm text-fg-muted">{t("canContinue")}</p>}
        </div>
      )}
    </section>
  );
}

function RoundPips({ used }: { used: number }) {
  return (
    <span className="flex items-end gap-1" aria-hidden>
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span
          key={i}
          className={cn(
            "w-3.5 rounded-t-[2px] border-[1.5px]",
            i < used ? "border-fg bg-primary" : "border-dashed border-line-strong",
          )}
          style={{ height: 8 + i * 4 }}
        />
      ))}
    </span>
  );
}

function VerdictBlock({
  icon: Icon,
  title,
  text,
  tone,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  tone: "primary" | "neutral" | "info";
  className?: string;
}) {
  if (!text) return null;
  const tones = {
    primary: "border-primary/50 bg-primary-soft",
    neutral: "border-line-strong bg-bg-soft",
    info: "border-info/50 bg-info-soft",
  };
  const ink = { primary: "text-primary", neutral: "text-fg-muted", info: "text-info" };
  return (
    <div className={cn("rounded-xl border-[1.5px] p-4", tones[tone], className)}>
      <p className={cn(MONO, "flex items-center gap-2", ink[tone])}>
        <Icon className="size-3.5" /> {title}
      </p>
      <p className="mt-1.5 leading-relaxed text-fg">{text}</p>
    </div>
  );
}

function VerdictCard({ verdict, xp, conceptId, onRestart }: { verdict: Verdict; xp?: number; conceptId: string; onRestart: () => void }) {
  const t = useTranslations("dialog.debate");
  const crit = ["reasoning", "evidence", "responsiveness"] as const;
  return (
    <section
      className="animate-fade-up rounded-2xl border-[1.5px] border-fg bg-card p-5 shadow-[6px_6px_0_0_var(--step)] md:p-6"
      aria-live="polite"
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className={cn(MONO, "flex items-center gap-1.5 text-primary")}>
            <Scale className="size-3.5" /> {t("stages.verdict")}
          </p>
          <h2 className="mt-2 text-2xl leading-tight">{t("verdictTitle")}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("verdictNote")}</p>
        </div>
        {xp ? <XpChip amount={xp} /> : null}
      </div>
      <div className="mt-5 space-y-4 rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-4">
        {crit.map((k) => (
          <ScoreBar key={k} label={t(`criteria.${k}`)} hint={t(`criteriaHint.${k}`)} value={verdict[k]} />
        ))}
      </div>
      {!xp && <p className="mt-2 text-xs text-fg-muted">{t("xpHint", { n: XP.debateGood })}</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <VerdictBlock icon={ThumbsUp} title={t("strongest")} text={verdict.strongest_argument} tone="primary" />
        <VerdictBlock icon={Crosshair} title={t("weakest")} text={verdict.weakest_spot} tone="neutral" />
      </div>
      <VerdictBlock icon={CircleHelp} title={t("deeper")} text={verdict.one_question_to_go_deeper} tone="info" className="mt-3" />
      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={onRestart}>
          <RotateCcw /> {t("again")}
        </Button>
        <Link href={`/app/dialog/newbie/${conceptId}`} className={buttonVariants({ variant: "secondary" })}>
          {t("nextNewbie")} <ArrowRight />
        </Link>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- mode */

export function DebateMode({ course, concept, locale }: ModeProps) {
  const t = useTranslations("dialog.debate");
  const [sessionId, setSessionId] = useState<string | null>(
    () => latestSession(useZina.getState().dialogs, concept.id, "debate")?.id ?? null,
  );
  const session = useZina((s) => (sessionId ? s.dialogs[sessionId] : undefined));
  const [draft, setDraft] = useState("");

  const job = useMemo(() => debateJob(session, concept.id, locale), [session, concept.id, locale]);
  const { waiting, error, retry } = useAutoJob(job);
  const jobKind = job?.key.split(":")[1] ?? null;

  const fresh = debateClaim(concept);

  const start = () => {
    const s = createSession({
      concept_id: concept.id,
      course_id: course.id,
      kind: "debate",
      result: { claim: fresh.claim, claimIsTopic: fresh.isTopic, steelman: [] },
    });
    setDraft("");
    setSessionId(s.id);
  };

  if (!session) return <Intro claim={fresh.claim} isTopic={fresh.isTopic} onStart={start} />;

  const r = resultOf(session);
  const claim = r.claim ?? fresh.claim;
  const opening = session.messages[0];
  const rounds = session.messages.slice(1);
  const turns = userTurns(rounds);
  const last = session.messages[session.messages.length - 1];
  const roundsDone = turns >= ROUNDS && last?.role === "assistant";
  const stagesDone = (opening ? 1 : 0) + (r.unlocked ? 1 : 0) + (r.unlocked && roundsDone ? 1 : 0) + (r.verdict ? 1 : 0);
  const canType = !!r.unlocked && !session.done && !waiting && !error && turns < ROUNDS && last?.role === "assistant";

  const toItems = (msgs: typeof session.messages, offset: number): ChatItem[] =>
    msgs.map((m, i) => ({ id: String(i + offset), role: m.role === "user" ? "user" : "assistant", content: m.content }));

  const send = () => {
    const text = draft.trim();
    if (!text || !canType) return;
    patchSession(session.id, (s) => ({ ...s, messages: [...s.messages, { role: "user", content: text }] }));
    setDraft("");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-end gap-3">
        <StageStairs
          className="flex-1"
          done={stagesDone}
          stages={[t("stages.position"), t("stages.steelman"), t("stages.rounds"), t("stages.verdict")]}
        />
        <StartOverButton onClick={start} className="shrink-0" />
      </div>

      <PositionCard claim={claim} isTopic={r.claimIsTopic} />

      <ChatThread
        className={CRISP_CHAT}
        items={opening ? toItems([opening], 0) : []}
        typing={jobKind === "open" && waiting}
        typingLabel={t("openingTyping")}
        error={jobKind === "open" ? error : null}
        onRetry={retry}
      />

      {opening && (
        <SteelmanCard
          key={session.id}
          session={session}
          waiting={jobKind === "sm" && waiting}
          error={jobKind === "sm" ? error : null}
          onRetry={retry}
        />
      )}

      {r.unlocked && (
        <>
          {rounds.length > 0 && (
            <ChatThread
              className={CRISP_CHAT}
              items={toItems(rounds, 1)}
              typing={jobKind === "turn" && waiting}
              error={jobKind === "turn" ? error : null}
              onRetry={retry}
            />
          )}

          {r.verdict ? (
            <VerdictCard verdict={r.verdict} xp={r.xp} conceptId={concept.id} onRestart={start} />
          ) : roundsDone ? (
            <section className="animate-fade-up rounded-2xl border-[1.5px] border-dashed border-line-strong bg-bg-soft p-5 text-center md:p-7">
              <Scale className="mx-auto size-7 text-primary" />
              <h3 className="mt-3 font-display text-xl font-semibold">{t("roundsDone")}</h3>
              <p className="mx-auto mt-1 max-w-md text-fg-muted">{t("roundsDoneBody")}</p>
              {jobKind === "verdict" && error ? (
                <AiErrorNote code={error} onRetry={retry} className="mt-4 text-left" />
              ) : (
                <Button
                  className="mt-5"
                  loading={jobKind === "verdict" && waiting}
                  onClick={() => patchResult(session.id, { wantVerdict: true })}
                >
                  {jobKind === "verdict" && waiting ? t("weighing") : t("getVerdict")}
                </Button>
              )}
            </section>
          ) : (
            <Composer
              value={draft}
              onChange={setDraft}
              onSend={send}
              disabled={!canType}
              autoFocus
              placeholder={t("placeholder")}
              title={
                <>
                  <RoundPips used={turns} />
                  <span>{t("round", { n: Math.min(turns + 1, ROUNDS), total: ROUNDS })}</span>
                </>
              }
              extra={<span className="text-fg-muted">{t("roundHint")}</span>}
            />
          )}
        </>
      )}
    </div>
  );
}
