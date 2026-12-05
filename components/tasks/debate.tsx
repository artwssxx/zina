"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Check, MessageSquare, Scale, Send, Swords } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote, Chip, Progress } from "@/components/ui/misc";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type Msg = { role: "user" | "assistant"; content: string };
type Steelman = { text: string; signature: number; fair?: boolean; missing?: string; tries?: number };
/** `turns` mirrors the learner's messages — lib/text.ts answerToText("debate") reads it. */
type A = { messages: Msg[]; steelman?: Steelman; turns?: string[] };

const TURNS = 3;
const STEEL_TRIES = 2;

function codeOf(e: unknown) {
  return e instanceof ApiError ? e.code : "generic";
}

function ZinaBubble({ children, typing }: { children?: string; typing?: boolean }) {
  const t = useTranslations("types");
  return (
    <div className="flex items-end gap-2 pr-6 sm:pr-14">
      <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-card shadow-soft" aria-hidden>
        <LogoMark className="size-5" />
      </span>
      <div className="min-w-0 rounded-2xl rounded-bl-md border border-line bg-bg-soft px-4 py-2.5 text-[15px]">
        <p className="sr-only">{t("debate.zina")}:</p>
        {typing ? (
          <span className="flex h-6 items-center gap-1" aria-label={t("debate.typing")}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-pulse rounded-full bg-fg-faint" style={{ animationDelay: `${i * 160}ms` }} />
            ))}
          </span>
        ) : (
          <Markdown className="text-[15px] [&_p]:leading-relaxed">{children ?? ""}</Markdown>
        )}
      </div>
    </div>
  );
}

function UserBubble({ children, n }: { children: string; n: number }) {
  const t = useTranslations("types");
  return (
    <div className="flex justify-end pl-8 sm:pl-16">
      <div className="min-w-0 rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-primary-fg shadow-soft">
        <p className="mb-0.5 text-[11px] font-bold uppercase tracking-wide opacity-75">{t("debate.yourTurnN", { n, total: TURNS })}</p>
        <p className="whitespace-pre-wrap break-words">{children}</p>
      </div>
    </div>
  );
}

