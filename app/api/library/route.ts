import { blobEnabled, getJSON, listPaths, putJSON } from "@/lib/blob";
import {
  courseSummary,
  handle,
  HttpError,
  isSafeId,
  mapLimit,
  MAX_COURSE_BYTES,
  randomToken,
  rateLimit,
  readJson,
  requireStorage,
  sameHash,
  sanitizeCourse,
  sha256,
  str,
} from "@/app/api/class/_lib/http";
import { LIB_COURSES, LIB_INDEX, publicEntry, type LibraryIndexEntry } from "./_lib";
import type { Course } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET → published course summaries (newest first). */
export async function GET(req: Request) {
  return handle(async () => {
    rateLimit(req, "library-get", 120);
    if (!blobEnabled()) return { courses: [], storage: false };
    const paths = await listPaths(LIB_INDEX, 500);
    const entries = await mapLimit(paths, 16, (p) => getJSON<LibraryIndexEntry>(p.pathname));
    const courses = entries
      .filter((e): e is LibraryIndexEntry => !!e && typeof e.id === "string")
      .map(publicEntry)
      .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
    return { courses, storage: true };
  });
}

interface PublishBody {
  course: unknown;
  /** present when updating an already published course */
  id?: string;
  editKey?: string;
}

/** POST {course, id?, editKey?} → publishes (or updates) a course. Returns {id, editKey?, summary}. */
export async function POST(req: Request) {
  return handle(async () => {
    requireStorage();
    rateLimit(req, "library-post", 10);
    const { data } = await readJson<PublishBody>(req, MAX_COURSE_BYTES + 16 * 1024);
    if (Buffer.byteLength(JSON.stringify(data.course ?? null), "utf8") > MAX_COURSE_BYTES) {
      throw new HttpError(413, "too_large", "Course is larger than 400 KB");
    }
    const clean = sanitizeCourse(data.course);
    const now = new Date().toISOString();

    let id: string;
    let editKey: string | undefined;
    let publishedAt = now;
    let editKeyHash: string;

    if (data.id !== undefined) {
      if (!isSafeId(data.id) || typeof data.editKey !== "string") throw new HttpError(400, "bad_request", "invalid_id");
      const prev = await getJSON<LibraryIndexEntry>(`${LIB_INDEX}${data.id}.json`);
      if (!prev) throw new HttpError(404, "not_found", "Course not found");
      if (!prev.editKeyHash || !sameHash(prev.editKeyHash, sha256(data.editKey))) {
        throw new HttpError(403, "forbidden", "Wrong edit key");
      }
      id = data.id;
      publishedAt = prev.published_at ?? now;
      editKeyHash = prev.editKeyHash;
    } else {
      id = `lib_${randomToken(9)}`;
      editKey = randomToken(24);
      editKeyHash = sha256(editKey);
    }

    const course: Course = { ...clean, id, published_id: id, visibility: "public", origin: "library" };
    const entry: LibraryIndexEntry = {
      ...courseSummary(course),
      owner_name: str(course.owner_name, 60),
      published_at: publishedAt,
      updated_at: now,
      editKeyHash,
    };
    await putJSON(`${LIB_COURSES}${id}.json`, course);
    await putJSON(`${LIB_INDEX}${id}.json`, entry);
    return { id, editKey, summary: publicEntry(entry) };
  });
}
