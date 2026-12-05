"use client";

import { conceptSteps } from "@/lib/store";
import { isDue } from "@/lib/game";
import type {
  Attempt,
  CalibrationEntry,
  Concept,
  ConceptNotes,
  Course,
  Mastery,
  Profile,
  RubricScores,
  XpEvent,
} from "@/lib/types";
import { shuffle, todayKey, weekKey } from "@/lib/utils";

type Courses = Record<string, Course>;
type Attempts = Record<string, Attempt>;
type Notes = Record<string, ConceptNotes>;
type MasteryMap = Record<string, Mastery>;

/* --------------------------------------------------------------- streak */

/** Freezes left this week (the store only refills them on the next activity). */
export function freezesLeft(p: Profile): number {
  return p.freeze_week !== weekKey() ? 1 : Math.max(0, p.streak_freezes);
}

/* --------------------------------------------------------------- courses */

export function orderedConcepts(course: Course): Concept[] {
  return [...course.concepts].sort((a, b) => a.order - b.order);
}

export function stepsOf(attempts: Attempts, notes: Notes, concept: Concept): number {
  return conceptSteps({ attempts, notes }, concept);
}

export interface NextStep {
  concept: Concept;
  steps: number;
  /** 0-based index of the first unsolved task, -1 when the concept has no unsolved tasks */
  taskIndex: number;
  taskTotal: number;
}

/** First concept (bottom-up) that is not fully climbed yet. */
export function nextStep(course: Course, attempts: Attempts, notes: Notes): NextStep | null {
  for (const c of orderedConcepts(course)) {
    if (c.status === "error") continue;
    const steps = stepsOf(attempts, notes, c);
    if (steps < 3) {
      const taskIndex = c.tasks.findIndex((t) => {
        const a = attempts[t.id];
        return !a || a.status === "in_progress";
      });
      return { concept: c, steps, taskIndex, taskTotal: c.tasks.length };
    }
  }
  return null;
}

export function isBuilding(course: Course): boolean {
  return course.concepts.some((c) => c.status === "pending" || c.status === "building");
}

/* ---------------------------------------------------------------- review */

export interface ReviewItem {
  course: Course;
  concept: Concept;
  mastery?: Mastery;
}

function locate(courses: Courses, conceptId: string, courseId?: string): { course: Course; concept: Concept } | null {
  const direct = courseId ? courses[courseId] : undefined;
  const hit = direct?.concepts.find((c) => c.id === conceptId);
  if (direct && hit) return { course: direct, concept: hit };
  for (const course of Object.values(courses)) {
    const concept = course.concepts.find((c) => c.id === conceptId);
    if (concept) return { course, concept };
  }
  return null;
}

export function dueItems(courses: Courses, mastery: MasteryMap): ReviewItem[] {
  const out: ReviewItem[] = [];
  for (const m of Object.values(mastery)) {
    if (!isDue(m.due_at)) continue;
    const found = locate(courses, m.concept_id, m.course_id);
    if (found) out.push({ ...found, mastery: m });
  }
  return out;
}

/** Every concept of every course (for "practice anyway"). */
export function allItems(courses: Courses, courseOrder: string[], mastery: MasteryMap): ReviewItem[] {
  const out: ReviewItem[] = [];
  for (const id of courseOrder) {
    const course = courses[id];
    if (!course) continue;
    for (const concept of orderedConcepts(course)) {
      if (concept.status === "error") continue;
      out.push({ course, concept, mastery: mastery[concept.id] });
    }
  }
  return out;
}

