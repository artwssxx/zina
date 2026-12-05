import { getJSON } from "@/lib/blob";
import type { Course } from "@/lib/types";
import { handle, HttpError, isSafeId, rateLimit, requireStorage } from "../../../_lib/http";
import { codeOrThrow, coursePath, loadMeta } from "../../../_lib/class";

export const dynamic = "force-dynamic";

/** GET → full course JSON of a class course (anyone who knows the class code). */
export async function GET(req: Request, { params }: { params: Promise<{ code: string; courseId: string }> }) {
  return handle(async () => {
    rateLimit(req, "class-course-get", 60);
    requireStorage();
    const p = await params;
    const code = codeOrThrow(p.code);
    if (!isSafeId(p.courseId)) throw new HttpError(400, "bad_request", "invalid_id");
    const meta = await loadMeta(code);
    if (!meta.course_ids.includes(p.courseId)) throw new HttpError(404, "not_found", "Course not found");
    const course = await getJSON<Course>(coursePath(code, p.courseId));
    if (!course) throw new HttpError(404, "not_found", "Course not found");
    return course;
  });
}
