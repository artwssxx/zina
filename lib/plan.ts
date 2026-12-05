import type { Subject, TaskType } from "./types";

/**
 * Deterministic task-type plan per subject. Every concept gets one warm-up/base task and one thinking task
 * (or two thinking tasks), so at least half of every course is thinking. Types rotate so a course is diverse.
 */
const PLANS: Record<Subject, TaskType[][]> = {
  history: [
    ["mcq", "why_chain"],
    ["order", "source_analysis"],
    ["short", "what_if"],
    ["find_error", "argument"],
    ["match", "compare"],
    ["predict", "concept_map"],
  ],
  ai_prompting: [
    ["mcq", "prompt_lab"],
    ["find_error", "open"],
    ["order", "prompt_lab"],
    ["compare", "explain_levels"],
    ["match", "prompt_lab"],
    ["short", "argument"],
  ],
  programming: [
    ["mcq", "code"],
    ["predict", "find_error"],
    ["order", "code"],
    ["short", "explain_levels"],
    ["match", "code"],
    ["mcq", "compare"],
  ],
  math: [
    ["numeric", "find_error"],
    ["mcq", "explain_levels"],
    ["order", "why_chain"],
    ["numeric", "predict"],
    ["match", "open"],
    ["numeric", "what_if"],
  ],
  science: [
    ["mcq", "predict"],
    ["numeric", "why_chain"],
    ["find_error", "what_if"],
    ["match", "explain_levels"],
    ["order", "concept_map"],
    ["short", "argument"],
  ],
  language: [
    ["match", "find_error"],
    ["mcq", "explain_levels"],
    ["order", "predict"],
    ["short", "open"],
    ["match", "compare"],
    ["mcq", "find_error"],
  ],
  literature: [
    ["short", "argument"],
    ["mcq", "source_analysis"],
    ["find_error", "compare"],
    ["order", "explain_levels"],
    ["match", "what_if"],
    ["mcq", "open"],
  ],
  social_law: [
    ["mcq", "argument"],
    ["match", "what_if"],
    ["find_error", "debate"],
    ["short", "compare"],
    ["order", "source_analysis"],
    ["mcq", "why_chain"],
  ],
  economics: [
    ["numeric", "why_chain"],
    ["mcq", "what_if"],
    ["find_error", "argument"],
    ["match", "compare"],
    ["order", "concept_map"],
    ["numeric", "debate"],
  ],
  philosophy_critical_thinking: [
    ["mcq", "argument"],
    ["find_error", "debate"],
    ["source_analysis", "compare"],
    ["match", "what_if"],
    ["order", "explain_levels"],
    ["short", "concept_map"],
  ],
  other: [
    ["mcq", "open"],
    ["short", "why_chain"],
    ["find_error", "argument"],
    ["match", "explain_levels"],
    ["order", "what_if"],
    ["predict", "compare"],
  ],
};

export function typePlan(subject: Subject, n: number): TaskType[][] {
  const plan = PLANS[subject] ?? PLANS.other;
  return Array.from({ length: n }, (_, i) => plan[i % plan.length]);
}

/** Rubric thresholds (out of 10) per thinking type. */
export const RUBRIC_THRESHOLD: Partial<Record<TaskType, number>> = {
  open: 6,
  why_chain: 6,
  argument: 6,
  compare: 6,
  source_analysis: 6,
  what_if: 6,
  find_error: 5,
  explain_levels: 6,
  concept_map: 5,
  predict: 5,
  debate: 6,
  prompt_lab: 6,
  short: 5,
  code: 6,
};
