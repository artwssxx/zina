"use client";

import { ArrowRight, Check, Feather, Flag, Play, RotateCcw, Undo2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { MONO } from "@/components/progress/visuals";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award, checkBadges, progressQuest, XP } from "@/lib/game";
import { findConcept, useZina } from "@/lib/store";
import type { DialogMessage, DialogSession, Locale } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChatThread, Composer, type ChatItem } from "./chat";
import { IdeaMeter } from "./idea-meter";
import {
  createSession, latestSession, mergeCovered, patchResult, patchSession, toApiMessages, useAutoJob,
  type Job, type ModeProps,
} from "./session";
import { CRISP_CHAT, StartOverButton, XpChip } from "./shared";

/** The server asks for the conclusion after 6 learner answers → 6 answers + 1 conclusion = 7 steps. */
const MAX_ANSWERS = 6;
const EARLY_CONCLUDE_AFTER = 3;

interface SocraticReply {
  question: string;
  ask_for_conclusion: boolean;
  conclusion_feedback: string;
  covered_indices: number[];
}

interface SocraticResult {
  covered?: number[];
  concludeMode?: boolean;
  concludeByUser?: boolean;
  feedback?: string;
  xp?: number;
}

const isConclusion = (m?: DialogMessage) => m?.role === "user" && m.meta?.conclusion === true;
const answersOf = (msgs: DialogMessage[]) => msgs.filter((m) => m.role === "user" && !isConclusion(m)).length;

/* ------------------------------------------------------------- AI + rewards */

async function socraticTurn(id: string, conceptId: string, locale: Locale) {
  const st = useZina.getState();
  const cur = st.dialogs[id];
  const found = findConcept(st, conceptId);
  if (!cur || !found) return;
  const { course, concept } = found;
  const concluding = isConclusion(cur.messages[cur.messages.length - 1]);
  const res = await api<SocraticReply>("/api/dialog", {
    action: "turn",
    kind: "socratic",
    ...(concluding ? { phase: "conclude" } : {}),
    concept: conceptCtx(concept),
    material: course.source_text,
    messages: toApiMessages(cur.messages),
    locale,
  });
  const n = concept.key_points.length;
  const answers = answersOf(cur.messages);

  if (concluding) {
    const feedback = String(res.conclusion_feedback ?? "").trim() || String(res.question ?? "").trim();
    if (!feedback) throw new ApiError("ai_invalid", "empty conclusion feedback", 200);
    const next = patchSession(id, (s) => {
      const r = (s.result ?? {}) as SocraticResult;
      return { ...s, done: true, result: { ...r, covered: mergeCovered(r.covered, res.covered_indices, n), feedback } };
    });
    if (next) finishSocratic(next);
    return;
  }

  const question = String(res.question ?? "").trim();
  if (!question) throw new ApiError("ai_invalid", "empty question", 200);
  const ask = answers >= MAX_ANSWERS || (!!res.ask_for_conclusion && answers >= 2);
  patchSession(id, (s) => {
    const r = (s.result ?? {}) as SocraticResult;
    return {
      ...s,
      messages: [...s.messages, { role: "assistant", content: question, meta: { ask_for_conclusion: ask } }],
      result: {
        ...r,
        covered: mergeCovered(r.covered, res.covered_indices, n),
        concludeMode: ask || !!r.concludeMode,
        concludeByUser: ask ? false : r.concludeByUser,
      },
    };
  });
}

function finishSocratic(s: DialogSession) {
  const st = useZina.getState();
  const title = findConcept(st, s.concept_id)?.concept.title;
  award("socratic_done", XP.socraticDone, title);
  st.bump("socraticDone");
  progressQuest("socratic");
  patchResult(s.id, { xp: XP.socraticDone });
  checkBadges();
}

/* ---------------------------------------------------------------- UI pieces */

export function RuleChip({ className }: { className?: string }) {
  const t = useTranslations("dialog.socratic");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border-[1.5px] border-primary bg-primary-soft py-1 pl-1 pr-3 text-sm font-bold text-primary",
        className,
      )}
    >
      <span aria-hidden className="grid size-6 place-items-center rounded-md bg-primary font-display text-sm font-semibold text-primary-fg">
        ?
      </span>
      {t("rule")}
    </span>
  );
}

