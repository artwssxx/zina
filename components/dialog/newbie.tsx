"use client";

import {
  ArrowRight, Backpack, Baby, Check, Info, Layers, Lightbulb, RotateCcw, ShieldQuestion, Target, TrendingUp,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { StepMeter } from "@/components/stairs";
import { Button, buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/misc";
import { LIFT, MONO } from "@/components/progress/visuals";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award, checkBadges, progressQuest, recomputeMastery, XP } from "@/lib/game";
import { findConcept, useZina } from "@/lib/store";
import type { DialogSession, Locale } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChatThread, Composer, type ChatItem } from "./chat";
import { IdeaMeter } from "./idea-meter";
import {
  createSession, latestSession, mergeCovered, patchResult, patchSession, toApiMessages, useAutoJob, userTurns,
  type Job, type ModeProps,
} from "./session";
import { CRISP_CHAT, StartOverButton, XpChip } from "./shared";

type Level = "kid" | "classmate" | "skeptic";

const LEVELS: { key: Level; icon: LucideIcon; steps: number }[] = [
  { key: "kid", icon: Baby, steps: 1 },
  { key: "classmate", icon: Backpack, steps: 2 },
  { key: "skeptic", icon: ShieldQuestion, steps: 3 },
];

/** The server finishes the role-play by itself after 4 learner turns. */
const MAX_TURNS = 4;

interface NewbieReply {
  reply: string;
  covered_indices: number[];
  done: boolean;
  passed: boolean;
  why: string;
}

interface NewbieResult {
  covered?: number[];
  passed?: boolean;
  why?: string;
  xp?: number;
  repeat?: boolean;
}

function asLevel(v: unknown): Level {
  return v === "classmate" || v === "skeptic" ? v : "kid";
}

/* ------------------------------------------------------------- AI + rewards */

async function newbieTurn(id: string, conceptId: string, locale: Locale) {
  const st = useZina.getState();
  const cur = st.dialogs[id];
  const found = findConcept(st, conceptId);
  if (!cur || !found) return;
  const { course, concept } = found;
  const res = await api<NewbieReply>("/api/dialog", {
    action: "turn",
    kind: "newbie",
    level: asLevel(cur.level),
    concept: conceptCtx(concept),
    material: course.source_text,
    messages: toApiMessages(cur.messages),
    locale,
  });
  const turns = userTurns(cur.messages);
  const done = turns > 0 && (!!res.done || turns >= MAX_TURNS);
  const reply = String(res.reply ?? "").trim();
  if (!reply && !done) throw new ApiError("ai_invalid", "empty reply", 200);
  const next = patchSession(id, (s) => {
    const r = (s.result ?? {}) as NewbieResult;
    const covered = mergeCovered(r.covered, res.covered_indices, concept.key_points.length);
    return {
      ...s,
      messages: reply
        ? [...s.messages, { role: "assistant", content: reply, meta: { covered_indices: res.covered_indices } }]
        : s.messages,
      done,
      result: { ...r, covered, ...(done ? { passed: !!res.passed, why: String(res.why ?? "").trim() } : {}) },
    };
  });
  if (next?.done) finishNewbie(next, conceptId);
}

function finishNewbie(s: DialogSession, conceptId: string) {
  const st = useZina.getState();
  const r = (s.result ?? {}) as NewbieResult;
  if (r.passed) {
    // XP and badge counters count once per concept + listener level (no farming the same explanation).
    const repeat = Object.values(st.dialogs).some(
      (d) =>
        d.id !== s.id &&
        d.kind === "newbie" &&
        d.concept_id === s.concept_id &&
        d.level === s.level &&
        (d.result as NewbieResult | undefined)?.passed === true,
    );
    progressQuest("explain_newbie");
    st.setMastery(conceptId, { course_id: s.course_id, newbie_bonus: true });
    const found = findConcept(useZina.getState(), conceptId);
    if (found) recomputeMastery(found.course, found.concept);
    if (!repeat) {
      award("newbie_passed", XP.newbiePassed, found?.concept.title);
      st.bump("newbiePassed");
      if (s.level === "kid") st.bump("newbieKidPassed");
      patchResult(s.id, { xp: XP.newbiePassed });
    } else {
      patchResult(s.id, { repeat: true });
    }
  }
  checkBadges();
}

/* ---------------------------------------------------------------- UI pieces */

type LevelStatus = "passed" | "progress" | "tried" | null;

