import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { pickHint, type ConceptCtx } from "@/lib/ai/check";
import type { HintKind, Task } from "@/lib/types";

export const maxDuration = 60;

interface Body {
  task: Task;
  level: 1 | 2 | 3;
  shownKinds?: HintKind[];
  lastAnswer?: unknown;
  misconception?: string | null;
  concept: ConceptCtx;
  material?: string;
  locale?: string;
  another?: boolean;
}

export async function POST(req: Request) {
  return aiRoute<Body>(req, async (b) => {
    if (!b.task?.sealed || ![1, 2, 3].includes(b.level)) throw new BadRequest("bad_hint_request");
    return pickHint({
      task: b.task,
      level: b.level,
      shownKinds: b.shownKinds ?? [],
      lastAnswer: b.lastAnswer,
      misconception: b.misconception,
      concept: b.concept,
      material: b.material ?? "",
      locale: localeOf(b.locale),
      another: b.another,
    });
  });
}
