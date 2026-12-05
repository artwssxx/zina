import "server-only";
import { NextResponse } from "next/server";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { blobEnabled } from "@/lib/blob";
import { isLocale } from "@/i18n/config";
import { SUBJECTS, type Course, type Subject } from "@/lib/types";
import type { CourseSummary } from "./types";

export type { CourseSummary };

/** Shared helpers for the library and class routes (server only). */

export class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message?: string) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
}

export async function handle(fn: () => Promise<unknown>): Promise<Response> {
  try {
    const out = await fn();
    return out instanceof Response ? out : NextResponse.json(out);
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.code, message: e.message }, { status: e.status });
    }
    console.error("[zina shared]", e);
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: "server_error", message: msg.slice(0, 300) }, { status: 500 });
  }
}

/* ------------------------------------------------------------ rate limit */

const buckets = new Map<string, number[]>();

export function rateLimit(req: Request, scope: string, limit: number, windowMs = 60_000) {
  const who = req.headers.get("x-zina-user") || req.headers.get("x-forwarded-for") || "anon";
  const id = `${scope}:${who}`;
  const now = Date.now();
  const arr = (buckets.get(id) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    buckets.set(id, arr);
    throw new HttpError(429, "rate_limited", "Too many requests");
  }
  arr.push(now);
  buckets.set(id, arr);
  if (buckets.size > 5000) buckets.clear();
}

/* ----------------------------------------------------------------- body */

export async function readJson<T>(req: Request, maxBytes: number): Promise<{ data: T; size: number }> {
  const text = await req.text();
  const size = Buffer.byteLength(text, "utf8");
  if (size > maxBytes) throw new HttpError(413, "too_large", `Body is larger than ${Math.round(maxBytes / 1024)} KB`);
  try {
    return { data: JSON.parse(text) as T, size };
  } catch {
    throw new HttpError(400, "bad_request", "Invalid JSON");
  }
}

export function requireStorage() {
  if (!blobEnabled()) throw new HttpError(503, "storage_unavailable", "Shared storage is not configured");
}

export function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
export function isSafeId(v: unknown): v is string {
  return typeof v === "string" && ID_RE.test(v);
}

/* --------------------------------------------------------------- crypto */

export function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

export function randomToken(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}

/** Unambiguous alphabet: no I, L, O, 0, 1. */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function randomCode(len = 6): string {
  let out = "";
  while (out.length < len) {
    for (const b of randomBytes(len * 2)) {
      // rejection sampling keeps the distribution uniform
      if (b < 256 - (256 % CODE_ALPHABET.length)) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
      if (out.length === len) break;
    }
  }
  return out;
}

export function normalizeCode(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const c = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.length !== 6) return null;
  for (const ch of c) if (!CODE_ALPHABET.includes(ch)) return null;
  return c;
}

/* --------------------------------------------------------------- course */

export const MAX_COURSE_BYTES = 400 * 1024;

/**
 * Minimal shape validation of a course coming from a browser. Keeps all fields (task secrets travel sealed with
 * AES-GCM, so nothing readable leaks); normalizes the few fields the UI relies on.
 */
export function sanitizeCourse(raw: unknown): Course {
  if (!isRecord(raw)) throw new HttpError(400, "bad_request", "course_required");
  const title = str(raw.title, 200);
  if (!title) throw new HttpError(400, "bad_request", "title_required");
  if (!Array.isArray(raw.concepts) || raw.concepts.length === 0 || raw.concepts.length > 80) {
    throw new HttpError(400, "bad_request", "concepts_required");
  }
  const concepts = raw.concepts.map((c, i) => {
    if (!isRecord(c) || !isSafeId(c.id) || typeof c.title !== "string") {
      throw new HttpError(400, "bad_request", "invalid_concept");
    }
    const tasks = Array.isArray(c.tasks) ? c.tasks.filter((t) => isRecord(t) && isSafeId(t.id)) : [];
    const status = c.status === "building" ? "pending" : c.status;
    return {
      ...c,
      order: typeof c.order === "number" ? c.order : i,
      key_points: Array.isArray(c.key_points) ? c.key_points : [],
      misconceptions: Array.isArray(c.misconceptions) ? c.misconceptions : [],
      tasks,
      status: tasks.length && status !== "error" ? "ready" : (status ?? "pending"),
    };
  });
  const subject = (SUBJECTS as readonly string[]).includes(raw.subject as string) ? (raw.subject as Subject) : "other";
  return {
    ...(raw as unknown as Course),
    title,
    summary: str(raw.summary, 1000),
    subject,
    locale: isLocale(raw.locale) ? raw.locale : "ru",
    source_text: typeof raw.source_text === "string" ? raw.source_text : "",
    source_language: str(raw.source_language, 20),
    owner_name: str(raw.owner_name, 60) || undefined,
    created_at: typeof raw.created_at === "string" ? raw.created_at : new Date().toISOString(),
    concepts: concepts as unknown as Course["concepts"],
  };
}

export function courseSummary(c: Course): CourseSummary {
  return {
    id: c.id,
    title: c.title,
    subject: c.subject,
    summary: c.summary ?? "",
    locale: c.locale,
    concepts: c.concepts.length,
    tasks: c.concepts.reduce((n, k) => n + (k.tasks?.length ?? 0), 0),
    owner_name: c.owner_name ?? "",
  };
}

/** Runs async jobs with a small concurrency limit. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const worker = async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
