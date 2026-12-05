import { getJSON } from "@/lib/blob";
import { handle, HttpError, randomCode, randomToken, rateLimit, readJson, requireStorage, sha256, str } from "./_lib/http";
import { metaPath, publicMeta, saveMeta } from "./_lib/class";
import type { ClassMeta } from "./_lib/types";

export const dynamic = "force-dynamic";

/** POST {name, teacher_name} → creates a class. The teacher key is returned ONCE; only its sha256 is stored. */
export async function POST(req: Request) {
  return handle(async () => {
    requireStorage();
    rateLimit(req, "class-create", 6);
    const { data } = await readJson<{ name?: unknown; teacher_name?: unknown }>(req, 4096);
    const name = str(data.name, 80);
    if (!name) throw new HttpError(400, "bad_request", "name_required");

    let code = "";
    for (let i = 0; i < 6 && !code; i++) {
      const c = randomCode(6);
      if (!(await getJSON(metaPath(c)))) code = c;
    }
    if (!code) throw new HttpError(503, "server_error", "Could not allocate a class code");

    const teacherKey = randomToken(24);
    const meta: ClassMeta = {
      code,
      name,
      teacher_name: str(data.teacher_name, 60),
      teacherKeyHash: sha256(teacherKey),
      leaderboard_enabled: false,
      course_ids: [],
      created_at: new Date().toISOString(),
    };
    await saveMeta(meta);
    return { code, teacherKey, meta: publicMeta(meta) };
  });
}
