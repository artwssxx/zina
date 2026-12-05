import "server-only";
import { z } from "zod";
import { aiObject, aiText, clip, systemPrompt } from "./core";
import type { ConceptCtx } from "./check";
import type { DialogMessage, ExplainMode, Locale } from "@/lib/types";

/* ------------------------------------------------------------ explain_concept */

const MODE_GUIDE: Record<ExplainMode, string> = {
  newbie: "Explain to a total beginner: very simple words, no terms (or each term explained), at most 5 sentences.",
  analogy: "Explain through one strong everyday analogy, then say clearly where the analogy breaks.",
  story: "Explain through a short story or real-life example (a scene with a person), then name the idea.",
  steps: "Explain step by step: a numbered list of 3-6 steps, each one short.",
  mistake: "Explain through a common mistake: show the typical wrong idea, why it seems right, and why it's wrong.",
  exam: "Explain strictly, as for an exam answer: precise terms, definitions, structure.",
  diagram:
    "Explain with a diagram. Provide ONE mermaid code block (```mermaid, flowchart TD or LR, max 10 nodes, short labels in quotes) OR a markdown table, plus 1-2 sentences.",
  local:
    "Explain through a local example from Uzbekistan / Central Asia (bazaar, mahalla, the Silk Road, plov, family budget, local cities…). Use only widely known, reliable facts; if a fact is uncertain, keep it generic. Do not invent statistics.",
};

export async function explainConcept(input: { concept: ConceptCtx; mode: ExplainMode; material: string; locale: Locale }) {
  return aiObject({
    tier: "smart",
    locale: input.locale,
    name: "explain_concept",
    schema: z.object({
      content: z.string().describe("markdown explanation"),
      check_question: z
        .string()
        .describe("a mini-task: 'Now you: explain in one sentence …' — asks the learner to restate the core idea"),
    }),
    maxOutputTokens: 2000,
    prompt: `${MODE_GUIDE[input.mode]}
Concept: ${input.concept.title}
Concept summary: ${input.concept.explanation}
Key points: ${input.concept.key_points.map((k) => k.text).join(" | ")}
Material (facts must come from here): """${clip(input.material, 6000)}"""
Formulas: use LaTeX with $...$ or $$...$$. No HTML.`,
  });
}

/* ------------------------------------------------------------------ dialogs */

const NEWBIE_LEVEL: Record<string, string> = {
  kid: "a curious 10-year-old: tiny words, asks 'but why?', gets lost with any term",
  classmate: "a classmate who missed the lesson: understands basics but needs connections and examples",
  skeptic: "a skeptic who argues: doubts every claim, asks for proof and counterexamples, politely pushes back",
};

