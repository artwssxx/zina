import { aiRoute, BadRequest } from "@/lib/ai/route";
import { secretsOf } from "@/lib/ai/check";
import type { Task } from "@/lib/types";

interface Body {
  task: Task;
  hintsUsed: number;
  fails: number;
}

/** "Honest exit": a worked SIMILAR task (never the learner's own answer), only after 3 hints or 3 failed attempts. */
export async function POST(req: Request) {
  return aiRoute<Body>(req, async (b) => {
    if (!b.task?.sealed) throw new BadRequest("task_required");
    if ((b.hintsUsed ?? 0) < 3 && (b.fails ?? 0) < 3) throw new BadRequest("not_yet");
    const s = secretsOf(b.task);
    return { similar_task: s.similar_task };
  });
}
