"use client";

import { useZina, type Counters } from "./store";
import type { Attempt, AttemptStatus, Concept, Course, Quest, Task } from "./types";
import { addDays, daysBetween, todayKey, uid, weekKey } from "./utils";

export const XP_PER_FLOOR = 200;

export const XP = {
  solvedSelf: 30,
  solved1: 20,
  solved2: 15,
  solved3: 10,
  explanationOk: 5,
  rubricMax: 10,
  newbiePassed: 25,
  socraticDone: 15,
  debateGood: 20,
  promptImproved: 15,
  review: 10,
  reverseQuestion: 5,
  firstGuess: 3,
  honestBet: 3,
} as const;

export function floorOf(xp: number) {
  return 1 + Math.floor(xp / XP_PER_FLOOR);
}

export function floorProgress(xp: number) {
  return (xp % XP_PER_FLOOR) / XP_PER_FLOOR;
}

/* ------------------------------------------------------------------ quests */

export const QUEST_POOL: { key: string; target: number }[] = [
  { key: "no_hints", target: 1 },
  { key: "explain_newbie", target: 1 },
  { key: "close_weak", target: 1 },
  { key: "socratic", target: 1 },
  { key: "own_words", target: 2 },
  { key: "debate", target: 1 },
  { key: "reverse_question", target: 1 },
  { key: "thinking_task", target: 2 },
  { key: "honest_bet", target: 3 },
];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/** Ensures today's quest list exists (3 quests, deterministic per day + user). */
export function ensureQuests() {
  const s = useZina.getState();
  const today = todayKey();
  if (s.quests.date === today && s.quests.list.length) return;
  const seed = hash(today + s.profile.id);
  const pool = [...QUEST_POOL];
  const list: Quest[] = [];
  // always include one of the "core thinking" quests
  const firstIdx = seed % 4;
  list.push({ ...pool[firstIdx], progress: 0, done: false });
  pool.splice(firstIdx, 1);
  let k = seed;
  while (list.length < 3 && pool.length) {
    k = hash(String(k));
    const i = k % pool.length;
    list.push({ ...pool[i], progress: 0, done: false });
    pool.splice(i, 1);
  }
  useZina.setState({ quests: { date: today, list, solvedToday: 0, goalCelebrated: false } });
}

export function progressQuest(key: string, by = 1) {
  ensureQuests();
  const s = useZina.getState();
  let completed: string | null = null;
  const list = s.quests.list.map((q) => {
    if (q.key !== key || q.done) return q;
    const progress = Math.min(q.target, q.progress + by);
    const done = progress >= q.target;
    if (done) completed = q.key;
    return { ...q, progress, done };
  });
  useZina.setState({ quests: { ...s.quests, list } });
  if (completed) s.pushCelebration({ type: "quest", key: completed });
}

/* ------------------------------------------------------------------ streak */

function touchStreak() {
  const s = useZina.getState();
  const p = s.profile;
  const today = todayKey();
  const wk = weekKey();
  let freezes = p.streak_freezes;
  let freezeWeek = p.freeze_week;
  if (freezeWeek !== wk) {
    freezes = 1;
    freezeWeek = wk;
  }
  if (p.last_active_date === today) {
    if (freezes !== p.streak_freezes || freezeWeek !== p.freeze_week)
      s.setProfile({ streak_freezes: freezes, freeze_week: freezeWeek });
    return;
  }
  let streak = 1;
  if (p.last_active_date) {
    const gap = daysBetween(p.last_active_date, today);
    if (gap === 1) streak = p.streak + 1;
    else if (gap === 2 && freezes > 0) {
      streak = p.streak + 1;
      freezes -= 1;
    }
  }
  s.setProfile({ streak, last_active_date: today, streak_freezes: freezes, freeze_week: freezeWeek });
  const locales = s.counters.localesUsed.includes(p.ui_locale) ? s.counters.localesUsed : [...s.counters.localesUsed, p.ui_locale];
  useZina.setState({ counters: { ...useZina.getState().counters, localesUsed: locales } });
}

/* --------------------------------------------------------------------- XP */

export function award(kind: string, amount: number, label?: string) {
  if (amount <= 0) return;
  touchStreak();
  const s = useZina.getState();
  const beforeFloor = floorOf(s.profile.xp);
  const xp = s.profile.xp + amount;
  const floor = floorOf(xp);
  s.setProfile({ xp, floor });
  useZina.setState({
    xpEvents: [...s.xpEvents.slice(-999), { id: uid("xp"), kind, amount, at: new Date().toISOString(), label }],
  });
  s.pushCelebration({ type: "xp", amount, label });
  if (floor > beforeFloor) s.pushCelebration({ type: "floor", floor });
  checkBadges();
}

/* ------------------------------------------------------------------ badges */

export const BADGES: { key: string; test: (c: Counters, extra: { floor: number; streak: number }) => boolean }[] = [
  { key: "self_teacher", test: (c) => c.noHintStreak >= 5 },
  { key: "newbie_teacher", test: (c) => c.newbiePassed >= 3 },
  { key: "explain_simple", test: (c) => c.newbieKidPassed >= 3 },
  { key: "socrates", test: (c) => c.socraticDone >= 5 },
  { key: "devils_advocate", test: (c) => c.debates >= 3 },
  { key: "detective", test: (c) => c.findErrorSolved >= 5 },
  { key: "historian", test: (c) => c.sourceAnalysisSolved >= 3 },
  { key: "prompt_engineer", test: (c) => c.promptLabBest >= 9 },
  { key: "comeback", test: (c) => c.weakClosed >= 1 },
  { key: "polyglot", test: (c) => c.localesUsed.length >= 2 },
  { key: "erudite", test: (c) => c.subjects.length >= 3 },
  { key: "first_floor", test: (_c, e) => e.floor >= 2 },
  { key: "week_streak", test: (_c, e) => e.streak >= 7 },
];

