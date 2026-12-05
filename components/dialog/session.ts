"use client";

import { useEffect, useRef, useState } from "react";
import { GraduationCap, MessageCircleQuestion, Scale, FlaskConical, type LucideIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useZina } from "@/lib/store";
import type { Concept, Course, DialogKind, DialogMessage, DialogSession, Locale } from "@/lib/types";
import { uid } from "@/lib/utils";

export interface ModeProps {
  course: Course;
  concept: Concept;
  locale: Locale;
}

export const DIALOG_KINDS: DialogKind[] = ["newbie", "socratic", "debate", "prompt_lab"];

export const KIND_ICON: Record<DialogKind, LucideIcon> = {
  newbie: GraduationCap,
  socratic: MessageCircleQuestion,
  debate: Scale,
  prompt_lab: FlaskConical,
};

export function isDialogKind(v: unknown): v is DialogKind {
  return typeof v === "string" && (DIALOG_KINDS as string[]).includes(v);
}

/** Latest session (by created_at) for a concept + kind (+ level). */
export function latestSession(
  dialogs: Record<string, DialogSession>,
  conceptId: string,
  kind: DialogKind,
  opts: { level?: string; unfinished?: boolean } = {},
): DialogSession | undefined {
  let best: DialogSession | undefined;
  for (const d of Object.values(dialogs)) {
    if (d.concept_id !== conceptId || d.kind !== kind) continue;
    if (opts.level !== undefined && d.level !== opts.level) continue;
    if (opts.unfinished && d.done) continue;
    if (!best || d.created_at > best.created_at) best = d;
  }
  return best;
}

export function createSession(base: {
  concept_id: string;
  course_id: string;
  kind: DialogKind;
  level?: string;
  result?: Record<string, unknown>;
}): DialogSession {
  const s: DialogSession = {
    id: uid("dlg"),
    concept_id: base.concept_id,
    course_id: base.course_id,
    kind: base.kind,
    level: base.level,
    messages: [],
    result: base.result ?? {},
    created_at: new Date().toISOString(),
    done: false,
  };
  useZina.getState().upsertDialog(s);
  return s;
}

/** Read the freshest copy of a session from the store, transform it and save it. */
export function patchSession(id: string, fn: (s: DialogSession) => DialogSession): DialogSession | undefined {
  const cur = useZina.getState().dialogs[id];
  if (!cur) return undefined;
  const next = fn(cur);
  useZina.getState().upsertDialog(next);
  return next;
}

export function patchResult(id: string, patch: Record<string, unknown>) {
  return patchSession(id, (s) => ({ ...s, result: { ...(s.result ?? {}), ...patch } }));
}

/** Messages in the shape the AI routes expect (no meta, no system lines). */
export function toApiMessages(msgs: DialogMessage[]): { role: "user" | "assistant"; content: string }[] {
  return msgs
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
}

export function userTurns(msgs: DialogMessage[]) {
  return msgs.filter((m) => m.role === "user").length;
}

export function errCode(e: unknown): string {
  if (e instanceof ApiError) return e.code;
  return "generic";
}

/** Keep only valid, unique 0-based indices < n, merged with what was already covered. */
export function mergeCovered(prev: unknown, next: unknown, n: number): number[] {
  const out = new Set<number>();
  for (const src of [prev, next]) {
    if (!Array.isArray(src)) continue;
    for (const v of src) {
      const i = Number(v);
      if (Number.isInteger(i) && i >= 0 && i < n) out.add(i);
    }
  }
  return [...out].sort((a, b) => a - b);
}

export function clamp02(v: unknown): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(2, n));
}

/* ------------------------------------------------------------------ auto job */

/**
 * A job describes the AI request the session is waiting for (if any). The key must change whenever a new
 * request is needed. Results are written straight into the store (by session id), so a reply that arrives
 * after the user navigated away is still saved.
 */
export type Job = { key: string; run: () => Promise<void> } | null;

const inflight = new Map<string, Promise<void>>();

export function useAutoJob(job: Job) {
  const [error, setError] = useState<{ key: string; code: string } | null>(null);
  const alive = useRef(true);
  const jobRef = useRef(job);
  useEffect(() => {
    jobRef.current = job;
  });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const key = job?.key ?? null;
  const blocked = !!error && error.key === key;

  useEffect(() => {
    const j = jobRef.current;
    if (!j || blocked || j.key !== key) return;
    let p = inflight.get(j.key);
    if (!p) {
      const k = j.key;
      p = j.run().finally(() => {
        inflight.delete(k);
      });
      inflight.set(k, p);
    }
    p.catch((e) => {
      if ((e as Error)?.name === "AbortError") return;
      if (alive.current) setError({ key: j.key, code: errCode(e) });
    });
  }, [key, blocked]);

  return {
    waiting: !!job && !blocked,
    error: blocked ? error!.code : null,
    retry: () => setError(null),
  };
}
