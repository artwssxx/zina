import "server-only";
import { z } from "zod";
import { aiObject, clip } from "./core";
import { unseal } from "@/lib/seal";
import type { TaskSecrets } from "./build";
import { RUBRIC_THRESHOLD } from "@/lib/plan";
import { answerToText, levenshtein, normalize, OWN_WORDS_LIMIT, overlapRatio, parseNumber } from "@/lib/text";
import { HINT_KINDS, type CheckResult, type Hint, type HintKind, type Locale, type Task } from "@/lib/types";

export interface ConceptCtx {
  title: string;
  explanation: string;
  key_points: { id: string; text: string }[];
  misconceptions: { id: string; text: string }[];
}

export function secretsOf(task: Pick<Task, "id" | "sealed">): TaskSecrets {
  try {
    return unseal<TaskSecrets>(task.sealed, task.id);
  } catch {
    throw new Error("Task secrets could not be verified");
  }
}

/* ------------------------------------------------------------- check_answer */

const RubricSchema = z.object({
  accuracy: z.number().int().describe("0-2: no factual errors relative to the material"),
  reasoning: z.number().int().describe("0-2: real links 'because / therefore', not a list"),
  evidence: z.number().int().describe("0-2: relies on facts or quotes from the material"),
  own_words: z.number().int().describe("0-2: written in own words, not copied"),
  depth: z.number().int().describe("0-2: causes, consequences, another point of view"),
  strongest_part: z.string().describe("one sentence: what is genuinely good in the answer (quote or paraphrase it)"),
  one_question_to_go_deeper: z
    .string()
    .describe("ONE question that pushes the learner's thinking further; never contains the answer"),
  where_to_look: z.string().describe("if weak: where in the material/condition to look again, without the answer"),
  misconception_index: z.number().int().describe("index of a concept misconception the learner HOLDS (believes) in this answer, or -1. A misconception the learner correctly refutes does not count."),
});

