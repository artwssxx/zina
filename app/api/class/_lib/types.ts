/** Shared shapes of the class + library APIs (type-only; safe to import from client code). */
import type { Subject } from "@/lib/types";

export interface CourseSummary {
  id: string;
  title: string;
  subject: Subject;
  summary: string;
  locale: string;
  concepts: number;
  tasks: number;
  owner_name: string;
}

export interface LibrarySummary extends CourseSummary {
  published_at: string;
  updated_at: string;
}

export interface ClassMeta {
  code: string;
  name: string;
  teacher_name: string;
  teacherKeyHash: string;
  leaderboard_enabled: boolean;
  course_ids: string[];
  created_at: string;
}

export type PublicClassMeta = Omit<ClassMeta, "teacherKeyHash">;

export const RUBRIC_KEYS = ["accuracy", "reasoning", "evidence", "own_words", "depth"] as const;
export type RubricKey = (typeof RUBRIC_KEYS)[number];

export interface ConceptProgress {
  /** 0..3 */
  steps: number;
  hints_used_total: number;
  fails: number;
  misconception_ids: string[];
  weak_criteria: string[];
}

export interface MemberProgress {
  member_id: string;
  name: string;
  leaderboard_opt_in: boolean;
  /** ISO week key, e.g. 2026-W49 */
  week: string;
  xp_week: number;
  concepts: Record<string, ConceptProgress>;
  updated_at: string;
}

export interface ClassCourseSummary extends CourseSummary {
  concept_ids: string[];
}

export interface JoinResponse {
  meta: PublicClassMeta;
  courses: ClassCourseSummary[];
}

export interface SlimConcept {
  id: string;
  title: string;
  order: number;
  misconceptions: { id: string; text: string }[];
}

export interface ClassCourseSlim {
  id: string;
  title: string;
  subject: Subject;
  concepts: SlimConcept[];
}

export interface ConceptAggregate {
  /** members who pushed any data for this concept */
  started: number;
  done: number;
  stuck: number;
  avg_steps: number;
  hints_total: number;
  fails_total: number;
  misconceptions: { id: string; text: string; count: number }[];
  weak_criteria: { key: string; count: number }[];
}

export interface OverviewResponse {
  meta: PublicClassMeta;
  courses: ClassCourseSlim[];
  members: MemberProgress[];
  aggregate: Record<string, ConceptAggregate>;
}

export interface LeaderRow {
  rank: number;
  name: string;
  xp: number;
  me: boolean;
}

export interface LeaderboardResponse {
  enabled: boolean;
  week: string;
  rows: LeaderRow[];
}

/** A member is "stuck" on a concept when they keep failing or leaning on hints without finishing it. */
export function isStuck(p: ConceptProgress | undefined): boolean {
  if (!p) return false;
  return p.steps < 3 && (p.fails >= 2 || p.hints_used_total >= 3);
}
