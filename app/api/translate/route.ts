import { z } from "zod";
import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { aiObject } from "@/lib/ai/core";
import type { Concept } from "@/lib/types";

export const maxDuration = 120;

const ConceptT = z.object({
  title: z.string(),
  explanation: z.string(),
  key_points: z.array(z.object({ text: z.string(), stems: z.array(z.string()) })),
  misconceptions: z.array(z.string()),
  hook_question: z.string(),
  debate_claim: z.string(),
  reverse_answer: z.string(),
  tasks: z.array(z.object({ prompt: z.string(), payload_json: z.string(), hints: z.array(z.string()) })),
});

interface Body {
  concept?: Concept;
  head?: { title: string; summary: string };
  locale?: string;
}

export async function POST(req: Request) {
  return aiRoute<Body>(
    req,
    async (b) => {
      const locale = localeOf(b.locale);
      if (b.head) {
        return aiObject({
          tier: "fast",
          locale,
          name: "translate_head",
          schema: z.object({ title: z.string(), summary: z.string() }),
          maxOutputTokens: 500,
          prompt: `Translate into the output language, keep meaning exactly:\n${JSON.stringify(b.head)}`,
        });
      }
      const c = b.concept;
      if (!c?.id) throw new BadRequest("concept_required");
      const src = {
        title: c.title,
        explanation: c.explanation,
        key_points: c.key_points.map((k) => ({ text: k.text, stems: k.stems })),
        misconceptions: c.misconceptions.map((m) => m.text),
        hook_question: c.hook_question,
        debate_claim: c.debate_claim ?? "",
        reverse_answer: c.reverse_answer ?? "",
        tasks: c.tasks.map((t) => ({ prompt: t.prompt, payload_json: JSON.stringify(t.payload), hints: t.hints.map((h) => h.text) })),
      };
      const out = await aiObject({
        tier: "fast",
        locale,
        name: "translate_concept",
        schema: ConceptT,
        maxOutputTokens: 8000,
        prompt: `Translate all human-readable text of this learning concept into the output language. Keep markdown/LaTeX syntax, code, numbers and JSON keys unchanged. In payload_json translate only string VALUES (keep keys, numbers, code). "stems" must become 3-6 lowercase word stems in the OUTPUT language. Keep array lengths and order identical.\n${JSON.stringify(src)}`,
      });
      const tasks = c.tasks.map((t, i) => {
        const tr = out.tasks[i];
        let payload = t.payload;
        try {
          if (tr?.payload_json) payload = { ...t.payload, ...JSON.parse(tr.payload_json) };
        } catch {}
        return {
          ...t,
          prompt: tr?.prompt || t.prompt,
          payload,
          hints: t.hints.map((h, j) => ({ ...h, text: tr?.hints?.[j] || h.text })),
        };
      });
      const concept: Concept = {
        ...c,
        title: out.title,
        explanation: out.explanation,
        key_points: c.key_points.map((k, i) => ({ ...k, text: out.key_points[i]?.text || k.text, stems: out.key_points[i]?.stems?.map((s) => s.toLowerCase()) || k.stems })),
        misconceptions: c.misconceptions.map((m, i) => ({ ...m, text: out.misconceptions[i] || m.text })),
        hook_question: out.hook_question,
        debate_claim: out.debate_claim,
        reverse_answer: out.reverse_answer,
        tasks,
      };
      return { concept };
    },
    { limit: 20 },
  );
}