function LevelPicker({ statuses, onPick }: { statuses: Record<Level, LevelStatus>; onPick: (l: Level) => void }) {
  const t = useTranslations("dialog.newbie");
  return (
    <section className="space-y-6" aria-labelledby="newbie-pick">
      <div className="max-w-2xl">
        <h2 id="newbie-pick" className="text-2xl">
          {t("pickTitle")}
        </h2>
        <p className="mt-1.5 text-fg-muted">{t("pickBody")}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {LEVELS.map(({ key, icon: Icon, steps }, i) => {
          const status = statuses[key];
          return (
            <div key={key} className="animate-fade-up" style={{ animationDelay: `${i * 70}ms` }}>
            <button
              type="button"
              onClick={() => onPick(key)}
              className={cn(LIFT, "group flex h-full min-h-[236px] w-full flex-col rounded-2xl bg-card p-5 text-left")}
            >
              <div className="flex items-end justify-between gap-3">
                <span className={cn(MONO, "text-fg-faint")}>{String(i + 1).padStart(2, "0")}</span>
                <span className="flex items-end gap-2">
                  <span className={cn(MONO, "text-fg-faint")}>{t("difficulty")}</span>
                  <StepMeter steps={steps} size={28} />
                </span>
              </div>
              <h3 className="mt-5 flex items-center gap-2 font-display text-lg font-semibold leading-tight">
                <Icon className="size-5 shrink-0 text-primary" />
                {t(`levels.${key}.name`)}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{t(`levels.${key}.desc`)}</p>
              <p className="mt-auto flex items-start gap-1.5 pt-4 text-xs font-semibold text-fg">
                <Target className="mt-px size-3.5 shrink-0 text-primary" />
                {t(`levels.${key}.need`)}
              </p>
              <div className="mt-4 flex min-h-6 items-center justify-between gap-2 border-t-[1.5px] border-dashed border-line-strong pt-3">
                <span>
                  {status === "passed" && (
                    <Chip tone="accent">
                      <Check /> {t("statusPassed")}
                    </Chip>
                  )}
                  {status === "progress" && <Chip tone="info">{t("statusProgress")}</Chip>}
                  {status === "tried" && <Chip>{t("statusTried")}</Chip>}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-primary">
                  {t(status === "progress" ? "continue" : "start")}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
            </div>
          );
        })}
      </div>
      <p className="flex items-start gap-2 text-sm text-fg-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-info" />
        {t("howItWorks", { n: MAX_TURNS })}
      </p>
    </section>
  );
}

function TurnPips({ used, total }: { used: number; total: number }) {
  return (
    <span className="flex items-end gap-1" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={`${i}-${i < used}`}
          className={cn(
            "w-3.5 origin-bottom rounded-t-[2px]",
            i < used ? "animate-step-in border-[1.5px] border-fg bg-primary" : "border-[1.5px] border-dashed border-line-strong",
          )}
          style={{ height: 7 + i * 3 }}
        />
      ))}
    </span>
  );
}

