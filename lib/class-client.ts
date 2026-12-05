"use client";

import { ApiError } from "./api";
import { conceptSteps, useZina, type ClassLink, type ZinaState } from "./store";
import type { Concept, Course, RubricScores, XpEvent } from "./types";
import { uid, weekKey } from "./utils";
import {
  RUBRIC_KEYS,
  type ConceptProgress,
  type JoinResponse,
  type LeaderboardResponse,
  type MemberProgress,
  type OverviewResponse,
  type PublicClassMeta,
  type ClassCourseSummary,
} from "@/app/api/class/_lib/types";

export type {
  ConceptProgress,
  JoinResponse,
  LeaderboardResponse,
  MemberProgress,
  OverviewResponse,
  PublicClassMeta,
  ClassCourseSummary,
};

/* ---------------------------------------------------------------- fetch */

export async function shareRequest<T>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        "x-zina-user": useZina.getState().profile.id,
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch (e) {
    throw new ApiError("network", (e as Error).message, 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(d.error ?? "server_error", d.message ?? res.statusText, res.status);
  }
  return data as T;
}

export function errorCode(e: unknown): string {
  return e instanceof ApiError ? e.code : "server_error";
}

const enc = encodeURIComponent;

export const classApi = {
  create: (name: string, teacherName: string) =>
    shareRequest<{ code: string; teacherKey: string; meta: PublicClassMeta }>("POST", "/api/class", {
      name,
      teacher_name: teacherName,
    }),
  join: (code: string) => shareRequest<JoinResponse>("POST", "/api/class/join", { code }),
  addCourse: (code: string, key: string, course: Course) =>
    shareRequest<{ meta: PublicClassMeta; course: ClassCourseSummary }>(
      "POST",
      `/api/class/${enc(code)}/courses`,
      { course },
      { "x-teacher-key": key },
    ),
  removeCourse: (code: string, key: string, courseId: string) =>
    shareRequest<{ meta: PublicClassMeta }>("DELETE", `/api/class/${enc(code)}/courses?id=${enc(courseId)}`, undefined, {
      "x-teacher-key": key,
    }),
  setLeaderboard: (code: string, key: string, enabled: boolean) =>
    shareRequest<{ meta: PublicClassMeta }>("POST", `/api/class/${enc(code)}/leaderboard`, { enabled }, { "x-teacher-key": key }),
  overview: (code: string, key: string) =>
    shareRequest<OverviewResponse>("GET", `/api/class/${enc(code)}/overview`, undefined, { "x-teacher-key": key }),
  leaderboard: (code: string, memberId: string) =>
    shareRequest<LeaderboardResponse>("GET", `/api/class/${enc(code)}/leaderboard?member=${enc(memberId)}`),
  pushProgress: (code: string, p: Omit<MemberProgress, "updated_at">) =>
    shareRequest<{ ok: boolean; updated_at: string }>("POST", `/api/class/${enc(code)}/progress`, p),
  course: (code: string, courseId: string) =>
    shareRequest<Course>("GET", `/api/class/${enc(code)}/courses/${enc(courseId)}`),
};

/* ------------------------------------------------------------ class code */

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Uppercases and drops separators/spaces; keeps at most 6 characters. */
export function normalizeCodeInput(v: string): string {
  return v
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

export function isValidCode(v: string): boolean {
  return v.length === 6 && [...v].every((ch) => CODE_ALPHABET.includes(ch));
}

/* -------------------------------------------------------- weekly XP */

/** XP kinds that count as independent work for the class leaderboard. */
export const INDEPENDENT_XP_KINDS = [
  "task_solved",
  "rubric_max",
  "explanation_ok",
  "newbie_passed",
  "socratic_done",
  "debate_good",
  "prompt_improved",
  "review",
] as const;

export function weeklyIndependentXp(events: XpEvent[], now = new Date()): number {
  const wk = weekKey(now);
  return events
    .filter((e) => (INDEPENDENT_XP_KINDS as readonly string[]).includes(e.kind) && weekKey(new Date(e.at)) === wk)
    .reduce((n, e) => n + (e.amount > 0 ? e.amount : 0), 0);
}

/* ------------------------------------------------------ progress summary */

type ProgressState = Pick<ZinaState, "courses" | "attempts" | "notes" | "xpEvents" | "profile">;

function localConcepts(state: Pick<ZinaState, "courses">): Map<string, Concept> {
  const map = new Map<string, Concept>();
  for (const c of Object.values(state.courses)) for (const k of c.concepts) if (!map.has(k.id)) map.set(k.id, k);
  return map;
}

function conceptProgress(state: ProgressState, concept: Concept): ConceptProgress | null {
  const attempts = concept.tasks.map((t) => state.attempts[t.id]).filter(Boolean);
  const steps = conceptSteps(state, concept);
  const notes = state.notes[concept.id];
  if (!attempts.length && steps === 0 && !notes) return null;

  const known = new Set(concept.misconceptions.map((m) => m.id));
  const mis = new Set<string>();
  const sums: Record<string, { total: number; n: number }> = {};
  let hints = 0;
  let fails = 0;
  for (const a of attempts) {
    hints += a.hints_used ?? 0;
    fails += a.fails ?? 0;
    for (const id of [a.last_misconception, a.last_result?.misconception_id, ...(a.explanations ?? []).map((x) => x.misconception)]) {
      if (id && known.has(id)) mis.add(id);
    }
    const r: Partial<RubricScores> | undefined = a.rubric_scores ?? a.last_result?.rubric_scores;
    if (r) {
      for (const k of RUBRIC_KEYS) {
        const v = r[k];
        if (typeof v !== "number") continue;
        sums[k] = { total: (sums[k]?.total ?? 0) + v, n: (sums[k]?.n ?? 0) + 1 };
      }
    }
  }
  const weak = Object.entries(sums)
    .map(([k, s]) => ({ k, avg: s.total / s.n }))
    .filter((x) => x.avg <= 1)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 3)
    .map((x) => x.k);

  return { steps, hints_used_total: hints, fails, misconception_ids: [...mis].slice(0, 10), weak_criteria: weak };
}

