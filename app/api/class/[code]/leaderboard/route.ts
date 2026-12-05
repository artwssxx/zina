import { handle, HttpError, rateLimit, readJson, requireStorage } from "../../_lib/http";
import { codeOrThrow, currentWeeks, loadMembers, loadMeta, publicMeta, requireTeacher, saveMeta } from "../../_lib/class";
import type { LeaderboardResponse } from "../../_lib/types";
import { weekKey } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

/** GET ?member=id → weekly XP of opt-in members (only when the teacher enabled the leaderboard). No member ids leave the server. */
export async function GET(req: Request, { params }: Ctx) {
  return handle(async (): Promise<LeaderboardResponse> => {
    rateLimit(req, "class-leaderboard", 60);
    requireStorage();
    const code = codeOrThrow((await params).code);
    const meta = await loadMeta(code);
    const week = weekKey();
    if (!meta.leaderboard_enabled) return { enabled: false, week, rows: [] };
    const me = new URL(req.url).searchParams.get("member") ?? "";
    const weeks = currentWeeks();
    const members = (await loadMembers(code)).filter((m) => m.leaderboard_opt_in);
    const rows = members
      .map((m) => ({ name: m.name, xp: weeks.has(m.week) ? m.xp_week : 0, me: !!me && m.member_id === me }))
      .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
    let rank = 0;
    let prev = -1;
    return {
      enabled: true,
      week,
      rows: rows.map((r, i) => {
        if (r.xp !== prev) rank = i + 1;
        prev = r.xp;
        return { ...r, rank };
      }),
    };
  });
}

/** POST {enabled} (header x-teacher-key) → turns the class leaderboard on/off. */
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    requireStorage();
    rateLimit(req, "class-leaderboard-set", 20);
    const code = codeOrThrow((await params).code);
    const meta = await loadMeta(code);
    requireTeacher(req, meta);
    const { data } = await readJson<{ enabled?: unknown }>(req, 1024);
    if (typeof data.enabled !== "boolean") throw new HttpError(400, "bad_request", "enabled_required");
    meta.leaderboard_enabled = data.enabled;
    await saveMeta(meta);
    return { meta: publicMeta(meta) };
  });
}