function seedOf(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/**
 * Interleaving: concepts are mixed across courses (round-robin) and never come in staircase order
 * inside a course, so the learner has to recognise WHICH idea is asked, not just recall the next one.
 */
export function interleave(items: ReviewItem[], seed = todayKey()): ReviewItem[] {
  const groups = new Map<string, ReviewItem[]>();
  for (const it of items) {
    const g = groups.get(it.course.id) ?? [];
    g.push(it);
    groups.set(it.course.id, g);
  }
  const lists = [...groups.entries()]
    .map(([id, g]) => shuffle(g, seedOf(seed + id)))
    .sort((a, b) => b.length - a.length);
  const out: ReviewItem[] = [];
  let added = true;
  for (let i = 0; added; i++) {
    added = false;
    for (const l of lists) {
      if (l[i]) {
        out.push(l[i]);
        added = true;
      }
    }
  }
  return out;
}

export function nextDueDate(mastery: MasteryMap): Date | null {
  let best: number | null = null;
  const now = Date.now();
  for (const m of Object.values(mastery)) {
    const t = new Date(m.due_at).getTime();
    if (!Number.isFinite(t) || t <= now) continue;
    if (best === null || t < best) best = t;
  }
  return best === null ? null : new Date(best);
}

/** Pairs a learner has already matched correctly (solved match tasks) — honest word cards, never the sealed key. */
export function wordPairs(concept: Concept, attempts: Attempts): { left: string; right: string }[] {
  const out: { left: string; right: string }[] = [];
  for (const task of concept.tasks) {
    if (task.type !== "match") continue;
    const a = attempts[task.id];
    if (!a || a.status === "in_progress") continue;
    const left: unknown = task.payload?.left;
    const right: unknown = task.payload?.right;
    const map: unknown = a.last_answer?.map;
    if (!Array.isArray(left) || !Array.isArray(right) || !Array.isArray(map)) continue;
    left.forEach((l, i) => {
      const r = right[map[i] as number];
      if (typeof l === "string" && typeof r === "string") out.push({ left: l, right: r });
    });
  }
  return out;
}

/** Lowercased word list for the stem-based "idea coverage" hint. */
export function coveredPoints(concept: Concept, text: string): Set<string> {
  const hay = text.toLowerCase();
  const hit = new Set<string>();
  if (hay.trim().length < 3) return hit;
  for (const kp of concept.key_points) {
    const stems = (kp.stems ?? []).map((s) => s.toLowerCase().trim()).filter((s) => s.length >= 3);
    if (!stems.length) continue;
    const found = stems.filter((s) => hay.includes(s)).length;
    if (found >= Math.min(2, stems.length)) hit.add(kp.id);
  }
  return hit;
}

/* ----------------------------------------------------------- calibration */

export interface CalibrationStats {
  total: number;
  sureRight: number;
  sureWrong: number;
  unsureRight: number;
  unsureWrong: number;
  /** % of bets where confidence matched the outcome (sure→right, unsure→wrong) */
  match: number;
  /** accuracy when sure / unsure, null when no such bets */
  sureAcc: number | null;
  unsureAcc: number | null;
  verdict: "few" | "danger" | "hidden" | "good";
}

export const CALIBRATION_MIN = 5;

export function calibrationStats(entries: CalibrationEntry[]): CalibrationStats {
  let sureRight = 0;
  let sureWrong = 0;
  let unsureRight = 0;
  let unsureWrong = 0;
  for (const e of entries) {
    if (e.confidence === 3) {
      if (e.correct) sureRight++;
      else sureWrong++;
    } else if (e.correct) unsureRight++;
    else unsureWrong++;
  }
  const total = entries.length;
  const sureTotal = sureRight + sureWrong;
  const unsureTotal = unsureRight + unsureWrong;
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  let verdict: CalibrationStats["verdict"] = "good";
  if (total < CALIBRATION_MIN) verdict = "few";
  else if (sureTotal && sureWrong / sureTotal >= 0.3) verdict = "danger";
  else if (unsureTotal && unsureRight / unsureTotal >= 0.6) verdict = "hidden";
  return {
    total,
    sureRight,
    sureWrong,
    unsureRight,
    unsureWrong,
    match: pct(sureRight + unsureWrong, total),
    sureAcc: sureTotal ? pct(sureRight, sureTotal) : null,
    unsureAcc: unsureTotal ? pct(unsureRight, unsureTotal) : null,
    verdict,
  };
}

/* ---------------------------------------------------------------- rubric */

export const RUBRIC_KEYS = ["accuracy", "reasoning", "evidence", "own_words", "depth"] as const;
export type RubricKey = (typeof RUBRIC_KEYS)[number];

export function rubricOf(a: Attempt): RubricScores | undefined {
  return a.rubric_scores ?? a.last_result?.rubric_scores;
}

export function rubricAverages(attempts: Attempt[]): { n: number; avg: Record<RubricKey, number>; weakest: RubricKey | null } {
  const list = attempts.map(rubricOf).filter((r): r is RubricScores => !!r);
  const avg = Object.fromEntries(RUBRIC_KEYS.map((k) => [k, 0])) as Record<RubricKey, number>;
  if (!list.length) return { n: 0, avg, weakest: null };
  for (const k of RUBRIC_KEYS) {
    avg[k] = list.reduce((s, r) => s + (Number(r[k]) || 0), 0) / list.length;
  }
  let weakest: RubricKey | null = null;
  for (const k of RUBRIC_KEYS) if (weakest === null || avg[k] < avg[weakest]) weakest = k;
  if (weakest !== null && avg[weakest] >= 1.95) weakest = null;
  return { n: list.length, avg, weakest };
}

/* --------------------------------------------------------- misconceptions */

export interface MisconceptionHit {
  concept: Concept;
  id: string;
  text: string;
  count: number;
}

export function misconceptionsOf(course: Course, attempts: Attempt[]): MisconceptionHit[] {
  const hits = new Map<string, MisconceptionHit>();
  for (const a of attempts) {
    if (a.course_id !== course.id) continue;
    const mid = a.last_misconception ?? a.last_result?.misconception_id;
    if (!mid) continue;
    const concept = course.concepts.find((c) => c.id === a.concept_id);
    const mis = concept?.misconceptions.find((m) => m.id === mid);
    if (!concept || !mis) continue;
    const key = `${concept.id}:${mis.id}`;
    const prev = hits.get(key);
    if (prev) prev.count++;
    else hits.set(key, { concept, id: mis.id, text: mis.text, count: 1 });
  }
  return [...hits.values()].sort((a, b) => b.count - a.count);
}

/* -------------------------------------------------------------- activity */

export function lastDays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d);
    x.setDate(d.getDate() - i);
    out.push(todayKey(x));
  }
  return out;
}

export function xpByDay(events: XpEvent[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of events) {
    const k = todayKey(new Date(e.at));
    m.set(k, (m.get(k) ?? 0) + e.amount);
  }
  return m;
}

export function dateOfKey(key: string): Date {
  return new Date(key + "T12:00:00");
}
