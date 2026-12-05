import { getJSON, removePath } from "@/lib/blob";
import { handle, HttpError, isSafeId, rateLimit, requireStorage, sameHash, sha256 } from "@/app/api/class/_lib/http";
import { LIB_COURSES, LIB_INDEX, type LibraryIndexEntry } from "../_lib";
import type { Course } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET → the full published course JSON. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    rateLimit(req, "library-course", 120);
    const { id } = await params;
    if (!isSafeId(id)) throw new HttpError(400, "bad_request", "invalid_id");
    const course = await getJSON<Course>(`${LIB_COURSES}${id}.json`);
    if (!course) throw new HttpError(404, "not_found", "Course not found");
    return course;
  });
}

/** DELETE (header x-edit-key) → unpublishes a course. Only the publisher holds the edit key. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    requireStorage();
    rateLimit(req, "library-delete", 20);
    const { id } = await params;
    if (!isSafeId(id)) throw new HttpError(400, "bad_request", "invalid_id");
    const key = req.headers.get("x-edit-key") ?? "";
    const entry = await getJSON<LibraryIndexEntry>(`${LIB_INDEX}${id}.json`);
    if (!entry) throw new HttpError(404, "not_found", "Course not found");
    if (!key || !entry.editKeyHash || !sameHash(entry.editKeyHash, sha256(key))) {
      throw new HttpError(403, "forbidden", "Wrong edit key");
    }
    await removePath(`${LIB_INDEX}${id}.json`);
    await removePath(`${LIB_COURSES}${id}.json`);
    return { ok: true };
  });
}
