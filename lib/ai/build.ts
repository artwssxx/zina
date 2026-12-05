import "server-only";
import { z } from "zod";
import { AiError, aiObject, clip } from "./core";
import { seal } from "@/lib/seal";
import { HINT_KINDS, SUBJECTS, type Hint, type HintKind, type Locale, type Subject, type Task, type TaskType } from "@/lib/types";
import { shuffle, uid } from "@/lib/utils";

/* ------------------------------------------------------------------ outline */

const OutlineSchema = z.object({
  title: z.string().describe("short course title"),
  subject: z.enum(SUBJECTS),
  summary: z.string().describe("1-2 sentences addressed directly to the learner (second person, informal 'you'): what you will be able to reason about after this course"),
  concepts: z
    .array(
      z.object({
        title: z.string(),
        explanation: z
          .string()
          .describe("120-200 words, markdown allowed (short paragraphs, **bold** for key terms). Built ONLY on the material."),
        key_points: z
          .array(
            z.object({
              text: z.string().describe("one key idea, one sentence"),
              stems: z
                .array(z.string())
                .describe("3-6 lowercase word STEMS (first 4-7 letters, no endings) in the OUTPUT language that a learner who understands this idea would likely use"),
            }),
          )
          .describe("2-4 key ideas"),
        misconceptions: z.array(z.string()).describe("1-3 typical plausible misunderstandings of this concept"),
        hook_question: z
          .string()
          .describe("a curiosity pre-test question asked BEFORE the learner reads the explanation; answerable by a guess"),
        debate_claim: z.string().describe("a debatable claim related to the concept, suitable for a short debate"),
        reverse_answer: z
          .string()
          .describe("a 1-4 word term/answer from this concept for which the learner must invent a good question"),
      }),
    )
    .describe("3-6 concepts ordered from foundation to top (a staircase)"),
});
export type Outline = z.infer<typeof OutlineSchema>;

const MAX_SOURCE = 14000;

export async function buildOutline(input: { text: string; sourceLanguage?: string; locale: Locale }) {
  const out = await aiObject({
    tier: "smart",
    locale: input.locale,
    name: "course_outline",
    schema: OutlineSchema,
    maxOutputTokens: 6000,
    prompt: `You are building a self-study "staircase" course from the learner's material.
Material language: ${input.sourceLanguage || "auto-detect"}. Write EVERYTHING (titles, explanations, key points, stems, misconceptions, questions) in the output language from the system prompt.

Steps:
1. Detect the subject (one of: ${SUBJECTS.join(", ")}). The platform is universal: do NOT assume programming.
2. Split the material into 3-6 concepts ordered bottom-up: each next concept builds on the previous one. Fewer concepts for short material.
3. Use ONLY facts present in the material. If the material is short, keep explanations short; never invent dates, numbers, names.
4. Misconceptions must be realistic mistakes a learner makes with THIS material.

MATERIAL:
"""
${clip(input.text, MAX_SOURCE)}
"""`,
  });
  return {
    ...out,
    concepts: out.concepts.slice(0, 6).map((c, i) => ({
      id: uid("c"),
      order: i,
      title: c.title,
      explanation: c.explanation,
      key_points: c.key_points.slice(0, 4).map((k) => ({
        id: uid("kp"),
        text: k.text,
        stems: k.stems.map((s) => s.toLowerCase().trim()).filter((s) => s.length >= 3).slice(0, 6),
      })),
      misconceptions: c.misconceptions.slice(0, 3).map((m) => ({ id: uid("m"), text: m })),
      hook_question: c.hook_question,
      debate_claim: c.debate_claim,
      reverse_answer: c.reverse_answer,
      tasks: [],
      status: "pending" as const,
    })),
  };
}

/* ------------------------------------------------------------------ tasks */

