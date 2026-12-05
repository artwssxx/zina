import { putJSON, removePath } from "@/lib/blob";
import {
  courseSummary,
  handle,
  HttpError,
  isSafeId,
  MAX_COURSE_BYTES,
  rateLimit,
  readJson,
  requireStorage,
  sanitizeCourse,
} from "../../_lib/http";
import { codeOrThrow, coursePath, loadMeta, MAX_CLASS_COURSES, publicMeta, requireTeacher, saveMeta } from "../../_lib/class";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

/** POST {course} (header x-teacher-key) → adds or replaces a course in the class. */
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    requireStorage();
    rateLimit(req, "class-course", 20);
    const code = codeOrThrow((await params).code);
    const meta = await loadMeta(code);
    requireTeacher(req, meta);
    const { data } = await readJson<{ course?: unknown }>(req, MAX_COURSE_BYTES + 16 * 1024);
    if (Buffer.byteLength(JSON.stringify(data.course ?? null), "utf8") > MAX_COURSE_BYTES) {
      throw new HttpError(413, "too_large", "Course is larger than 400 KB");
    }
    const course = sanitizeCourse(data.course);
    if (!isSafeId(course.id)) throw new HttpError(400, "bad_request", "invalid_id");
    if (!meta.course_ids.includes(course.id) && meta.course_ids.length >= MAX_CLASS_COURSES) {
      throw new HttpError(400, "too_many_courses", "Too many courses in this class");
    }
    await putJSON(coursePath(code, course.id), { ...course, visibility: "class", origin: "class" });
    if (!meta.course_ids.includes(course.id)) {
      meta.course_ids = [...meta.course_ids, course.id];
      await saveMeta(meta);
    }
    return { meta: publicMeta(meta), course: { ...courseSummary(course), concept_ids: course.concepts.map((k) => k.id) } };
  });
}

/** DELETE ?id=courseId (header x-teacher-key) → removes a course from the class. */
export async function DELETE(req: Request, { params }: Ctx) {
  return handle(async () => {
    requireStorage();
    rateLimit(req, "class-course", 20);
    const code = codeOrThrow((await params).code);
    const meta = await loadMeta(code);
    requireTeacher(req, meta);
    const id = new URL(req.url).searchParams.get("id");
    if (!isSafeId(id)) throw new HttpError(400, "bad_request", "invalid_id");
    meta.course_ids = meta.course_ids.filter((x) => x !== id);
    await saveMeta(meta);
    await removePath(coursePath(code, id));
    return { meta: publicMeta(meta) };
  });
}
