import "server-only";
import { NextResponse } from "next/server";
import { AiError } from "./core";
import { isLocale, type Locale } from "@/i18n/config";

const buckets = new Map<string, number[]>();
const WINDOW = 60_000;

function rateLimited(id: string, limit: number): boolean {
  const now = Date.now();
  const arr = (buckets.get(id) ?? []).filter((t) => now - t < WINDOW);
  if (arr.length >= limit) {
    buckets.set(id, arr);
    return true;
  }
  arr.push(now);
  buckets.set(id, arr);
  if (buckets.size > 5000) buckets.clear();
  return false;
}

export function localeOf(v: unknown): Locale {
  return isLocale(v) ? v : "ru";
}

/** Wraps an AI route: JSON body parsing, simple per-user rate limit, honest error responses. */
export async function aiRoute<T>(
  req: Request,
  fn: (body: T) => Promise<unknown>,
  opts: { limit?: number } = {},
): Promise<Response> {
  const user = req.headers.get("x-zina-user") || req.headers.get("x-forwarded-for") || "anon";
  if (rateLimited(user, opts.limit ?? 40)) {
    return NextResponse.json({ error: "rate_limited", message: "Too many requests" }, { status: 429 });
  }
  let body: T;
  try {
    body = (await req.json()) as T;
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Invalid JSON" }, { status: 400 });
  }
  try {
    const out = await fn(body);
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof AiError) {
      console.error("[zina ai]", e.code, e.message.slice(0, 500));
      return NextResponse.json({ error: e.code, message: e.message.slice(0, 300) }, { status: 503 });
    }
    if (e instanceof BadRequest) {
      return NextResponse.json({ error: "bad_request", message: e.message }, { status: 400 });
    }
    console.error("[zina]", e);
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: "server_error", message: msg.slice(0, 300) }, { status: 500 });
  }
}

export class BadRequest extends Error {}