const TYPE_GUIDE: Record<TaskType, string> = {
  short:
    "SHORT ANSWER (warm-up): a question whose answer is one term/word/date from the material. Fill accepted_answers with 1-5 accepted variants (spelling/word forms).",
  numeric:
    "NUMERIC: a calculation whose result is a single number. Fill numeric_value, tolerance (absolute, e.g. 0.01 or 0.5) and unit (or empty).",
  mcq:
    "MULTIPLE CHOICE (warm-up): 4 options, plausible distractors built from misconceptions. Fill options, correct_indices (0-based) and multiple=true only if several are correct.",
  order:
    "ORDER: 4-6 steps/events/words that must be arranged. Fill sequence in the CORRECT order (it will be shuffled for the learner).",
  match:
    "MATCH: 3-5 pairs (term↔definition, word↔translation, date↔event, cause↔effect). Fill pairs with left/right.",
  code:
    "CODE (Python): a small function to write. Fill function_name, starter_code (signature + docstring, body `pass`), tests (3-5 items, args = JSON array of arguments, expected = JSON value), reference_solution (hidden).",
  open:
    "OPEN 'EXPLAIN WHY' (thinking): a question requiring a 2-5 sentence causal explanation, not a fact lookup. Fill reference_points (what a strong answer covers).",
  why_chain:
    "WHY-CHAIN (thinking): learner builds a chain of 2-4 'cause → effect' links. Fill start_event (the phenomenon/event that starts or ends the chain), chain_length (2-4) and reference_chain (the expected links, hidden).",
  argument:
    "ARGUMENT (thinking): a debatable question; learner writes thesis + 2 reasons + evidence from the material. Fill question and reference_points.",
  compare:
    "COMPARE (thinking): two phenomena/ideas to compare by criteria the learner chooses, then a conclusion. Fill item_a, item_b, reference_points (good criteria + insight).",
  source_analysis:
    "SOURCE ANALYSIS (thinking): quote or closely paraphrase a fragment of THE MATERIAL (do not invent sources) in source_fragment and say what is known about its origin in source_attribution (if unknown, say it's from the course material). Learner analyzes: author/origin, purpose, what to trust, what's missing. Fill reference_points.",
  what_if:
    "WHAT-IF (thinking): a counterfactual 'what would happen if…' scenario grounded in the material's causes. Fill scenario and reference_points.",
  find_error:
    "FIND THE ERROR (thinking): write a plausible but WRONG answer of 'another student' (2-4 sentences) built on one of the concept's misconceptions. Fill flawed_answer, misconception_index (0-based index in the concept's misconception list) and error_explanation (hidden). The task prompt asks to find and explain the error.",
  explain_levels:
    "EXPLAIN AT TWO LEVELS (thinking): learner explains one term twice: to a 10-year-old friend and on an exam. Fill term and reference_points.",
  concept_map:
    "CONCEPT MAP (thinking): 4-6 short node labels from the concept; learner connects them with arrows and labels each link ('caused', 'is part of', ...). Fill nodes and edges (reference, hidden).",
  predict:
    "PREDICT (thinking): learner first predicts the outcome, then reads a reveal fragment and explains why they were right or wrong. Fill setup (situation), question (what to predict), reveal (2-4 sentences from the material that show the real outcome) and expected (hidden).",
  debate:
    "DEBATE (thinking): a contested question within the material. Zina takes the position in ai_position and opens with opening_argument (2-3 sentences, grounded in the material). Learner defends the opposite view in 3 turns. Fill topic, ai_position, opening_argument and reference_points.",
  prompt_lab:
    "PROMPT LAB (thinking, AI prompting): learner must get a specific result from an AI by writing a prompt. Fill goal (concrete result, e.g. 'a 3-item checklist for…'), success_criteria (3-4 visible criteria), and reference_points (what a great prompt includes: goal, context, format, constraints, examples).",
};

const HintSchema = z.object({
  level: z.number().int().describe("1 = light nudge, 2 = stronger, 3 = almost an example"),
  kind: z.enum(HINT_KINDS),
  text: z.string(),
});

