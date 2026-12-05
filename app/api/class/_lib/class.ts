import "server-only";
import { getJSON, listPaths, putJSON } from "@/lib/blob";
import type { Course } from "@/lib/types";
import { weekKey } from "@/lib/utils";
import { HttpError, mapLimit, normalizeCode, sameHash, sha256 } from "./http";
import type { ClassMeta, MemberProgress, PublicClassMeta } from "./types";

export const MAX_CLASS_COURSES = 20;
export const MAX_MEMBERS = 300;

export const metaPath = (code: string) => `classes/${code}/meta.json`;
export const coursePath = (code: string, id: string) => `classes/${code}/courses/${id}.json`;
export const memberPath = (code: string, id: string) => `classes/${code}/members/${id}.json`;
export const membersPrefix = (code: string) => `classes/${code}/members/`;

export function codeOrThrow(raw: unknown): string {
  const code = normalizeCode(raw);
  if (!code) throw new HttpError(400, "bad_code", "Invalid class code");
  return code;
}

export async function loadMeta(code: string): Promise<ClassMeta> {
  const meta = await getJSON<ClassMeta>(metaPath(code));
  if (!meta) throw new HttpError(404, "class_not_found", "Class not found");
  return meta;
}

export async function saveMeta(meta: ClassMeta) {
  await putJSON(metaPath(meta.code), meta);
}

export function publicMeta(m: ClassMeta): PublicClassMeta {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { teacherKeyHash, ...rest } = m;
  return rest;
}

export function requireTeacher(req: Request, meta: ClassMeta) {
  const key = req.headers.get("x-teacher-key") ?? "";
  if (!key || !sameHash(meta.teacherKeyHash, sha256(key))) {
    throw new HttpError(403, "forbidden", "Teacher key required");
  }
}

export async function loadCourses(code: string, ids: string[]): Promise<Course[]> {
  const list = await mapLimit(ids, 8, (id) => getJSON<Course>(coursePath(code, id)));
  return list.filter((c): c is Course => !!c && Array.isArray(c.concepts));
}

export async function loadMembers(code: string): Promise<MemberProgress[]> {
  const paths = await listPaths(membersPrefix(code), MAX_MEMBERS);
  const list = await mapLimit(paths, 16, (p) => getJSON<MemberProgress>(p.pathname));
  return list.filter((m): m is MemberProgress => !!m && typeof m.member_id === "string");
}

/** Week keys that can be "this week" somewhere in the world right now (UTC-12 … UTC+14). */
export function currentWeeks(): Set<string> {
  const now = Date.now();
  return new Set([weekKey(new Date(now - 12 * 3600_000)), weekKey(new Date(now)), weekKey(new Date(now + 14 * 3600_000))]);
}
