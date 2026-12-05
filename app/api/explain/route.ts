import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { explainConcept } from "@/lib/ai/modes";
import type { ConceptCtx } from "@/lib/ai/check";
import { EXPLAIN_MODES, type ExplainMode } from "@/lib/types";

export const maxDuration = 60;

interface Body {
  concept: ConceptCtx;
  mode: ExplainMode;
  material?: string;
  locale?: string;
}

export async function POST(req: Request) {
  return aiRoute<Body>(req, async (b) => {
    if (!b.concept || !EXPLAIN_MODES.includes(b.mode)) throw new BadRequest("bad_explain_request");
    return explainConcept({ concept: b.concept, mode: b.mode, material: b.material ?? "", locale: localeOf(b.locale) });
  });
}
