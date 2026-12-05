import { courseSummary, handle, rateLimit, readJson, requireStorage } from "../_lib/http";
import { codeOrThrow, loadCourses, loadMeta, publicMeta } from "../_lib/class";
import type { JoinResponse } from "../_lib/types";

export const dynamic = "force-dynamic";

/** POST {code} → class meta (no secrets) + the class courses (summaries with concept ids). */
export async function POST(req: Request) {
  return handle(async (): Promise<JoinResponse> => {
    requireStorage();
    rateLimit(req, "class-join", 30);
    const { data } = await readJson<{ code?: unknown }>(req, 1024);
    const code = codeOrThrow(data.code);
    const meta = await loadMeta(code);
    const courses = await loadCourses(code, meta.course_ids);
    return {
      meta: publicMeta(meta),
      courses: courses.map((c) => ({ ...courseSummary(c), concept_ids: c.concepts.map((k) => k.id) })),
    };
  });
}