export async function dialogTurn(input: {
  kind: "newbie" | "socratic" | "debate";
  level?: string;
  concept: ConceptCtx;
  material: string;
  messages: DialogMessage[];
  locale: Locale;
  claim?: string;
  phase?: string;
}) {
  const userTurns = input.messages.filter((m) => m.role === "user").length;
  const transcript = input.messages
    .filter((m) => m.role !== "system")
    .map((m) => `${m.role === "user" ? "LEARNER" : "ZINA"}: ${m.content}`)
    .join("\n");
  const ctx = `Concept: ${input.concept.title}\nKey points: ${input.concept.key_points.map((k, i) => `${i}. ${k.text}`).join(" | ")}\nMisconceptions: ${input.concept.misconceptions.map((m) => m.text).join(" | ")}\nMaterial: """${clip(input.material, 4000)}"""`;

  if (input.kind === "newbie") {
    const finish = userTurns >= 4;
    const persona = NEWBIE_LEVEL[input.level ?? "kid"] ?? NEWBIE_LEVEL.kid;
    return aiObject({
      tier: "fast",
      locale: input.locale,
      name: "newbie_turn",
      system: systemPrompt(
        input.locale,
        `ROLE-PLAY: you are NOT a teacher now. You play ${persona}. The learner must explain the concept to you. You never explain anything yourself and never correct with the right answer; you only ask naive clarifying questions that probe the key points the learner hasn't covered yet, or say what confused you. Stay in character, 1-3 short sentences.`,
      ),
      schema: z.object({
        reply: z.string().describe("in-character reply: a naive question or reaction"),
        covered_indices: z.array(z.number().int()).describe("key points explained so far (0-based)"),
        done: z.boolean(),
        passed: z.boolean().describe("only meaningful when done: did the newbie truly understand?"),
        why: z.string().describe("when done: 1-2 sentences out of character — why passed or not, and what was missing"),
      }),
      maxOutputTokens: 700,
      prompt: `${ctx}\n\nConversation so far:\n${transcript}\n\n${
        finish
          ? "This is the final turn: set done=true, decide passed (at least half of key points explained clearly and correctly) and write why. reply = a short in-character final reaction."
          : userTurns === 0
            ? "Start: in character, say you don't get the topic and ask the learner to explain it. done=false."
            : "Reply in character with ONE naive clarifying question about something still unclear. done=false unless everything is clearly explained (then done=true)."
      }`,
    });
  }

  if (input.kind === "socratic") {
    const finishing = userTurns >= 6 || input.phase === "conclude";
    return aiObject({
      tier: "fast",
      locale: input.locale,
      name: "socratic_turn",
      system: systemPrompt(
        input.locale,
        "SOCRATIC MODE: you ONLY ask questions. You never state facts, never confirm or explain, never give conclusions. Each reply is exactly one short question (it may start with a brief neutral echo of the learner's words like 'You say X —'). Lead from what the learner thinks to the key ideas through their own reasoning.",
      ),
      schema: z.object({
        question: z.string().describe("exactly one question, ends with a question mark"),
        ask_for_conclusion: z.boolean().describe("true when it's time for the learner to formulate the conclusion themselves"),
        conclusion_feedback: z.string().describe("only when the learner already wrote a conclusion: 1-2 sentences on how solid it is + a final question"),
        covered_indices: z.array(z.number().int()),
      }),
      maxOutputTokens: 500,
      prompt: `${ctx}\n\nDialog so far:\n${transcript || "(empty)"}\n\n${
        finishing
          ? "Time to conclude: if the learner hasn't written a conclusion, ask them to formulate the conclusion in their own words (ask_for_conclusion=true). If the last learner message IS their conclusion, fill conclusion_feedback."
          : userTurns === 0
            ? "Open with a question about what the learner already thinks about the concept."
            : "Ask the next question."
      }`,
    });
  }

  // debate
  return aiObject({
    tier: "fast",
    locale: input.locale,
    name: "debate_turn",
    system: systemPrompt(
      input.locale,
      `DEBATE MODE: you defend the position "${input.claim}" against the learner, politely but firmly, using the material. You never write the learner's arguments for them. 2-4 sentences per turn, one strong counter-argument and one pointed question.`,
    ),
    schema: z.object({ reply: z.string() }),
    maxOutputTokens: 500,
    prompt: `${ctx}\n\nDebate so far:\n${transcript}\n\nGive your next turn.`,
  });
}

/** Steelman: before rebutting, the learner restates the opponent's view in its strongest form. */
export async function judgeSteelman(input: { claim: string; opening: string; restatement: string; locale: Locale }) {
  return aiObject({
    tier: "fast",
    locale: input.locale,
    name: "steelman",
    schema: z.object({
      signature: z.number().int().describe("0-100: how willingly the opponent would sign under this restatement"),
      missing: z.string().describe("what the restatement weakened or left out (1 sentence)"),
      fair: z.boolean().describe("signature >= 70"),
    }),
    maxOutputTokens: 300,
    prompt: `Opponent's position: ${input.claim}\nOpponent's opening argument: ${input.opening}\nLearner's restatement of the opponent's view: """${input.restatement}"""\nWould the opponent agree this is a fair, strong version of their view (not a strawman)?`,
  });
}

export async function judgeDebate(input: { claim: string; messages: DialogMessage[]; concept: ConceptCtx; locale: Locale }) {
  const transcript = input.messages.map((m) => `${m.role === "user" ? "LEARNER" : "ZINA"}: ${m.content}`).join("\n");
  return aiObject({
    tier: "fast",
    locale: input.locale,
    name: "debate_verdict",
    schema: z.object({
      reasoning: z.number().int().describe("0-2 quality of the learner's reasoning"),
      evidence: z.number().int().describe("0-2 use of evidence from the material"),
      responsiveness: z.number().int().describe("0-2 did they answer the opponent's actual points"),
      strongest_argument: z.string(),
      weakest_spot: z.string(),
      one_question_to_go_deeper: z.string(),
    }),
    maxOutputTokens: 600,
    prompt: `Evaluate the QUALITY of the learner's arguments (not who 'won').\nZina's position: ${input.claim}\nConcept: ${input.concept.title}\n\n${transcript}`,
  });
}