export async function checkAnswer(input: {
  task: Task;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  answer: any;
  concept: ConceptCtx;
  material: string;
  locale: Locale;
  priorAi?: string[];
  evidence?: string[];
}): Promise<CheckResult> {
  const { task, answer } = input;
  const s = secretsOf(task);
  const a = s.answer;

  switch (task.type) {
    case "numeric": {
      const v = parseNumber(String(answer?.value ?? ""));
      const correct = v !== null && Math.abs(v - a.value) <= (a.tolerance ?? 0.01) + 1e-9;
      return { correct, score: correct ? 1 : 0 };
    }
    case "mcq": {
      const sel: number[] = [...(answer?.selected ?? [])].sort();
      const key: number[] = [...a.correct].sort();
      const correct = sel.length === key.length && sel.every((x, i) => x === key[i]);
      const hits = sel.filter((x) => key.includes(x)).length;
      return { correct, score: correct ? 1 : 0, extra: { hits, extra_selected: sel.length - hits, need: key.length } };
    }
    case "order": {
      const ord: number[] = answer?.order ?? [];
      const inPlace = ord.filter((x, i) => x === a.correct[i]).length;
      const correct = inPlace === a.correct.length;
      return { correct, score: inPlace / a.correct.length, extra: { in_place: inPlace, total: a.correct.length } };
    }
    case "match": {
      const map: number[] = answer?.map ?? [];
      const right = map.filter((x, i) => x === a.map[i]).length;
      const correct = right === a.map.length;
      return { correct, score: right / a.map.length, extra: { right, total: a.map.length } };
    }
    case "short": {
      const t = normalize(String(answer?.text ?? ""));
      if (!t) return { correct: false, score: 0 };
      const ok = (a.accepted as string[]).some((acc) => {
        const n = normalize(acc);
        return n === t || (n.length > 5 && levenshtein(n, t) <= 1) || (t.length > 3 && t.split(" ").includes(n));
      });
      if (ok) return { correct: true, score: 1 };
      // semantic check (meaning, not form)
      const sem = await aiObject({
        tier: "fast",
        locale: input.locale,
        name: "short_check",
        schema: z.object({
          same_meaning: z.boolean(),
          where_to_look: z.string().describe("if not the same meaning: where to look again, WITHOUT the answer"),
        }),
        maxOutputTokens: 400,
        prompt: `Task: ${task.prompt}\nAccepted answers (hidden): ${(a.accepted as string[]).join(" | ")}\nLearner answer: ${answer?.text}\nDoes the learner's answer mean the same as an accepted answer (synonym, other language form, minor typo)? Never reveal the accepted answer.`,
      });
      return { correct: sem.same_meaning, score: sem.same_meaning ? 1 : 0, where_to_look: sem.same_meaning ? undefined : sem.where_to_look };
    }
    case "code": {
      const r = answer?.results as { passed: number; total: number } | undefined;
      const passed = !!r && r.total > 0 && r.passed === r.total;
      if (passed) return { correct: true, score: 1 };
      const fb = await aiObject({
        tier: "fast",
        locale: input.locale,
        name: "code_feedback",
        schema: z.object({ where_to_look: z.string(), one_question_to_go_deeper: z.string() }),
        maxOutputTokens: 500,
        prompt: `Programming task: ${task.prompt}\nLearner code:\n${clip(answer?.code, 3000)}\nTest results: ${JSON.stringify(answer?.results ?? {}).slice(0, 1500)}\nReference solution (HIDDEN, never show or paraphrase it line by line): ${clip(a.reference_solution, 1500)}\nGive where_to_look (which part of their code / which test to inspect) and one guiding question. No corrected code.`,
      });
      return { correct: false, score: r ? r.passed / Math.max(1, r.total) : 0, ...fb };
    }
  }

  if (task.type === "prompt_lab") {
    const best = Number(answer?.best_total ?? 0);
    const reached = !!answer?.goal_reached;
    const correct = best >= (RUBRIC_THRESHOLD.prompt_lab ?? 6) && reached;
    return {
      correct,
      score: best / 10,
      total: best,
      max: 10,
      strongest_part: answer?.strongest_part,
      one_question_to_go_deeper: answer?.improve_question,
    };
  }

  if (task.type === "debate") {
    const { judgeDebate } = await import("./modes");
    const msgs = (answer?.messages ?? []) as { role: "user" | "assistant"; content: string }[];
    if (msgs.filter((m) => m.role === "user").length < 2) return { correct: false, score: 0 };
    const v = await judgeDebate({ claim: String(task.payload.ai_position ?? ""), messages: msgs, concept: input.concept, locale: input.locale });
    const reasoning = clamp2(v.reasoning);
    const evidence = clamp2(v.evidence);
    const resp = clamp2(v.responsiveness);
    const total = Math.round(((reasoning + evidence + resp) / 6) * 10);
    return {
      correct: reasoning >= 1 && total >= 5,
      score: total / 10,
      total,
      max: 10,
      rubric_scores: { accuracy: evidence, reasoning, evidence, own_words: 2, depth: resp },
      strongest_part: v.strongest_argument,
      where_to_look: v.weakest_spot,
      one_question_to_go_deeper: v.one_question_to_go_deeper,
    };
  }

  // thinking types: rubric
  const text = answerToText(task.type, task.payload, answer);
  const ratio = overlapRatio(text, [input.material, ...(input.priorAi ?? [])]);
  if (ratio > OWN_WORDS_LIMIT) {
    return { correct: false, score: 0, own_words_violation: true, extra: { overlap: Math.round(ratio * 100) } };
  }
  const r = await aiObject({
    tier: "fast",
    locale: input.locale,
    name: "rubric",
    schema: RubricSchema,
    maxOutputTokens: 900,
    prompt: `Grade a learner's answer with the thinking rubric. Be fair and encouraging, but honest. Grade the THINKING, not the style.
Task type: ${task.type}
Task: ${task.prompt}
Task data: ${clip(JSON.stringify(task.payload), 1500)}
Concept: ${input.concept.title}
Key points: ${input.concept.key_points.map((k) => k.text).join(" | ")}
Misconceptions (0-based): ${input.concept.misconceptions.map((m, i) => `${i}. ${m.text}`).join(" | ")}
Hidden reference points (never reveal them verbatim): ${s.reference_points.join(" | ")}
${a.error ? `Hidden: the actual error in the other student's answer: ${a.error}` : ""}
${a.chain?.length ? `Hidden reference chain: ${a.chain.join(" → ")}` : ""}
${a.edges?.length ? `Hidden reference links: ${JSON.stringify(a.edges)}` : ""}
${a.expected ? `Hidden expected outcome: ${a.expected}` : ""}
${input.evidence?.length ? `Evidence sentences the learner highlighted in the material: ${input.evidence.join(" / ")}` : ""}

LEARNER ANSWER:
"""
${clip(text, 4000)}
"""

MATERIAL (for fact checking):
"""
${clip(input.material, 6000)}
"""

Each criterion 0-2. strongest_part must be specific. one_question_to_go_deeper must move the thinking forward and must not contain the answer.`,
  });
  const det = ratio < 0.25 ? 2 : ratio < 0.45 ? 1 : 0;
  const scores = {
    accuracy: clamp2(r.accuracy),
    reasoning: clamp2(r.reasoning),
    evidence: clamp2(r.evidence),
    own_words: Math.min(clamp2(r.own_words), det),
    depth: clamp2(r.depth),
  };
  const total = scores.accuracy + scores.reasoning + scores.evidence + scores.own_words + scores.depth;
  const threshold = RUBRIC_THRESHOLD[task.type] ?? 6;
  const correct = total >= threshold && scores.accuracy >= 1;
  const mis = correct ? undefined : input.concept.misconceptions[r.misconception_index];
  return {
    correct,
    score: total / 10,
    rubric_scores: scores,
    total,
    max: 10,
    strongest_part: r.strongest_part,
    one_question_to_go_deeper: r.one_question_to_go_deeper,
    where_to_look: correct ? undefined : r.where_to_look,
    misconception_id: mis?.id ?? null,
    extra: { overlap: Math.round(ratio * 100), threshold },
  };
}

function clamp2(n: number) {
  return Math.max(0, Math.min(2, Math.round(n || 0)));
}

/* --------------------------------------------------------- check_explanation */

export async function checkExplanation(input: {
  text: string;
  concept: ConceptCtx;
  locale: Locale;
  context?: string;
  material?: string;
  priorAi?: string[];
}) {
  const ratio = overlapRatio(input.text, [input.material ?? "", input.concept.explanation, ...(input.priorAi ?? [])]);
  if (ratio > OWN_WORDS_LIMIT) {
    return { ok: false, covered_points: [], misconception: null, feedback: "", own_words_violation: true, overlap: Math.round(ratio * 100) };
  }
  const r = await aiObject({
    tier: "fast",
    locale: input.locale,
    name: "check_explanation",
    schema: z.object({
      covered_indices: z.array(z.number().int()).describe("0-based indices of key points the learner expressed (in any words)"),
      misconception_index: z.number().int().describe("0-based index of a misconception present in the text, or -1"),
      critical_error: z.boolean().describe("true if the text contains a serious factual error"),
      feedback: z.string().describe("2 short sentences: what is understood + one question that pushes further. No answer."),
    }),
    maxOutputTokens: 600,
    prompt: `The learner explains in their own words what they understood${input.context ? ` (context: ${input.context})` : ""}.
Concept: ${input.concept.title}
Key points (0-based): ${input.concept.key_points.map((k, i) => `${i}. ${k.text}`).join(" | ")}
Misconceptions (0-based): ${input.concept.misconceptions.map((m, i) => `${i}. ${m.text}`).join(" | ")}
Learner text: """${clip(input.text, 2500)}"""
Count a key point as covered if the idea is expressed, even roughly or with different words.`,
  });
  const covered = [...new Set(r.covered_indices)]
    .filter((i) => i >= 0 && i < input.concept.key_points.length)
    .map((i) => input.concept.key_points[i].id);
  const need = Math.ceil(input.concept.key_points.length / 2);
  const mis = input.concept.misconceptions[r.misconception_index];
  const ok = covered.length >= need && !r.critical_error;
  return { ok, covered_points: covered, misconception: mis?.id ?? null, feedback: r.feedback, overlap: Math.round(ratio * 100) };
}

/* ------------------------------------------------------------------- hints */

export async function pickHint(input: {
  task: Task;
  level: 1 | 2 | 3;
  shownKinds: HintKind[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lastAnswer?: any;
  misconception?: string | null;
  concept: ConceptCtx;
  material: string;
  locale: Locale;
  another?: boolean;
}): Promise<Hint & { generated: boolean; fallback?: boolean }> {
  const { task, level } = input;
  const pre = task.hints.filter((h) => h.level === level && !input.shownKinds.includes(h.kind));
  const lastText = input.lastAnswer ? answerToText(task.type, task.payload, input.lastAnswer) : "";
  const mis = input.concept.misconceptions.find((m) => m.id === input.misconception);

  // No signal about the learner's thinking yet → use a prepared hint (no AI call).
  if (!lastText && pre.length) return { ...pre[0], generated: false };

  const allowed = HINT_KINDS.filter((k) => !input.shownKinds.includes(k) && (k !== "similar_example" || level === 3));
  const s = secretsOf(task);
  const secretSummary = secretText(s);

  const choose = await aiObject({
    tier: "fast",
    locale: input.locale,
    name: "pick_hint",
    schema: z.object({
      kind: z.enum(HINT_KINDS),
      use_prepared: z.number().int().describe("index of a prepared hint to reuse, or -1 to write a new one"),
      text: z.string().describe("the new hint text if use_prepared = -1; empty otherwise"),
    }),
    maxOutputTokens: 600,
    prompt: `Choose the hint that will help THIS learner most with THIS mistake. Level ${level} of 3 (1 = light nudge, 2 = stronger, 3 = almost an example on a SIMILAR case).
Allowed kinds: ${allowed.join(", ")}.
Kinds: socratic=guiding question; focus=look at a specific paragraph/date/word; decompose=2-3 sub-questions; analogy=everyday analogy; counterexample=breaks the wrong idea; contrast=how this differs from…; perspective=how a merchant/ruler/author would see it; misconception_mirror=show the common mistake and ask why it's wrong; scaffold=sentence starter; source_pointer=short quote from the material; similar_example=worked SIMILAR case (level 3 only).
Task (${task.type}): ${task.prompt}
Task data: ${clip(JSON.stringify(task.payload), 1200)}
Learner's last answer: """${clip(lastText, 1500) || "(none yet)"}"""
Detected misconception: ${mis?.text ?? "none"}
Prepared hints for this level (0-based): ${pre.map((h, i) => `${i}. [${h.kind}] ${h.text}`).join(" | ") || "none"}
Hidden answer info (NEVER reveal, never paraphrase it): ${secretSummary}
Material excerpt: """${clip(input.material, 3000)}"""
${input.another ? "The learner asked for ANOTHER kind of hint at the same level." : ""}
Hint = 1-3 sentences. It must not contain the answer.`,
  });

  if (choose.use_prepared >= 0 && pre[choose.use_prepared]) return { ...pre[choose.use_prepared], generated: false };
  const kind = allowed.includes(choose.kind) ? choose.kind : allowed[0] ?? "socratic";
  const guarded = await leakGuard({
    text: choose.text,
    secret: secretSummary,
    locale: input.locale,
    regenerate: async () =>
      (
        await aiObject({
          tier: "fast",
          locale: input.locale,
          name: "hint_retry",
          schema: z.object({ text: z.string() }),
          maxOutputTokens: 400,
          prompt: `Write a ${kind} hint (level ${level}/3) for the task: ${task.prompt}. Previous attempt revealed too much. Ask, point or use a SIMILAR case. Never state the answer. Hidden (do not reveal): ${secretSummary}`,
        })
      ).text,
  });
  if (guarded.fallback && pre.length) return { ...pre[0], generated: false };
  return { level, kind, text: guarded.text, generated: true, fallback: guarded.fallback };
}

export function secretText(s: TaskSecrets): string {
  const a = s.answer ?? {};
  const parts: string[] = [];
  if (a.accepted) parts.push(`answer: ${a.accepted.join(" / ")}`);
  if (typeof a.value === "number") parts.push(`value: ${a.value} ${a.unit ?? ""}`);
  if (a.error) parts.push(`error: ${a.error}`);
  if (a.chain?.length) parts.push(`chain: ${a.chain.join(" → ")}`);
  if (a.expected) parts.push(`expected: ${a.expected}`);
  if (a.reference_solution) parts.push(`solution: ${clip(a.reference_solution, 600)}`);
  if (s.reference_points?.length) parts.push(`points: ${s.reference_points.join(" | ")}`);
  return parts.join("; ");
}

/** leak_guard: deterministic match on exact answers + fast-model check; up to 2 regenerations, then a safe fallback. */
export async function leakGuard(input: {
  text: string;
  secret: string;
  locale: Locale;
  exact?: string[];
  regenerate?: () => Promise<string>;
}): Promise<{ text: string; fallback: boolean }> {
  let text = input.text;
  for (let i = 0; i < 3; i++) {
    const exactLeak = (input.exact ?? []).some((x) => x && normalize(text).includes(normalize(x)));
    let leak = exactLeak;
    if (!leak && input.secret) {
      const r = await aiObject({
        tier: "fast",
        locale: input.locale,
        name: "leak_guard",
        schema: z.object({ leak: z.boolean() }),
        maxOutputTokens: 100,
        temperature: 0,
        prompt: `Does the MESSAGE give away the hidden answer (states it directly or makes it trivially obvious)? Guiding questions, pointers and similar-case examples are NOT leaks.\nHIDDEN ANSWER: ${input.secret}\nMESSAGE: ${text}`,
      });
      leak = r.leak;
    }
    if (!leak) return { text, fallback: false };
    if (!input.regenerate || i === 2) break;
    text = await input.regenerate();
  }
  return { text: "", fallback: true };
}
