import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { judgeReflection, judgeReverseQuestion } from "@/lib/ai/modes";
import type { ConceptCtx } from "@/lib/ai/check";

export const maxDuration = 60;

interface Body {
  kind: "reverse_question" | "reflection";
  concept: ConceptCtx;
  answer?: string;
  question?: string;
  firstGuess?: string;
  now?: string;
  locale?: string;
}

export async function POST(req: Request) {
  return aiRoute<Body>(req, async (b) => {
    const locale = localeOf(b.locale);
    if (!b.concept) throw new BadRequest("concept_required");
    if (b.kind === "reverse_question") {
      if (!b.question?.trim()) throw new BadRequest("question_required");
      return judgeReverseQuestion({ answer: b.answer ?? "", question: b.question, concept: b.concept, locale });
    }
    if (b.kind === "reflection") {
      return judgeReflection({ firstGuess: b.firstGuess ?? "", now: b.now ?? "", concept: b.concept, locale });
    }
    throw new BadRequest("bad_kind");
  });
}
