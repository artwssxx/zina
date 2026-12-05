"use client";

import { useEffect as useEffectSafe, useState as useStateSafe } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Attempt,
  CalibrationEntry,
  Concept,
  ConceptNotes,
  Course,
  DialogSession,
  Locale,
  Mastery,
  Profile,
  Quest,
  Task,
  XpEvent,
} from "./types";
import { addDays, todayKey, uid, weekKey, daysBetween } from "./utils";

export interface Counters {
  noHintStreak: number;
  newbiePassed: number;
  newbieKidPassed: number;
  socraticDone: number;
  debates: number;
  findErrorSolved: number;
  sourceAnalysisSolved: number;
  promptLabBest: number;
  weakClosed: number;
  reverseQuestions: number;
  reviewsDone: number;
  localesUsed: string[];
  subjects: string[];
}

export type Celebration =
  | { id: string; type: "xp"; amount: number; label?: string }
  | { id: string; type: "floor"; floor: number }
  | { id: string; type: "badge"; key: string }
  | { id: string; type: "quest"; key: string }
  | { id: string; type: "goal" };

export interface ClassLink {
  code: string;
  name: string;
  role: "teacher" | "student";
  leaderboardOptIn: boolean;
  teacherKey?: string;
  joinedAt: string;
}

export interface ZinaState {
  profile: Profile;
  courses: Record<string, Course>;
  courseOrder: string[];
  attempts: Record<string, Attempt>;
  mastery: Record<string, Mastery>;
  notes: Record<string, ConceptNotes>;
  xpEvents: XpEvent[];
  badges: Record<string, string>;
  quests: { date: string; list: Quest[]; solvedToday: number; goalCelebrated?: boolean };
  dialogs: Record<string, DialogSession>;
  calibration: CalibrationEntry[];
  counters: Counters;
  explainCache: Record<string, { content: string; check_question: string }>;
  classes: ClassLink[];
  celebrations: Celebration[];

  setProfile: (p: Partial<Profile>) => void;
  upsertCourse: (c: Course) => void;
  updateCourse: (id: string, fn: (c: Course) => Course) => void;
  removeCourse: (id: string) => void;
  updateConcept: (courseId: string, conceptId: string, patch: Partial<Concept>) => void;
  updateAttempt: (task: Task, courseId: string, patch: Partial<Attempt>) => Attempt;
  setNotes: (conceptId: string, patch: Partial<ConceptNotes>) => void;
  setMastery: (conceptId: string, patch: Partial<Mastery> & { course_id: string }) => void;
  addCalibration: (e: CalibrationEntry) => void;
  bump: (key: keyof Omit<Counters, "localesUsed" | "subjects">, by?: number) => void;
  setCounter: (key: keyof Omit<Counters, "localesUsed" | "subjects">, value: number) => void;
  upsertDialog: (d: DialogSession) => void;
  cacheExplain: (key: string, v: { content: string; check_question: string }) => void;
  pushCelebration: (c: Omit<Celebration, "id"> & Record<string, unknown>) => void;
  popCelebration: (id: string) => void;
  setClasses: (fn: (c: ClassLink[]) => ClassLink[]) => void;
  resetAll: () => void;
}

export const defaultCounters: Counters = {
  noHintStreak: 0,
  newbiePassed: 0,
  newbieKidPassed: 0,
  socraticDone: 0,
  debates: 0,
  findErrorSolved: 0,
  sourceAnalysisSolved: 0,
  promptLabBest: 0,
  weakClosed: 0,
  reverseQuestions: 0,
  reviewsDone: 0,
  localesUsed: [],
  subjects: [],
};

export function newProfile(locale: Locale = "ru"): Profile {
  return {
    id: uid("u"),
    name: "",
    role: "learner",
    ui_locale: locale,
    daily_goal: 3,
    xp: 0,
    floor: 1,
    streak: 0,
    streak_freezes: 1,
    freeze_week: weekKey(),
    created_at: new Date().toISOString(),
    theme: "system",
    onboarded: false,
  };
}

const initial = () => ({
  profile: newProfile(),
  courses: {},
  courseOrder: [],
  attempts: {},
  mastery: {},
  notes: {},
  xpEvents: [],
  badges: {},
  quests: { date: "", list: [], solvedToday: 0 },
  dialogs: {},
  calibration: [],
  counters: { ...defaultCounters },
  explainCache: {},
  classes: [],
  celebrations: [],
});