function QuestionStairsArt() {
  return (
    <div className="relative hidden h-40 w-44 shrink-0 md:block" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn(
            "absolute grid origin-bottom animate-step-in place-items-center rounded-xl border-[1.5px] font-display font-semibold",
            i === 2
              ? "border-fg bg-primary text-primary-fg shadow-[4px_4px_0_0_var(--step)]"
              : "border-primary/50 bg-primary-soft text-primary",
          )}
          style={{
            left: i * 48,
            bottom: i * 40,
            width: 52 + i * 6,
            height: 52 + i * 6,
            fontSize: 24 + i * 4,
            animationDelay: `${i * 110}ms`,
          }}
        >
          ?
        </span>
      ))}
    </div>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  const t = useTranslations("dialog.socratic");
  const points = ["introPoint1", "introPoint2", "introPoint3"] as const;
  return (
    <section className="animate-fade-up rounded-2xl border-[1.5px] border-fg bg-card p-6 shadow-[6px_6px_0_0_var(--step)] md:p-8">
      <div className="flex items-center gap-10">
        <div className="min-w-0 flex-1">
          <RuleChip />
          <h2 className="mt-5 text-2xl md:text-3xl">{t("introTitle")}</h2>
          <p className="mt-2.5 max-w-xl leading-relaxed text-fg-muted">{t("introBody")}</p>
          <ol className="mt-6 max-w-xl divide-y divide-line border-y border-line">
            {points.map((key, i) => (
              <li key={key} className="flex animate-fade-up items-baseline gap-4 py-3 text-[15px]" style={{ animationDelay: `${150 + i * 70}ms` }}>
                <span className={cn(MONO, "text-primary")}>{String(i + 1).padStart(2, "0")}</span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ol>
          <Button size="lg" className="mt-7" onClick={onStart}>
            <Play /> {t("start")}
          </Button>
        </div>
        <QuestionStairsArt />
      </div>
    </section>
  );
}

function TurnDots({ answers, concluding, done }: { answers: number; concluding: boolean; done: boolean }) {
  const t = useTranslations("dialog.socratic");
  const filled = done || concluding ? MAX_ANSWERS : Math.min(answers, MAX_ANSWERS);
  const label = done
    ? t("progressDone")
    : concluding
      ? t("progressConclude")
      : t("progress", { n: Math.min(answers + 1, MAX_ANSWERS), total: MAX_ANSWERS + 1 });
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <div
        className="flex items-end gap-1"
        role="progressbar"
        aria-label={t("progressLabel")}
        aria-valuemin={0}
        aria-valuemax={MAX_ANSWERS + 1}
        aria-valuenow={done ? MAX_ANSWERS + 1 : filled}
        aria-valuetext={label}
      >
        {Array.from({ length: MAX_ANSWERS }, (_, i) => {
          const current = !done && !concluding && i === filled;
          return (
            <span
              key={`${i}-${i < filled}`}
              className={cn(
                "w-3.5 origin-bottom rounded-t-[2px] border-[1.5px] transition-colors",
                i < filled && "animate-step-in border-fg bg-primary",
                current && "border-primary bg-primary-soft",
                !(i < filled) && !current && "border-dashed border-line-strong",
              )}
              style={{ height: 8 + i * 3 }}
            />
          );
        })}
        <span
          className={cn(
            "ml-1 grid h-7 w-7 origin-bottom place-items-center rounded-t-[4px] rounded-b-[2px] border-[1.5px] transition-colors",
            done && "animate-step-in border-fg bg-accent text-[#2b1f00]",
            concluding && !done && "animate-glow border-accent bg-accent-soft text-[#7a5600] dark:text-accent",
            !done && !concluding && "border-dashed border-line-strong text-fg-faint",
          )}
          title={t("conclusionDot")}
        >
          <Flag className="size-3.5" />
        </span>
      </div>
      <span className={cn(MONO, "text-fg-muted")}>{label}</span>
    </div>
  );
}

function FinalCard({
  session,
  conceptId,
  onRestart,
}: {
  session: DialogSession;
  conceptId: string;
  onRestart: () => void;
}) {
  const t = useTranslations("dialog.socratic");
  const r = (session.result ?? {}) as SocraticResult;
  const answers = answersOf(session.messages);
  return (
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
          <p className="mt-0.5 text-sm text-fg-muted">{t("doneBody", { n: answers })}</p>
        </div>
        {r.xp ? <XpChip amount={r.xp} /> : null}
      </div>
      {r.feedback && (
        <div className="mt-5 rounded-xl border-[1.5px] border-line-strong bg-card p-4">
          <p className={cn(MONO, "flex items-center gap-2 text-fg-faint")}>
            <LogoMark className="size-4" /> {t("feedbackTitle")}
          </p>
          <p className="mt-1.5 leading-relaxed text-fg">{r.feedback}</p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={onRestart}>
          <RotateCcw /> {t("again")}
        </Button>
        <Link href={`/app/dialog/debate/${conceptId}`} className={buttonVariants({ variant: "secondary" })}>
          {t("nextDebate")} <ArrowRight />
        </Link>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- mode */

export function SocraticMode({ course, concept, locale }: ModeProps) {
  const t = useTranslations("dialog.socratic");
  const [sessionId, setSessionId] = useState<string | null>(
    () => latestSession(useZina.getState().dialogs, concept.id, "socratic")?.id ?? null,
  );
  const session = useZina((s) => (sessionId ? s.dialogs[sessionId] : undefined));
  const [draft, setDraft] = useState("");

  const job: Job = useMemo(() => {
    if (!session || session.done) return null;
    const last = session.messages[session.messages.length - 1];
    if (last && last.role !== "user") return null;
    const id = session.id;
    return { key: `${id}:${session.messages.length}`, run: () => socraticTurn(id, concept.id, locale) };
  }, [session, concept.id, locale]);
  const { waiting, error, retry } = useAutoJob(job);

  const start = () => {
    const s = createSession({ concept_id: concept.id, course_id: course.id, kind: "socratic" });
    setDraft("");
    setSessionId(s.id);
  };

  if (!session) return <Intro onStart={start} />;

  const r = (session.result ?? {}) as SocraticResult;
  const answers = answersOf(session.messages);
  const concludedMsg = session.messages.some(isConclusion);
  const concluding = !!r.concludeMode || concludedMsg;
  const items: ChatItem[] = session.messages
    .filter((m) => m.role !== "system")
    .map((m, i) => ({
      id: String(i),
      role: m.role as "user" | "assistant",
      content: m.content,
      variant: m.role === "assistant" ? "question" : isConclusion(m) ? "conclusion" : "default",
    }));
  const canType = !session.done && !waiting && !error && session.messages.length > 0 && !concludedMsg;

  const send = () => {
    const text = draft.trim();
    if (!text || !canType) return;
    const msg: DialogMessage = concluding ? { role: "user", content: text, meta: { conclusion: true } } : { role: "user", content: text };
    patchSession(session.id, (s) => ({ ...s, messages: [...s.messages, msg] }));
    setDraft("");
  };

  const earlyConclude =
    !concluding && answers >= EARLY_CONCLUDE_AFTER ? (
      <button
        type="button"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-1 text-xs font-bold text-primary hover:underline disabled:opacity-50"
        disabled={!canType}
        onClick={() => patchResult(session.id, { concludeMode: true, concludeByUser: true })}
      >
        <Flag className="size-3.5" /> {t("readyToConclude")}
      </button>
    ) : concluding && r.concludeByUser && !concludedMsg ? (
      <button
        type="button"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-1 text-xs font-bold text-fg-muted hover:text-fg"
        onClick={() => patchResult(session.id, { concludeMode: false, concludeByUser: false })}
      >
        <Undo2 className="size-3.5" /> {t("notYet")}
      </button>
    ) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <RuleChip />
          <div className="flex-1" />
          <StartOverButton onClick={start} />
        </div>
        <TurnDots answers={answers} concluding={concluding} done={!!session.done} />
        <IdeaMeter points={concept.key_points} covered={r.covered ?? []} tone="socratic" variant="compact" className="lg:hidden" />

        <ChatThread className={CRISP_CHAT} items={items} typing={waiting} error={error} onRetry={retry} />

        {session.done ? (
          <FinalCard session={session} conceptId={concept.id} onRestart={start} />
        ) : (
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={send}
            disabled={!canType}
            autoFocus
            mode={concluding ? "conclusion" : "default"}
            placeholder={concluding ? t("concludePlaceholder") : t("placeholder")}
            sendLabel={concluding ? t("concludeSend") : undefined}
            title={
              concluding ? (
                <>
                  <Feather className="size-4" /> {t("concludeTitle")}
                  <span className="w-full text-xs font-medium text-fg-muted">{t("concludeHint")}</span>
                </>
              ) : undefined
            }
            extra={earlyConclude}
          />
        )}
      </div>

      <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
        <IdeaMeter points={concept.key_points} covered={r.covered ?? []} tone="socratic" variant="panel" />
        <div className="rounded-xl border-[1.5px] border-dashed border-line-strong bg-bg-soft p-4 text-sm text-fg-muted">
          <p className="mb-1.5 font-display text-base font-semibold text-fg">{t("whyTitle")}</p>
          {t("whyBody")}
        </div>
      </aside>
    </div>
  );
}