const GenTaskSchema = z.object({
  prompt: z.string().describe("the task statement shown to the learner (no answer inside)"),
  hints: z.array(HintSchema).describe("exactly 6 hints: 2 per level (levels 1,1,2,2,3,3), two DIFFERENT kinds per level"),
  similar_task: z
    .object({
      prompt: z.string().describe("a SIMILAR but different task (other example/numbers/event)"),
      steps: z.array(z.string()).describe("3-5 worked steps solving the similar task"),
      answer_summary: z.string(),
    })
    .describe("worked example of a similar task for the 'honest exit'"),
  reference_points: z.array(z.string()).describe("2-4 points a strong answer covers (hidden from learner)"),
  options: z.array(z.string()).optional(),
  correct_indices: z.array(z.number().int()).optional(),
  multiple: z.boolean().optional(),
  accepted_answers: z.array(z.string()).optional(),
  numeric_value: z.number().optional(),
  tolerance: z.number().optional(),
  unit: z.string().optional(),
  sequence: z.array(z.string()).optional(),
  pairs: z.array(z.object({ left: z.string(), right: z.string() })).optional(),
  start_event: z.string().optional(),
  chain_length: z.number().int().optional(),
  reference_chain: z.array(z.string()).optional(),
  question: z.string().optional(),
  item_a: z.string().optional(),
  item_b: z.string().optional(),
  source_fragment: z.string().optional(),
  source_attribution: z.string().optional(),
  scenario: z.string().optional(),
  flawed_answer: z.string().optional(),
  misconception_index: z.number().int().optional(),
  error_explanation: z.string().optional(),
  term: z.string().optional(),
  nodes: z.array(z.string()).optional(),
  edges: z.array(z.object({ from: z.string(), to: z.string(), label: z.string() })).optional(),
  setup: z.string().optional(),
  reveal: z.string().optional(),
  expected: z.string().optional(),
  topic: z.string().optional(),
  ai_position: z.string().optional(),
  opening_argument: z.string().optional(),
  goal: z.string().optional(),
  success_criteria: z.array(z.string()).optional(),
  function_name: z.string().optional(),
  starter_code: z.string().optional(),
  tests: z.array(z.object({ args: z.string(), expected: z.string() })).optional(),
  reference_solution: z.string().optional(),
});
type GenTask = z.infer<typeof GenTaskSchema>;


/** Only the fields a type needs — keeps the JSON schema small (Gemini limits schema complexity). */
const TYPE_FIELDS: Record<TaskType, (keyof GenTask)[]> = {
  short: ["accepted_answers"],
  numeric: ["numeric_value", "tolerance", "unit"],
  mcq: ["options", "correct_indices", "multiple"],
  order: ["sequence"],
  match: ["pairs"],
  code: ["function_name", "starter_code", "tests", "reference_solution"],
  open: [],
  why_chain: ["start_event", "chain_length", "reference_chain"],
  argument: ["question"],
  compare: ["item_a", "item_b"],
  source_analysis: ["source_fragment", "source_attribution"],
  what_if: ["scenario"],
  find_error: ["flawed_answer", "misconception_index", "error_explanation"],
  explain_levels: ["term"],
  concept_map: ["nodes", "edges"],
  predict: ["setup", "question", "reveal", "expected"],
  debate: ["topic", "ai_position", "opening_argument"],
  prompt_lab: ["goal", "success_criteria"],
};