export const useZina = create<ZinaState>()(
  persist(
    (set, get) => ({
      ...initial(),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      upsertCourse: (c) =>
        set((s) => ({
          courses: { ...s.courses, [c.id]: c },
          courseOrder: [c.id, ...s.courseOrder.filter((x) => x !== c.id)],
          counters: s.counters.subjects.includes(c.subject)
            ? s.counters
            : { ...s.counters, subjects: [...s.counters.subjects, c.subject] },
        })),
      updateCourse: (id, fn) =>
        set((s) => (s.courses[id] ? { courses: { ...s.courses, [id]: fn(s.courses[id]) } } : {})),
      removeCourse: (id) =>
        set((s) => {
          const courses = { ...s.courses };
          delete courses[id];
          return { courses, courseOrder: s.courseOrder.filter((x) => x !== id) };
        }),
      updateConcept: (courseId, conceptId, patch) =>
        set((s) => {
          const c = s.courses[courseId];
          if (!c) return {};
          return {
            courses: {
              ...s.courses,
              [courseId]: { ...c, concepts: c.concepts.map((k) => (k.id === conceptId ? { ...k, ...patch } : k)) },
            },
          };
        }),
      updateAttempt: (task, courseId, patch) => {
        const now = new Date().toISOString();
        const prev: Attempt =
          get().attempts[task.id] ??
          ({
            task_id: task.id,
            concept_id: task.concept_id,
            course_id: courseId,
            status: "in_progress",
            hints_used: 0,
            hints_shown: [],
            hint_kinds: [],
            fails: 0,
            score: 0,
            explanations: [],
            walkthrough_used: false,
            started_at: now,
            updated_at: now,
          } satisfies Attempt);
        const next = { ...prev, ...patch, updated_at: now };
        set((s) => ({ attempts: { ...s.attempts, [task.id]: next } }));
        return next;
      },
      setNotes: (conceptId, patch) =>
        set((s) => ({ notes: { ...s.notes, [conceptId]: { ...s.notes[conceptId], ...patch } } })),
      setMastery: (conceptId, patch) =>
        set((s) => {
          const prev: Mastery = s.mastery[conceptId] ?? {
            concept_id: conceptId,
            course_id: patch.course_id,
            score: 0,
            leitner_box: 1,
            due_at: addDays(new Date(), 1),
          };
          return { mastery: { ...s.mastery, [conceptId]: { ...prev, ...patch } } };
        }),
      addCalibration: (e) => set((s) => ({ calibration: [...s.calibration.slice(-499), e] })),
      bump: (key, by = 1) => set((s) => ({ counters: { ...s.counters, [key]: (s.counters[key] as number) + by } })),
      setCounter: (key, value) => set((s) => ({ counters: { ...s.counters, [key]: value } })),
      upsertDialog: (d) => set((s) => ({ dialogs: { ...s.dialogs, [d.id]: d } })),
      cacheExplain: (key, v) => set((s) => ({ explainCache: { ...s.explainCache, [key]: v } })),
      pushCelebration: (c) =>
        set((s) => ({ celebrations: [...s.celebrations, { ...(c as object), id: uid("cel") } as Celebration] })),
      popCelebration: (id) => set((s) => ({ celebrations: s.celebrations.filter((c) => c.id !== id) })),
      setClasses: (fn) => set((s) => ({ classes: fn(s.classes) })),
      resetAll: () => set({ ...initial() }),
    }),
    {
      name: "zina-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { celebrations, ...rest } = s;
        return rest;
      },
    },
  ),
);

/* ----------------------------------------------------------- selectors */

export function useHydrated(): boolean {
  const [h, setH] = useStateSafe(false);
  useEffectSafe(() => {
    const unsub = useZina.persist.onFinishHydration(() => setH(true));
    if (useZina.persist.hasHydrated()) setH(true);
    return unsub;
  }, []);
  return h;
}


export function findTask(state: Pick<ZinaState, "courses">, taskId: string) {
  for (const course of Object.values(state.courses)) {
    for (const concept of course.concepts) {
      const task = concept.tasks.find((t) => t.id === taskId);
      if (task) return { course, concept, task };
    }
  }
  return null;
}

export function findConcept(state: Pick<ZinaState, "courses">, conceptId: string) {
  for (const course of Object.values(state.courses)) {
    const concept = course.concepts.find((c) => c.id === conceptId);
    if (concept) return { course, concept };
  }
  return null;
}

/** 0..3 steps for a concept: 1 = studied (first guess or explanation read), 2 = at least one task solved, 3 = all tasks solved + own-words explanation */
export function conceptSteps(state: Pick<ZinaState, "attempts" | "notes">, concept: Concept): number {
  const notes = state.notes[concept.id];
  const solved = concept.tasks.filter((t) => {
    const a = state.attempts[t.id];
    return a && a.status !== "in_progress";
  }).length;
  let steps = 0;
  if (notes?.first_guess || notes?.explain_back || solved > 0) steps = 1;
  if (solved > 0) steps = 2;
  if (concept.tasks.length > 0 && solved === concept.tasks.length) steps = 3;
  return steps;
}

export function todayISO() {
  return todayKey();
}

export function streakState(p: Profile): { activeToday: boolean; atRisk: boolean } {
  const today = todayKey();
  if (!p.last_active_date) return { activeToday: false, atRisk: false };
  const gap = daysBetween(p.last_active_date, today);
  return { activeToday: gap === 0, atRisk: gap === 1 };
}