/** Summary a student pushes to a class: no answers, only progress signals for the class concepts. */
export function computeProgress(
  state: ProgressState,
  conceptIds: string[],
  optIn: boolean,
): Omit<MemberProgress, "updated_at"> {
  const local = localConcepts(state);
  const concepts: Record<string, ConceptProgress> = {};
  for (const id of conceptIds) {
    const k = local.get(id);
    if (!k) continue;
    const p = conceptProgress(state, k);
    if (p) concepts[id] = p;
  }
  return {
    member_id: state.profile.id,
    name: state.profile.name.trim() || "—",
    leaderboard_opt_in: optIn,
    week: weekKey(),
    xp_week: weeklyIndependentXp(state.xpEvents),
    concepts,
  };
}

/** Computes this learner's summary for a class and pushes it. Returns the join info used. */
export async function syncClass(link: ClassLink, info?: JoinResponse): Promise<JoinResponse> {
  const data = info ?? (await classApi.join(link.code));
  const ids = data.courses.flatMap((c) => c.concept_ids);
  const summary = computeProgress(useZina.getState(), ids, link.leaderboardOptIn);
  await classApi.pushProgress(link.code, summary);
  return data;
}

/* ------------------------------------------------------ local copies */

/** A class course already copied locally? (concept ids are kept on copy, so they identify the copy.) */
export function findLocalCopy(courses: Record<string, Course>, src: { id: string; concept_ids: string[] }): string | null {
  if (courses[src.id]) return src.id;
  const first = src.concept_ids[0];
  if (!first) return null;
  for (const c of Object.values(courses)) if (c.concepts.some((k) => k.id === first)) return c.id;
  return null;
}

/**
 * Copies a shared course into the local store under a NEW course id. Concept and task ids are kept, so sealed task
 * secrets (AAD = task id) still verify on the server.
 */
export function copyCourseLocally(src: Course, origin: "class" | "library", extra: Partial<Course> = {}): string {
  const id = uid("course");
  const course: Course = {
    ...src,
    id,
    origin,
    visibility: origin === "class" ? "class" : "private",
    created_at: new Date().toISOString(),
    concepts: src.concepts.map((c) => ({
      ...c,
      status: c.tasks?.length ? "ready" : c.status === "building" ? "pending" : c.status,
    })),
    ...extra,
  };
  useZina.getState().upsertCourse(course);
  return id;
}

export function upsertClassLink(link: ClassLink) {
  useZina.getState().setClasses((list) => [link, ...list.filter((l) => !(l.code === link.code && l.role === link.role))]);
}

export function patchClassLink(code: string, role: ClassLink["role"], patch: Partial<ClassLink>) {
  useZina.getState().setClasses((list) => list.map((l) => (l.code === code && l.role === role ? { ...l, ...patch } : l)));
}

export function removeClassLink(code: string, role: ClassLink["role"]) {
  useZina.getState().setClasses((list) => list.filter((l) => !(l.code === code && l.role === role)));
}

let lastAutoSync = 0;

/**
 * Pushes this learner's progress to every class they joined (student role). Throttled to once a minute; errors are
 * swallowed (the class page shows them). Safe to call after a task is solved.
 */
export async function syncAllClasses(opts: { force?: boolean } = {}): Promise<void> {
  const now = Date.now();
  if (!opts.force && now - lastAutoSync < 60_000) return;
  lastAutoSync = now;
  const links = useZina.getState().classes.filter((c) => c.role === "student");
  await Promise.all(links.map((l) => syncClass(l).catch(() => undefined)));
}