function View({ task, value, onChange, disabled, concept, material }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const locale = useLocale();
  const rid = useId();
  const topic = String(task.payload.topic ?? "");
  const position = String(task.payload.ai_position ?? "");
  const opening = String(task.payload.opening ?? "").trim() || position;

  const v: A = { messages: [], ...(value ?? {}) };
  const latest = useRef(v);
  useEffect(() => {
    latest.current = { messages: [], ...(value ?? {}) };
  }, [value]);

  const started = v.messages.length > 0;
  const userTurns = v.messages.filter((m) => m.role === "user").length;
  const finished = userTurns >= TURNS;
  const last = v.messages[v.messages.length - 1];
  const needsReply = started && !finished && last?.role === "user";

  const [restatement, setRestatement] = useState(v.steelman?.text ?? "");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"steelman" | "reply" | null>(null);
  const [error, setError] = useState<{ code: string; retry: () => void } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (started) endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [v.messages.length, busy, started]);

  const emit = (patch: Partial<A>) => {
    const next: A = { ...latest.current, ...patch };
    next.turns = next.messages.filter((m) => m.role === "user").map((m) => m.content);
    latest.current = next;
    onChange(next);
  };

  /* ---------------- step 0: steelman ---------------- */
  const steel = v.steelman;
  const tries = steel?.tries ?? 0;
  const canProceed = !!steel && (!!steel.fair || tries >= STEEL_TRIES);

  const checkSteelman = async () => {
    const text = restatement.trim();
    if (!text || busy) return;
    setBusy("steelman");
    setError(null);
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const r = await api<{ signature: number; missing: string; fair: boolean }>(
        "/api/dialog",
        { action: "steelman", claim: position, opening, restatement: text, concept, locale },
        { signal: ctrl.signal },
      );
      const signature = Math.max(0, Math.min(100, Math.round(Number(r.signature) || 0)));
      emit({ steelman: { text, signature, fair: !!r.fair || signature >= 70, missing: r.missing, tries: (latest.current.steelman?.tries ?? 0) + 1 } });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError({ code: codeOf(e), retry: checkSteelman });
    } finally {
      if (abort.current === ctrl) setBusy(null);
    }
  };

  const startDebate = () => emit({ messages: [{ role: "assistant", content: opening }] });

  /* ---------------- debate turns ---------------- */
  const fetchReply = async (msgs: Msg[]) => {
    setBusy("reply");
    setError(null);
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const r = await api<{ reply: string }>(
        "/api/dialog",
        { action: "turn", kind: "debate", claim: position, concept, material, messages: msgs, locale },
        { signal: ctrl.signal },
      );
      const reply = String(r.reply ?? "").trim();
      if (!reply) throw new ApiError("ai_invalid", "empty reply", 502);
      emit({ messages: [...msgs, { role: "assistant", content: reply }] });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError({ code: codeOf(e), retry: () => fetchReply(msgs) });
    } finally {
      if (abort.current === ctrl) setBusy(null);
    }
  };

  const send = () => {
    const text = draft.trim();
    if (!text || busy || finished || needsReply) return;
    const msgs: Msg[] = [...latest.current.messages, { role: "user", content: text }];
    emit({ messages: msgs });
    setDraft("");
    if (msgs.filter((m) => m.role === "user").length < TURNS) void fetchReply(msgs);
  };

  const chat: Msg[] = started ? v.messages : [{ role: "assistant", content: opening }];
  let userN = 0;

  return (
    <div className="space-y-4">
      {/* position */}
      <div className="rounded-2xl border border-line bg-card p-4 shadow-soft">
        {topic && <p className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-faint">{topic}</p>}
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <Swords className="size-4.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-fg-muted">{t("debate.zinaDefends")}</p>
            <p className="text-[15px] font-bold leading-snug">{position}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-fg-muted">{t("debate.yourSide")}</p>
      </div>

      {/* progress rail: steelman + 3 turns */}
      <ol className="flex items-center gap-1.5" aria-label={t("debate.progressLabel")}>
        {[0, 1, 2, 3].map((i) => {
          const done = i === 0 ? started : userTurns >= i;
          const active = i === 0 ? !started : started && userTurns === i - 1;
          return (
            <li key={i} className="flex flex-1 flex-col gap-1">
              <span
                className={cn(
                  "h-1.5 rounded-full transition-colors duration-500",
                  done ? "bg-accent" : active ? "bg-primary" : "bg-bg-sunk",
                )}
              />
              <span className={cn("text-[11px] font-semibold", active ? "text-primary" : done ? "text-fg-muted" : "text-fg-faint")}>
                {i === 0 ? t("debate.stepSteelman") : t("debate.stepTurn", { n: i })}
              </span>
            </li>
          );
        })}
      </ol>

      {/* chat */}
      <div className="space-y-3" aria-live="polite">
        {chat.map((m, i) =>
          m.role === "assistant" ? (
            <ZinaBubble key={i}>{m.content}</ZinaBubble>
          ) : (
            <UserBubble key={i} n={++userN}>
              {m.content}
            </UserBubble>
          ),
        )}
        {busy === "reply" && <ZinaBubble typing />}
        <div ref={endRef} />
      </div>

      {/* step 0 — steelman */}
      {!started && (
        <div className="rounded-2xl border border-primary/30 bg-card p-4 shadow-soft">
          <div className="mb-1 flex items-center gap-2">
            <Scale className="size-4 text-primary" aria-hidden />
            <label htmlFor={rid} className="text-sm font-bold">
              {t("debate.steelmanTitle")}
            </label>
          </div>
          <p className="mb-3 text-xs text-fg-muted">{t("debate.steelmanHint")}</p>
          <Textarea
            id={rid}
            rows={3}
            value={restatement}
            disabled={disabled || busy === "steelman"}
            placeholder={t("debate.steelmanPlaceholder")}
            onChange={(e) => setRestatement(e.target.value)}
          />

          {steel && (
            <div className="mt-3 animate-fade-up rounded-xl border border-line bg-bg-soft p-3.5" aria-live="polite">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{t("debate.wouldSign")}</p>
                <span className={cn("text-lg font-extrabold tabular-nums", steel.fair ? "text-fg" : "text-fg-muted")}>{steel.signature}%</span>
              </div>
              <Progress value={steel.signature / 100} tone={steel.fair ? "accent" : "primary"} />
              {steel.fair ? (
                <p className="mt-2.5 flex items-start gap-1.5 text-sm text-fg">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {t("debate.fair")}
                </p>
              ) : (
                steel.missing && (
                  <p className="mt-2.5 text-sm text-fg-muted">
                    <span className="font-semibold text-fg">{t("debate.missing")}: </span>
                    {steel.missing}
                  </p>
                )
              )}
            </div>
          )}

          {error && busy === null && <AiErrorNote code={error.code} onRetry={error.retry} className="mt-3" />}

          {!disabled && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {canProceed ? (
                <>
                  <Button onClick={startDebate}>
                    {steel?.fair ? t("debate.start") : t("debate.continueAnyway")} <ArrowRight />
                  </Button>
                  {!steel?.fair && (
                    <Button variant="ghost" onClick={checkSteelman} disabled={!restatement.trim()} loading={busy === "steelman"}>
                      {t("debate.tryAgain")}
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  variant={steel ? "outline" : "primary"}
                  onClick={checkSteelman}
                  disabled={restatement.trim().length < 15}
                  loading={busy === "steelman"}
                >
                  <Scale /> {steel ? t("debate.tryAgain") : t("debate.checkSteelman")}
                </Button>
              )}
              {steel && !steel.fair && tries < STEEL_TRIES && (
                <span className="text-xs text-fg-faint">{t("debate.tries", { n: tries, max: STEEL_TRIES })}</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* debate composer */}
      {started && (
        <>
          {steel && (
            <p className="flex items-center gap-1.5 text-xs text-fg-faint">
              <Scale className="size-3.5" aria-hidden />
              {t("debate.steelmanDone", { n: steel.signature })}
            </p>
          )}
          {error && busy === null && <AiErrorNote code={error.code} onRetry={error.retry} />}
          {needsReply && !busy && !error && !disabled && (
            <Button variant="outline" onClick={() => fetchReply(v.messages)}>
              <MessageSquare /> {t("debate.getReply")}
            </Button>
          )}
          {finished ? (
            <div className="flex animate-fade-up items-start gap-3 rounded-2xl border border-accent/50 bg-accent-soft/60 p-4">
              <Check className="mt-0.5 size-5 shrink-0 text-fg" aria-hidden />
              <div>
                <p className="text-sm font-bold">{t("debate.finishedTitle")}</p>
                <p className="text-sm text-fg-muted">{t("debate.finishedBody")}</p>
              </div>
            </div>
          ) : (
            !disabled && (
              <div className="rounded-2xl border border-line-strong bg-card p-2 shadow-soft focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15">
                <label htmlFor={`${rid}-msg`} className="sr-only">
                  {t("debate.composerLabel", { n: userTurns + 1, total: TURNS })}
                </label>
                <Textarea
                  id={`${rid}-msg`}
                  rows={3}
                  value={draft}
                  disabled={!!busy || needsReply}
                  placeholder={t(userTurns === 0 ? "debate.placeholderFirst" : "debate.placeholder")}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  className="min-h-20 border-0 bg-transparent px-2 py-1.5 focus:ring-0"
                />
                <div className="flex items-center justify-between gap-2 px-1 pt-1">
                  <span className="text-xs text-fg-faint">{t("debate.turnOf", { n: userTurns + 1, total: TURNS })}</span>
                  <Button size="md" onClick={send} disabled={draft.trim().length < 3 || !!busy || needsReply}>
                    <Send /> {t("debate.send")}
                  </Button>
                </div>
              </div>
            )
          )}
        </>
      )}
      {!started && disabled && steel && (
        <Chip tone="neutral">
          <Scale /> {t("debate.steelmanDone", { n: steel.signature })}
        </Chip>
      )}
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => (v?.messages ?? []).filter((m) => m.role === "user").length >= TURNS,
};
export default mod;
