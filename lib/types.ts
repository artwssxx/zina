import type { Locale } from "@/i18n/config";
export type { Locale };

export const SUBJECTS = [
  "programming",
  "math",
  "science",
  "language",
  "history",
  "literature",
  "social_law",
  "economics",
  "philosophy_critical_thinking",
  "ai_prompting",
  "other",
] as const;
export type Subject = (typeof SUBJECTS)[number];

export const BASE_TYPES = ["short", "numeric", "mcq", "order", "match", "code"] as const;
export const THINKING_TYPES = [
  "open",
  "why_chain",
  "argument",
  "compare",
  "source_analysis",
  "what_if",
  "find_error",
  "explain_levels",
  "concept_map",
  "predict",
  "debate",
  "prompt_lab",
] as const;
export const TASK_TYPES = [...BASE_TYPES, ...THINKING_TYPES] as const;
export type TaskType = (typeof TASK_TYPES)[number];
export type ThinkingType = (typeof THINKING_TYPES)[number];
export function isThinking(t: TaskType): boolean {
  return (THINKING_TYPES as readonly string[]).includes(t);
}

export const HINT_KINDS = [
  "socratic",
  "focus",
  "decompose",
  "analogy",
  "counterexample",
  "contrast",
  "perspective",
  "misconception_mirror",
  "scaffold",
  "source_pointer",
  "similar_example",
] as const;
export type HintKind = (typeof HINT_KINDS)[number];

export interface Hint {
  level: 1 | 2 | 3;
  kind: HintKind;
  text: string;
}

export interface KeyPoint {
  id: string;
  text: string;
  /** short word stems in the course language used for the live idea-coverage meter */
  stems: string[];
}

export interface Misconception {
  id: string;
  text: string;
}

/** Public part of a task. Everything that must stay hidden lives in `sealed` (AES-GCM, server key). */
export interface Task {
  id: string;
  concept_id: string;
  type: TaskType;
  prompt: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: Record<string, any>;
  hints: Hint[];
  sealed: string;
}

export interface Concept {
  id: string;
  order: number;
  title: string;
  explanation: string;
  key_points: KeyPoint[];
  misconceptions: Misconception[];
  /** pre-test question shown before the explanation ("first guess") */
  hook_question: string;
  /** a debatable claim inside this concept (used by debate mode) */
  debate_claim?: string;
  /** a short term/answer the learner must build a question for ("reverse question") */
  reverse_answer?: string;
  tasks: Task[];
  status: "pending" | "building" | "ready" | "error";
  error?: string;
}

export interface Course {
  id: string;
  title: string;
  summary: string;
  subject: Subject;
  source_text: string;
  source_language: string;
  /** language the content (concepts, tasks, hints) is written in */
  locale: Locale;
  created_at: string;
  concepts: Concept[];
  visibility: "private" | "class" | "public";
  origin: "upload" | "sample" | "library" | "class";
  sample_id?: string;
  owner_name?: string;
  published_id?: string;
}

export type AttemptStatus = "in_progress" | "solved_self" | "solved_with_hints" | "solved_after_walkthrough";

export interface RubricScores {
  accuracy: number;
  reasoning: number;
  evidence: number;
  own_words: number;
  depth: number;
}

export interface CheckResult {
  correct: boolean;
  score: number;
  rubric_scores?: RubricScores;
  total?: number;
  max?: number;
  strongest_part?: string;
  one_question_to_go_deeper?: string;
  where_to_look?: string;
  feedback?: string;
  misconception_id?: string | null;
  own_words_violation?: boolean;
  /** per-item correctness for deterministic types (order/match/mcq) without revealing the key */
  item_marks?: boolean[];
  extra?: Record<string, unknown>;
}

export interface ExplanationEntry {
  step: number;
  text: string;
  ok: boolean;
  covered_points: string[];
  misconception: string | null;
  feedback: string;
  at: string;
}

export interface Attempt {
  task_id: string;
  concept_id: string;
  course_id: string;
  status: AttemptStatus;
  hints_used: number;
  hints_shown: Hint[];
  hint_kinds: HintKind[];
  fails: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  last_answer?: any;
  last_result?: CheckResult;
  rubric_scores?: RubricScores;
  score: number;
  confidence?: Confidence;
  explanations: ExplanationEntry[];
  walkthrough_used: boolean;
  last_misconception?: string | null;
  started_at: string;
  updated_at: string;
  xp_awarded?: number;
}

/** confidence bet before checking: 1 = guessing, 2 = think so, 3 = sure */
export type Confidence = 1 | 2 | 3;

export interface CalibrationEntry {
  task_id: string;
  concept_id: string;
  confidence: Confidence;
  correct: boolean;
  at: string;
}

export interface Mastery {
  concept_id: string;
  course_id: string;
  score: number;
  leitner_box: number;
  due_at: string;
  newbie_bonus?: boolean;
}

export interface ConceptNotes {
  first_guess?: string;
  first_guess_at?: string;
  explain_back?: string;
  final_view?: string;
  muddiest?: string;
  reflection?: string;
}

export type DialogKind = "newbie" | "socratic" | "debate" | "prompt_lab";

export interface DialogMessage {
  role: "user" | "assistant" | "system";
  content: string;
  meta?: Record<string, unknown>;
}

export interface DialogSession {
  id: string;
  concept_id: string;
  course_id: string;
  kind: DialogKind;
  level?: string;
  messages: DialogMessage[];
  result?: Record<string, unknown>;
  created_at: string;
  done?: boolean;
}

export interface XpEvent {
  id: string;
  kind: string;
  amount: number;
  at: string;
  label?: string;
}

export interface Quest {
  key: string;
  target: number;
  progress: number;
  done: boolean;
}

export interface Profile {
  id: string;
  name: string;
  role: "learner" | "teacher";
  ui_locale: Locale;
  daily_goal: 1 | 3 | 5;
  xp: number;
  floor: number;
  streak: number;
  streak_freezes: number;
  freeze_week?: string;
  last_active_date?: string;
  created_at: string;
  theme: "light" | "dark" | "system";
  onboarded: boolean;
}

export type ExplainMode =
  | "newbie"
  | "analogy"
  | "story"
  | "steps"
  | "mistake"
  | "exam"
  | "diagram"
  | "local";

export const EXPLAIN_MODES: ExplainMode[] = ["newbie", "analogy", "story", "steps", "mistake", "exam", "diagram", "local"];