/* --------------------------------------------------------------- prompt lab */

export async function runPromptLab(input: { goal: string; criteria: string[]; prompt: string; locale: Locale; previous?: number }) {
  const output = await aiText({
    tier: "fast",
    locale: input.locale,
    system:
      "You are a helpful general assistant inside a learning sandbox. Follow the user's prompt as written. Keep answers under 250 words. Refuse anything harmful, sexual, hateful or dangerous.",
    prompt: input.prompt,
    maxOutputTokens: 300,
    temperature: 0.7,
  });
  const grade = await aiObject({
    tier: "fast",
    locale: input.locale,
    name: "prompt_rubric",
    schema: z.object({
      goal: z.number().int().describe("0-2 is the goal clear"),
      context: z.number().int().describe("0-2 relevant context/audience given"),
      format: z.number().int().describe("0-2 output format specified"),
      constraints: z.number().int().describe("0-2 constraints (length, tone, what to avoid)"),
      examples: z.number().int().describe("0-2 examples or reference style given"),
      goal_reached: z.boolean().describe("does the AI output satisfy the target result and criteria"),
      strongest_part: z.string(),
      improve_question: z.string().describe("ONE question that helps improve the prompt (do not write the prompt for them)"),
    }),
    maxOutputTokens: 600,
    prompt: `Target result: ${input.goal}\nSuccess criteria: ${input.criteria.join(" | ")}\nLearner's prompt: """${clip(input.prompt, 3000)}"""\nAI output: """${clip(output, 2500)}"""\nGrade the PROMPT by the rubric.`,
  });
  const total = [grade.goal, grade.context, grade.format, grade.constraints, grade.examples].map((x) => Math.max(0, Math.min(2, x))).reduce((a, b) => a + b, 0);
  return { output, grade, total, improved: typeof input.previous === "number" ? total > input.previous : false };
}

/* ------------------------------------------------------------ small judges */

export async function judgeReverseQuestion(input: { answer: string; question: string; concept: ConceptCtx; locale: Locale }) {
  return aiObject({
    tier: "fast",
    locale: input.locale,
    name: "reverse_question",
    schema: z.object({
      level: z.enum(["recall", "understanding", "deep"]).describe("recall = fact lookup; understanding = why/how; deep = transfer, cause-effect, comparison"),
      fits: z.boolean().describe("is the given answer actually a correct answer to the learner's question"),
      feedback: z.string().describe("1-2 sentences: what's good about the question"),
      push: z.string().describe("one suggestion phrased as a question to make the question deeper"),
    }),
    maxOutputTokens: 400,
    prompt: `Reverse question exercise. The answer is: "${input.answer}". The learner invented this question: """${input.question}"""\nConcept: ${input.concept.title}. Key points: ${input.concept.key_points.map((k) => k.text).join(" | ")}`,
  });
}

export async function judgeReflection(input: { firstGuess: string; now: string; concept: ConceptCtx; locale: Locale }) {
  return aiObject({
    tier: "fast",
    locale: input.locale,
    name: "reflection",
    schema: z.object({
      shift: z.string().describe("1-2 sentences, addressed to the learner: how their thinking changed from the first guess to now (be specific)"),
      still_open: z.string().describe("one question that is still worth thinking about"),
    }),
    maxOutputTokens: 400,
    prompt: `"I used to think… now I think…" reflection.\nConcept: ${input.concept.title}\nLearner's first guess (before studying): """${input.firstGuess}"""\nLearner's current understanding: """${input.now}"""`,
  });
}

export async function translateCourse<T>(input: { data: T; locale: Locale; schemaHint?: string }) {
  return aiObject({
    tier: "fast",
    locale: input.locale,
    name: "translate",
    schema: z.object({ json: z.string().describe("the same JSON with all human-readable string values translated") }),
    maxOutputTokens: 12000,
    prompt: `Translate every human-readable string value in this JSON into the output language. Keep keys, ids, numbers, code and markdown/LaTeX syntax unchanged. Return the JSON as a string.\n${JSON.stringify(input.data)}`,
  });
}