export function checkBadges() {
  const s = useZina.getState();
  const extra = { floor: s.profile.floor, streak: s.profile.streak };
  const earned: Record<string, string> = { ...s.badges };
  let changed = false;
  for (const b of BADGES) {
    if (!earned[b.key] && b.test(s.counters, extra)) {
      earned[b.key] = new Date().toISOString();
      changed = true;
      s.pushCelebration({ type: "badge", key: b.key });
    }
  }
  if (changed) useZina.setState({ badges: earned });
}

/* ---------------------------------------------------- task solved / mastery */

export function statusFor(hintsUsed: number, walkthrough: boolean): AttemptStatus {
  if (walkthrough) return "solved_after_walkthrough";
  return hintsUsed === 0 ? "solved_self" : "solved_with_hints";
}

export function xpForSolve(hintsUsed: number, walkthrough: boolean) {
  if (walkthrough || hintsUsed >= 3) return XP.solved3;
  return [XP.solvedSelf, XP.solved1, XP.solved2][hintsUsed] ?? XP.solved3;
}

export function masteryForSolve(hintsUsed: number, walkthrough: boolean) {
  if (walkthrough || hintsUsed >= 3) return 0.3;
  return [1, 0.7, 0.5][hintsUsed] ?? 0.3;
}

const LEITNER_DAYS = [0, 1, 3, 7, 14];

export function recomputeMastery(course: Course, concept: Concept) {
  const s = useZina.getState();
  const scores = concept.tasks.map((t) => {
    const a = s.attempts[t.id];
    if (!a || a.status === "in_progress") return 0;
    return masteryForSolve(a.hints_used, a.walkthrough_used);
  });
  const avg = scores.length ? scores.reduce((x, y) => x + y, 0) / scores.length : 0;
  const prev = s.mastery[concept.id];
  const bonus = prev?.newbie_bonus ? 0.2 : 0;
  const score = Math.min(1, avg + bonus);
  s.setMastery(concept.id, {
    course_id: course.id,
    score,
    leitner_box: prev?.leitner_box ?? 1,
    due_at: prev?.due_at ?? addDays(new Date(), LEITNER_DAYS[1]),
  });
}

/** Called once when a task becomes solved. Returns XP awarded. */
export function onTaskSolved(course: Course, concept: Concept, task: Task, attempt: Attempt): number {
  const s = useZina.getState();
  const walk = attempt.walkthrough_used;
  const xp = xpForSolve(attempt.hints_used, walk);
  award("task_solved", xp, task.type);
  // rubric bonuses
  if (attempt.rubric_scores) {
    const maxed = Object.values(attempt.rubric_scores).filter((v) => v === 2).length;
    if (maxed) award("rubric_max", maxed * XP.rubricMax);
  }
  // counters
  if (attempt.hints_used === 0 && !walk) {
    s.bump("noHintStreak");
    progressQuest("no_hints");
  } else s.setCounter("noHintStreak", 0);
  if (task.type === "find_error") s.bump("findErrorSolved");
  if (task.type === "source_analysis") s.bump("sourceAnalysisSolved");
  if (["open", "why_chain", "argument", "compare", "source_analysis", "what_if", "find_error", "explain_levels", "concept_map", "predict", "debate", "prompt_lab"].includes(task.type))
    progressQuest("thinking_task");
  // daily goal
  ensureQuests();
  const q = useZina.getState().quests;
  const solvedToday = q.solvedToday + 1;
  const goalReached = solvedToday >= useZina.getState().profile.daily_goal && !q.goalCelebrated;
  useZina.setState({ quests: { ...q, solvedToday, goalCelebrated: q.goalCelebrated || goalReached } });
  if (goalReached) s.pushCelebration({ type: "goal" });
  recomputeMastery(course, concept);
  checkBadges();
  return xp;
}

/** Leitner review outcome for a concept. */
export function onReview(conceptId: string, courseId: string, success: boolean) {
  const s = useZina.getState();
  const m = s.mastery[conceptId];
  const box = m?.leitner_box ?? 1;
  const wasWeak = (m?.score ?? 0) < 0.5 || box === 1;
  const nextBox = success ? Math.min(4, box + 1) : 1;
  s.setMastery(conceptId, {
    course_id: courseId,
    leitner_box: nextBox,
    due_at: addDays(new Date(), LEITNER_DAYS[nextBox]),
    score: success ? Math.min(1, (m?.score ?? 0) + 0.1) : Math.max(0, (m?.score ?? 0) - 0.1),
  });
  if (success) {
    award("review", XP.review);
    s.bump("reviewsDone");
    if (wasWeak) {
      s.bump("weakClosed");
      progressQuest("close_weak");
    }
  }
  checkBadges();
}

export function isDue(dueAt: string | undefined) {
  if (!dueAt) return false;
  return new Date(dueAt).getTime() <= Date.now();
}
