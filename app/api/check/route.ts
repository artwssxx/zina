import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { checkAnswer, type ConceptCtx } from "@/lib/ai/check";
import type { Task } from "@/lib/types";

export const maxDuration = 60;

interface Body {
  task: Task;
  answer: unknown;
  concept: ConceptCtx;
  material?: string;
  locale?: string;
  priorAi?: string[];
  evidence?: string[];
}

export async function POST(req: Request) {
  return aiRoute<Body>(req, async (b) => {
    if (!b.task?.sealed) throw new BadRequest("task_required");
    return checkAnswer({
      task: b.task,
      answer: b.answer,
      concept: b.concept,
      material: b.material ?? "",
      locale: localeOf(b.locale),
      priorAi: (b.priorAi ?? []).slice(0, 20),
      evidence: (b.evidence ?? []).slice(0, 6),
    });
  });
}