function ResultCard({
  session,
  total,
  courseId,
  onRetry,
  onOtherLevel,
}: {
  session: DialogSession;
  total: number;
  courseId: string;
  onRetry: () => void;
  onOtherLevel: () => void;
}) {
  const t = useTranslations("dialog.newbie");
  const td = useTranslations("dialog");
  const r = (session.result ?? {}) as NewbieResult;
  const passed = !!r.passed;
  const n = r.covered?.length ?? 0;
  return (
    <section
      className={cn(
        "animate-fade-up rounded-2xl border-[1.5px] p-5 md:p-6",
        passed ? "border-fg bg-accent-soft shadow-[6px_6px_0_0_var(--step)]" : "border-line-strong bg-bg-soft",
      )}
      aria-live="polite"
    >
      <div className="flex items-start gap-4">
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-lg border-[1.5px]",
            passed
              ? "animate-step-in border-fg bg-accent text-[#2b1f00] shadow-[3px_3px_0_0_var(--step)]"
              : "border-line-strong bg-card text-primary",
          )}
        >
          {passed ? <Check className="size-6" strokeWidth={3} /> : <Lightbulb className="size-6" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl leading-tight">{passed ? t("passedTitle") : t("failedTitle")}</h2>
          {total > 0 && <p className={cn(MONO, "mt-1.5 text-fg-muted")}>{t("ideasSummary", { n, total })}</p>}
        </div>
        {r.xp ? <XpChip amount={r.xp} /> : null}
      </div>
      {r.why && (
        <div className="mt-5 rounded-xl border-[1.5px] border-line-strong bg-card p-4">
          <p className={cn(MONO, "text-fg-faint")}>{t("whyLabel")}</p>
          <p className="mt-1 leading-relaxed text-fg">{r.why}</p>
        </div>
      )}
      {passed && (
        <p className="mt-3 flex items-center gap-2 text-sm text-fg-muted">
          <TrendingUp className="size-4 shrink-0 text-primary" /> {t("masteryBonus")}
        </p>
      )}
      {r.repeat && <p className="mt-2 text-sm text-fg-muted">{t("repeat")}</p>}
      {!passed && <p className="mt-3 text-sm text-fg-muted">{t("failedNext")}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        {!passed && (
          <Button onClick={onRetry}>
            <RotateCcw /> {t("tryAgain")}
          </Button>
        )}
        <Button variant={passed ? "primary" : "outline"} onClick={onOtherLevel}>
          <Layers /> {t("tryAnother")}
        </Button>
        <Link href={`/app/course/${courseId}`} className={buttonVariants({ variant: "ghost" })}>
          {td("backToCourse")}
        </Link>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- mode */

export function NewbieMode({ course, concept, locale }: ModeProps) {
  const t = useTranslations("dialog.newbie");
  const dialogs = useZina((s) => s.dialogs);
  const [sessionId, setSessionId] = useState<string | null>(
    () => latestSession(useZina.getState().dialogs, concept.id, "newbie")?.id ?? null,
  );
  const session = sessionId ? dialogs[sessionId] : undefined;
  const [draft, setDraft] = useState("");

  const job: Job = useMemo(() => {
    if (!session || session.done) return null;
    const last = session.messages[session.messages.length - 1];
    if (last && last.role !== "user") return null;
    const id = session.id;
    return { key: `${id}:${session.messages.length}`, run: () => newbieTurn(id, concept.id, locale) };
  }, [session, concept.id, locale]);
  const { waiting, error, retry } = useAutoJob(job);

  const statuses = useMemo(() => {
    const out: Record<Level, LevelStatus> = { kid: null, classmate: null, skeptic: null };
    for (const d of Object.values(dialogs)) {
      if (d.kind !== "newbie" || d.concept_id !== concept.id) continue;
      const l = asLevel(d.level);
      const passed = (d.result as NewbieResult | undefined)?.passed === true;
      if (passed) out[l] = "passed";
      else if (!d.done && userTurns(d.messages) > 0 && out[l] !== "passed") out[l] = "progress";
      else if (d.done && !out[l]) out[l] = "tried";
    }
    return out;
  }, [dialogs, concept.id]);

  const start = (level: Level, fresh = false) => {
    const existing = fresh
      ? undefined
      : latestSession(useZina.getState().dialogs, concept.id, "newbie", { level, unfinished: true });
    const s = existing ?? createSession({ concept_id: concept.id, course_id: course.id, kind: "newbie", level });
    setDraft("");
    setSessionId(s.id);
  };

  if (!session) return <LevelPicker statuses={statuses} onPick={(l) => start(l)} />;

  const level = asLevel(session.level);
  const LevelIcon = LEVELS.find((l) => l.key === level)?.icon ?? Baby;
  const r = (session.result ?? {}) as NewbieResult;
  const covered = r.covered ?? [];
  const turns = userTurns(session.messages);
  const items: ChatItem[] = session.messages
    .filter((m) => m.role !== "system")
    .map((m, i) => ({ id: String(i), role: m.role as "user" | "assistant", content: m.content }));
  const canType = !session.done && !waiting && !error && session.messages.length > 0;

  const send = () => {
    const text = draft.trim();
    if (!text || !canType) return;
    patchSession(session.id, (s) => ({ ...s, messages: [...s.messages, { role: "user", content: text }] }));
    setDraft("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="primary" className="py-1 text-sm">
            <LevelIcon /> {t(`levels.${level}.name`)}
          </Chip>
          <div className="flex-1" />
          <Button variant="ghost" size="sm" onClick={() => setSessionId(null)}>
            <Layers /> {t("changeLevel")}
          </Button>
          <StartOverButton onClick={() => start(level, true)} />
        </div>

        <div className="rounded-xl border-[1.5px] border-dashed border-line-strong bg-bg-soft px-4 py-3 text-sm text-fg-muted">
          <span className="font-semibold text-fg">{t("roleTitle")}</span> {t(`levels.${level}.role`)}
        </div>

        <IdeaMeter points={concept.key_points} covered={covered} variant="compact" className="lg:hidden" />

        <ChatThread className={CRISP_CHAT} items={items} typing={waiting} error={error} onRetry={retry} />

        {session.done ? (
          <ResultCard
            session={session}
            total={concept.key_points.length}
            courseId={course.id}
            onRetry={() => start(level, true)}
            onOtherLevel={() => setSessionId(null)}
          />
        ) : (
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={send}
            disabled={!canType}
            placeholder={t(`levels.${level}.placeholder`)}
            autoFocus
            title={
              <>
                <TurnPips used={turns} total={MAX_TURNS} />
                <span>
                  {turns + 1 >= MAX_TURNS
                    ? t("lastTurn")
                    : t("turn", { n: Math.min(turns + 1, MAX_TURNS), total: MAX_TURNS })}
                </span>
              </>
            }
          />
        )}
      </div>

      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <IdeaMeter points={concept.key_points} covered={covered} variant="panel" />
      </aside>
    </div>
  );
}
