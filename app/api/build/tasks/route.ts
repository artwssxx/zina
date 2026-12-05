import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { buildConceptTasks, type ConceptInput } from "@/lib/ai/build";
import { getJSON, putJSON } from "@/lib/blob";
import { SAMPLE_IDS } from "@/lib/samples";
import { SUBJECTS, TASK_TYPES, type Subject, type Task, type TaskType } from "@/lib/types";

export const maxDuration = 120;

interface Body {
  courseTitle: string;
  subject: string;
  locale?: string;
  material: string;
  concept: ConceptInput;
  types: string[];
  sampleId?: string;
  conceptIndex?: number;
}

export async function POST(req: Request) {
  return aiRoute<Body>(
    req,
    async (body) => {
      const locale = localeOf(body.locale);
      if (!body.concept?.id || !body.concept.title) throw new BadRequest("concept_required");
      const types = (body.types ?? []).filter((t): t is TaskType => (TASK_TYPES as readonly string[]).includes(t)).slice(0, 3);
      if (!types.length) throw new BadRequest("types_required");
      const subject: Subject = (SUBJECTS as readonly string[]).includes(body.subject) ? (body.subject as Subject) : "other";
      const sample = body.sampleId && (SAMPLE_IDS as readonly string[]).includes(body.sampleId) ? body.sampleId : null;
      const cacheKey = sample ? `samples/${sample}/${locale}/tasks-${body.concept.id}.json` : null;
      if (cacheKey) {
        const cached = await getJSON<{ tasks: Task[] }>(cacheKey);
        if (cached?.tasks?.length) return { tasks: cached.tasks, cached: true };
      }
      const tasks = await buildConceptTasks({
        courseTitle: body.courseTitle,
        subject,
        locale,
        material: body.material ?? "",
        concept: body.concept,
        types,
      });
      if (cacheKey) await putJSON(cacheKey, { tasks }).catch(() => {});
      return { tasks };
    },
    { limit: 30 },
  );
}
