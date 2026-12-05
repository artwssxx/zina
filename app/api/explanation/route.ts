import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { checkExplanation, type ConceptCtx } from "@/lib/ai/check";

export const maxDuration = 60;

interface Body {
  text: string;
  concept: ConceptCtx;
  locale?: string;
  context?: string;
  material?: string;
  priorAi?: string[];
}

export async function POST(req: Request) {
  return aiRoute<Body>(req, async (b) => {
    if (!b.text?.trim() || !b.concept) throw new BadRequest("text_required");
    return checkExplanation({ ...b, locale: localeOf(b.locale) });
  });
}
