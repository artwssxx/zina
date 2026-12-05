import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { runPromptLab } from "@/lib/ai/modes";

export const maxDuration = 60;

interface Body {
  goal: string;
  criteria?: string[];
  prompt: string;
  previous?: number;
  locale?: string;
}

export async function POST(req: Request) {
  return aiRoute<Body>(
    req,
    async (b) => {
      if (!b.prompt?.trim() || !b.goal) throw new BadRequest("prompt_required");
      return runPromptLab({ goal: b.goal, criteria: b.criteria ?? [], prompt: b.prompt.slice(0, 4000), previous: b.previous, locale: localeOf(b.locale) });
    },
    { limit: 15 },
  );
}
