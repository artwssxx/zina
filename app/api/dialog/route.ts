import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { dialogTurn, judgeDebate, judgeSteelman } from "@/lib/ai/modes";
import type { ConceptCtx } from "@/lib/ai/check";
import type { DialogMessage } from "@/lib/types";

export const maxDuration = 60;

interface Body {
  action?: "turn" | "steelman" | "verdict";
  kind: "newbie" | "socratic" | "debate";
  level?: string;
  phase?: string;
  concept: ConceptCtx;
  material?: string;
  messages?: DialogMessage[];
  claim?: string;
  opening?: string;
  restatement?: string;
  locale?: string;
}

export async function POST(req: Request) {
  return aiRoute<Body>(req, async (b) => {
    const locale = localeOf(b.locale);
    if (!b.concept) throw new BadRequest("concept_required");
    const messages = (b.messages ?? []).slice(-24).map((m) => ({ ...m, content: String(m.content).slice(0, 3000) }));
    if (b.action === "steelman") {
      if (!b.restatement?.trim()) throw new BadRequest("restatement_required");
      return judgeSteelman({ claim: b.claim ?? "", opening: b.opening ?? "", restatement: b.restatement, locale });
    }
    if (b.action === "verdict") {
      return judgeDebate({ claim: b.claim ?? "", messages, concept: b.concept, locale });
    }
    if (!["newbie", "socratic", "debate"].includes(b.kind)) throw new BadRequest("bad_kind");
    return dialogTurn({ kind: b.kind, level: b.level, phase: b.phase, concept: b.concept, material: b.material ?? "", messages, locale, claim: b.claim });
  });
}