/** One slot per task, each with the REQUIRED fields of its own type (no unions — Gemini-friendly). */
function tasksSchemaFor(types: TaskType[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  types.forEach((t, i) => {
    const keys = ["prompt", "hints", "similar_task", "reference_points", ...(TYPE_FIELDS[t] as string[])];
    const mask = Object.fromEntries(keys.map((k) => [k, true])) as Record<string, true>;
    const req = Object.fromEntries((TYPE_FIELDS[t] as string[]).map((k) => [k, true])) as Record<string, true>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    shape[`task_${i + 1}`] = (GenTaskSchema as any).pick(mask).required(req).describe(`task ${i + 1}: type "${t}"`);
  });
  return z.object(shape);
}

export interface TaskSecrets {
  type: TaskType;
  reference_points: string[];
  similar_task: { prompt: string; steps: string[]; answer_summary: string };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  answer: Record<string, any>;
}

export interface ConceptInput {
  id: string;
  title: string;
  explanation: string;
  key_points: { id: string; text: string }[];
  misconceptions: { id: string; text: string }[];
}

export async function buildConceptTasks(input: {
  courseTitle: string;
  subject: Subject;
  locale: Locale;
  material: string;
  concept: ConceptInput;
  types: TaskType[];
}): Promise<Task[]> {
  const { concept } = input;
  const tasks: Task[] = [];
  let missing = [...input.types];
  for (let round = 0; round < 2 && missing.length; round++) {
    const types = missing;
    const guide = types.map((t, i) => `task_${i + 1}: type="${t}". ${TYPE_GUIDE[t]}`).join("\n");
    const out = (await aiObject({
      tier: "smart",
      locale: input.locale,
      name: "concept_tasks",
      schema: tasksSchemaFor(types),
      maxOutputTokens: 7000,
      prompt: `Course: "${input.courseTitle}" (subject: ${input.subject}).
Concept: "${concept.title}"
Explanation: ${concept.explanation}
Key points:
${concept.key_points.map((k, i) => `${i + 1}. ${k.text}`).join("\n")}
Misconceptions (0-based):
${concept.misconceptions.map((m, i) => `${i}. ${m.text}`).join("\n")}

Create exactly ${types.length} task(s):
${guide}

Rules:
- Tasks must make the learner THINK (reason, connect, argue, explain in own words) — not copy from the text.
- Ground every fact in the material below; do not invent facts, dates or numbers.
- The task prompt never contains the answer. Hints never contain the answer either: they ask, point, decompose or show a SIMILAR case.
- Hint kinds: socratic (guiding question), focus (look at paragraph/date/word), decompose (2-3 sub-questions), analogy, counterexample, contrast, perspective (how would a merchant/ruler/author see it), misconception_mirror (show a common mistake and ask why it's wrong), scaffold (a sentence starter like "The main reason was …, because …"), source_pointer (a short quote from the material to lean on), similar_example (ONLY level 3: a solved SIMILAR case). Use 2 different kinds per level.
- Write everything the learner sees in the output language.

MATERIAL:
"""
${clip(input.material, 9000)}
"""`,
    })) as Record<string, GenTask | undefined>;
    const stillMissing: TaskType[] = [];
    types.forEach((type, i) => {
      const g = out[`task_${i + 1}`];
      const norm = g ? normalizeTask(type, g, concept) : null;
      if (!g || !norm) {
        console.warn(`[zina build] invalid ${type} task (round ${round})`);
        stillMissing.push(type);
        return;
      }
      const id = uid("t");
      tasks.push({
        id,
        concept_id: concept.id,
        type,
        prompt: g.prompt,
        payload: norm.payload,
        hints: normalizeHints(g.hints ?? []),
        sealed: seal(
          {
            type,
            reference_points: g.reference_points ?? [],
            similar_task: g.similar_task,
            answer: norm.answer,
          } satisfies TaskSecrets,
          id,
        ),
      });
    });
    missing = stillMissing;
  }
  if (!tasks.length) throw new AiError("ai_invalid", "No valid tasks generated");
  // keep the planned order
  return input.types.flatMap((t) => tasks.filter((x) => x.type === t)).filter((x, i, arr) => arr.indexOf(x) === i);
}

function normalizeHints(hints: GenTask["hints"]): Hint[] {
  const out: Hint[] = [];
  for (const level of [1, 2, 3] as const) {
    const lv = hints.filter((h) => h.level === level);
    const seen = new Set<HintKind>();
    for (const h of lv) {
      if (seen.has(h.kind)) continue;
      if (h.kind === "similar_example" && level !== 3) continue;
      seen.add(h.kind);
      out.push({ level, kind: h.kind, text: h.text });
      if (seen.size >= 2) break;
    }
  }
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeTask(type: TaskType, g: GenTask, concept: ConceptInput): { payload: Record<string, any>; answer: Record<string, any> } | null {
  switch (type) {
    case "short":
      if (!g.accepted_answers?.length) return null;
      return { payload: {}, answer: { accepted: g.accepted_answers } };
    case "numeric":
      if (typeof g.numeric_value !== "number") return null;
      return {
        payload: { unit: g.unit || "" },
        answer: { value: g.numeric_value, tolerance: Math.abs(g.tolerance ?? 0) || Math.max(Math.abs(g.numeric_value) * 0.01, 0.01), unit: g.unit || "" },
      };
    case "mcq": {
      if (!g.options || g.options.length < 2 || !g.correct_indices?.length) return null;
      const idx = g.options.map((_, i) => i);
      const order = shuffle(idx);
      const options = order.map((i) => g.options![i]);
      const correct = g.correct_indices.map((ci) => order.indexOf(ci)).filter((x) => x >= 0);
      if (!correct.length) return null;
      return { payload: { options, multiple: correct.length > 1 || !!g.multiple }, answer: { correct } };
    }
    case "order": {
      const seq = g.sequence ?? [];
      if (seq.length < 3) return null;
      let order = shuffle(seq.map((_, i) => i));
      if (order.every((v, i) => v === i)) order = [...order.slice(1), order[0]];
      const items = order.map((i) => seq[i]);
      // correct: indices into `items` in the right sequence
      const correct = seq.map((_, i) => order.indexOf(i));
      return { payload: { items }, answer: { correct } };
    }
    case "match": {
      const pairs = g.pairs ?? [];
      if (pairs.length < 2) return null;
      let order = shuffle(pairs.map((_, i) => i));
      if (order.every((v, i) => v === i)) order = [...order.slice(1), order[0]];
      const right = order.map((i) => pairs[i].right);
      const map = pairs.map((_, i) => order.indexOf(i));
      return { payload: { left: pairs.map((p) => p.left), right }, answer: { map } };
    }
    case "code":
      if (!g.function_name || !g.tests?.length) return null;
      return {
        payload: {
          language: "python",
          function_name: g.function_name,
          starter_code: g.starter_code || `def ${g.function_name}():\n    pass\n`,
          tests: g.tests.slice(0, 6),
        },
        answer: { reference_solution: g.reference_solution || "" },
      };
    case "open":
      return { payload: { min_sentences: 2, max_sentences: 5 }, answer: {} };
    case "why_chain":
      return {
        payload: { start: g.start_event || g.question || "", links: Math.min(4, Math.max(2, g.chain_length ?? 3)) },
        answer: { chain: g.reference_chain ?? [] },
      };
    case "argument":
      return { payload: { question: g.question || "" }, answer: {} };
    case "compare":
      if (!g.item_a || !g.item_b) return null;
      return { payload: { a: g.item_a, b: g.item_b }, answer: {} };
    case "source_analysis":
      if (!g.source_fragment) return null;
      return { payload: { source: g.source_fragment, attribution: g.source_attribution || "" }, answer: {} };
    case "what_if":
      return { payload: { scenario: g.scenario || g.question || "" }, answer: {} };
    case "find_error": {
      if (!g.flawed_answer) return null;
      const mi = g.misconception_index ?? 0;
      const mis = concept.misconceptions[mi] ?? concept.misconceptions[0];
      return {
        payload: { other_answer: g.flawed_answer, misconception_id: mis?.id ?? null },
        answer: { error: g.error_explanation || mis?.text || "" },
      };
    }
    case "explain_levels":
      return { payload: { term: g.term || concept.title }, answer: {} };
    case "concept_map":
      if (!g.nodes || g.nodes.length < 3) return null;
      return { payload: { nodes: g.nodes.slice(0, 6) }, answer: { edges: g.edges ?? [] } };
    case "predict":
      if (!g.reveal) return null;
      return { payload: { setup: g.setup || "", question: g.question || "", reveal: g.reveal }, answer: { expected: g.expected || "" } };
    case "debate":
      return {
        payload: { topic: g.topic || g.question || "", ai_position: g.ai_position || "", opening: g.opening_argument || "" },
        answer: {},
      };
    case "prompt_lab":
      if (!g.goal) return null;
      return { payload: { goal: g.goal, success_criteria: g.success_criteria ?? [] }, answer: {} };
  }
}
