import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AiError, aiObject, clip, systemPrompt } from "./core";
import { BadRequest } from "./route";
import type { ConceptCtx } from "./check";
import { seal, unseal } from "@/lib/seal";
import type { Locale } from "@/lib/types";

/* «Будь учителем»: the learner grades a (generated) student answer with the thinking rubric, then compares with Zina. */

export const PEER_KEYS = ["accuracy", "reasoning", "evidence", "own_words", "depth"] as const;
export type PeerKey = (typeof PEER_KEYS)[number];
export type PeerScores = Record<PeerKey, number>;

interface PeerSecret {
  v: 1;
  question: string;
  answer: string;
  scores: PeerScores;
  reasons: Record<PeerKey, string>;
  improvement: string;
}

const aad = (id: string) => `peer:${id}`;

const CRITERIA_GUIDE: Record<PeerKey, string> = {
  accuracy: "no factual errors relative to the material, no misconception held",
  reasoning: "real links 'because / therefore', not just a list of facts",
  evidence: "relies on concrete facts, examples or quotes from the material",
  own_words: "explained in own words, not copied phrases from the material",
  depth: "causes, consequences, limits, another point of view",
};

const CRITERIA_NAMES: Record<Locale, Record<PeerKey, string>> = {
  ru: { accuracy: "Точность", reasoning: "Логика", evidence: "Опора", own_words: "Свои слова", depth: "Глубина" },
  uz: { accuracy: "Aniqlik", reasoning: "Mantiq", evidence: "Tayanch", own_words: "O'z so'zlari", depth: "Chuqurlik" },
  en: { accuracy: "Accuracy", reasoning: "Reasoning", evidence: "Evidence", own_words: "Own words", depth: "Depth" },
};

/** Weaknesses a real student answer often has; 1-2 are planted at random so every answer is different. */
const FLAWS = [
  { id: "misconception", text: "confidently states one of the concept's listed misconceptions as if it were true" },
  { id: "list", text: "lists correct facts but never links them with 'because / therefore' — no real reasoning" },
  { id: "no_evidence", text: "makes general claims without a single concrete fact, example or detail from the material" },
  { id: "copied", text: "copies one or two long phrases almost word for word from the material instead of explaining" },
  { id: "shallow", text: "stays on the surface: says what, but not why, what follows from it or what the limits are" },
  { id: "slip", text: "contains one wrong detail (a fact, name, number or sequence) that contradicts the material" },
  { id: "overreach", text: "jumps to a conclusion that does not follow from what was said (an overgeneralization)" },
  { id: "drift", text: "drifts away from the question halfway and answers a neighbouring question instead" },
] as const;

const STRENGTHS = [
  "a vivid example of the student's own",
  "one key idea stated clearly and correctly",
  "one genuinely good cause-and-effect link",
  "a relevant fact from the material used well",
  "an honest attempt to consider another point of view",
  "a clear structure (claim, then explanation)",
];

const VOICES = [
  "a 9th-grade school student",
  "a first-year university student",
  "an adult studying on their own in the evenings",
  "a confident student who writes quickly",
  "a careful student who hedges a lot",
];

function pick<T>(arr: readonly T[], n: number): T[] {
  const a = [...arr];
  const out: T[] = [];
  while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
  return out;
}

function clamp2(n: unknown): number {
  const v = Math.round(Number(n) || 0);
  return Math.max(0, Math.min(2, v));
}

const Criterion = z.object({
  score: z.number().int().describe("0 = absent or wrong, 1 = partly, 2 = fully"),
  reason: z.string().describe("ONE concrete sentence that points at the student's actual words and explains the score"),
});

const GenerateSchema = z.object({
  question: z
    .string()
    .describe("ONE thinking question (why / how / compare / what if / evaluate) about the concept, answerable in 4-8 sentences"),
  answer: z.string().describe("the student's answer, plain text, 4-8 sentences, written as the student, no headings or meta comments"),
  accuracy: Criterion,
  reasoning: Criterion,
  evidence: Criterion,
  own_words: Criterion,
  depth: Criterion,
  improvement: z
    .string()
    .describe("the single change that would improve THIS answer the most, 1-2 sentences, addressed to the student"),
});

