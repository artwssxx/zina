import { putJSON } from "@/lib/blob";
import { handle, HttpError, isRecord, isSafeId, rateLimit, readJson, requireStorage, str } from "../../_lib/http";
import { codeOrThrow, loadMeta, memberPath } from "../../_lib/class";
import { RUBRIC_KEYS, type ConceptProgress, type MemberProgress } from "../../_lib/types";

export const dynamic = "force-dynamic";

const WEEK_RE = /^\d{4}-W\d{2}$/;

function num(v: unknown, min: number, max: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : 0;
  return Math.max(min, Math.min(max, n));
}

function cleanConcepts(raw: unknown): Record<string, ConceptProgress> {
  const out: Record<string, ConceptProgress> = {};
  if (!isRecord(raw)) return out;
  for (const [id, v] of Object.entries(raw).slice(0, 400)) {
    if (!isSafeId(id) || !isRecord(v)) continue;
    out[id] = {
      steps: num(v.steps, 0, 3),
      hints_used_total: num(v.hints_used_total, 0, 999),
      fails: num(v.fails, 0, 999),
      misconception_ids: Array.isArray(v.misconception_ids) ? v.misconception_ids.filter(isSafeId).slice(0, 10) : [],
      weak_criteria: Array.isArray(v.weak_criteria)
        ? v.weak_criteria.filter((k): k is string => (RUBRIC_KEYS as readonly unknown[]).includes(k)).slice(0, 5)
        : [],
    };
  }
  return out;
}

/** POST progress summary from a student (no answers, only steps/hints/fails/misconception ids/weak criteria/weekly XP). */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return handle(async () => {
    requireStorage();
    rateLimit(req, "class-progress", 30);
    const code = codeOrThrow((await params).code);
    await loadMeta(code);
    const { data } = await readJson<Record<string, unknown>>(req, 120 * 1024);
    if (!isSafeId(data.member_id)) throw new HttpError(400, "bad_request", "member_id_required");
    const week = typeof data.week === "string" && WEEK_RE.test(data.week) ? data.week : "";
    const member: MemberProgress = {
      member_id: data.member_id,
      name: str(data.name, 60) || "—",
      leaderboard_opt_in: data.leaderboard_opt_in === true,
      week,
      xp_week: num(data.xp_week, 0, 100_000),
      concepts: cleanConcepts(data.concepts),
      updated_at: new Date().toISOString(),
    };
    await putJSON(memberPath(code, member.member_id), member);
    return { ok: true, updated_at: member.updated_at };
  });
}