export async function generatePeer(input: { concept: ConceptCtx; material: string; locale: Locale; avoid?: string[] }) {
  const mis = input.concept.misconceptions ?? [];
  const pool = FLAWS.filter((f) => f.id !== "misconception" || mis.length > 0);
  const flaws = pick(pool, Math.random() < 0.4 ? 1 : 2);
  const strengths = pick(STRENGTHS, Math.random() < 0.5 ? 1 : 2);
  const voice = pick(VOICES, 1)[0];

  const r = await aiObject({
    tier: "smart",
    locale: input.locale,
    name: "peer_generate",
    schema: GenerateSchema,
    temperature: 0.85,
    maxOutputTokens: 2200,
    system: systemPrompt(
      input.locale,
      "SPECIAL MODE «Be the teacher» (peer assessment): you write a SAMPLE student answer of mixed quality ON PURPOSE, so the learner can practise grading it with the rubric. This is not the learner's own task, so writing this answer is allowed. The answer must sound like a real student and contain the planted weaknesses; never mark or hint inside the answer where the weaknesses are.",
    ),
    prompt: `Concept: ${input.concept.title}
Concept summary: ${clip(input.concept.explanation, 1200)}
Key points: ${input.concept.key_points.map((k) => k.text).join(" | ")}
Misconceptions: ${mis.map((m) => m.text).join(" | ") || "none listed"}
${input.avoid?.length ? `Questions already used (ask something different): ${input.avoid.map((q) => clip(q, 200)).join(" | ")}` : ""}

MATERIAL (the question must be grounded in it; facts come from here):
"""
${clip(input.material, 6000)}
"""

1) Write ONE thinking question about this concept (not a recall question).
2) Write the answer of ${voice}. It is of MIXED quality:
   strengths to include: ${strengths.join("; ")};
   weaknesses to plant (real, tied to the concept): ${flaws.map((f) => f.text).join("; ")}.
   4-8 sentences, natural student language, first person is fine. No markdown, no headings.
3) Grade that answer honestly with the rubric, as a fair and experienced teacher would. Each criterion 0-2:
${PEER_KEYS.map((k) => `   - ${k}: ${CRITERIA_GUIDE[k]}`).join("\n")}
   The scores must reflect the planted weaknesses and the real strengths: do not punish criteria that are actually fine.
   Each reason is one concrete sentence about this answer.
4) improvement: the single most useful change for this answer.`,
  });

  const scores = Object.fromEntries(PEER_KEYS.map((k) => [k, clamp2(r[k]?.score)])) as PeerScores;
  const reasons = Object.fromEntries(PEER_KEYS.map((k) => [k, String(r[k]?.reason ?? "").trim()])) as Record<PeerKey, string>;
  const question = String(r.question ?? "").trim();
  const answer = String(r.answer ?? "").trim();
  if (!question || !answer) throw new AiError("ai_invalid", "peer_generate: empty question or answer");

  const peer_id = randomUUID();
  const secret: PeerSecret = { v: 1, question, answer, scores, reasons, improvement: String(r.improvement ?? "").trim() };
  return { question, answer, peer_id, sealed: seal(secret, aad(peer_id)) };
}

export function openPeer(sealed: string, peerId: string): PeerSecret {
  try {
    const s = unseal<PeerSecret>(sealed, aad(peerId));
    if (!s || s.v !== 1 || !s.scores) throw new Error("bad peer secret");
    return s;
  } catch {
    throw new BadRequest("peer_invalid");
  }
}

export async function comparePeer(input: {
  peerId: string;
  sealed: string;
  learner: { scores: PeerScores; comment: string };
  concept: ConceptCtx;
  locale: Locale;
}) {
  const s = openPeer(input.sealed, input.peerId);
  const per_criterion = PEER_KEYS.map((key) => {
    const learner = clamp2(input.learner.scores[key]);
    const ai = clamp2(s.scores[key]);
    // diff > 0: the learner was more lenient than Zina; diff < 0: stricter
    return { key, learner, ai, diff: learner - ai };
  });
  const meanAbs = per_criterion.reduce((a, p) => a + Math.abs(p.diff), 0) / per_criterion.length;
  const agreement = Math.round(100 - (meanAbs / 2) * 100);

  const names = CRITERIA_NAMES[input.locale] ?? CRITERIA_NAMES.ru;
  let feedback: string | null = null;
  let feedback_error: string | undefined;
  try {
    const r = await aiObject({
      tier: "fast",
      locale: input.locale,
      name: "peer_feedback",
      maxOutputTokens: 500,
      schema: z.object({
        feedback: z
          .string()
          .describe("2-3 sentences addressed to the learner about the quality of THEIR judgment and advice"),
      }),
      prompt: `The learner played the teacher: they graded a sample student answer with the rubric (0-2 per criterion) and wrote advice for the student. Comment on the learner's JUDGMENT, not on the student answer itself.
Concept: ${input.concept.title}
Question: ${clip(s.question, 500)}
Student answer: """${clip(s.answer, 2000)}"""

Per criterion (name: learner's grade vs reference grade — reference reason):
${per_criterion.map((p) => `- ${names[p.key]}: ${p.learner} vs ${p.ai} — ${s.reasons[p.key]}`).join("\n")}
Agreement: ${agreement}%
Reference main improvement: ${s.improvement}
Learner's advice to the student: """${clip(input.learner.comment, 1200) || "(none)"}"""

Write 2-3 sentences: where the learner was too lenient or too strict (name the criteria with the names above), what they noticed well (be specific), and whether their advice targets the most important problem. Friendly mentor tone, no numbers dump, no lecture.`,
    });
    feedback = String(r.feedback ?? "").trim() || null;
    if (!feedback) feedback_error = "ai_invalid";
  } catch (e) {
    // the comparison itself is deterministic: show it, and be honest that the comment could not be written
    if (!(e instanceof AiError)) throw e;
    feedback_error = e.code;
  }

  return {
    ai_scores: s.scores,
    reasons: s.reasons,
    improvement: s.improvement,
    agreement,
    per_criterion,
    feedback,
    ...(feedback_error ? { feedback_error } : {}),
  };
}
