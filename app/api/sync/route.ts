import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cloud copy of a signed-in learner's local-first state. The server checks the user's Supabase access token and
 * reads/writes ONLY `<user id>.json` in a private Storage bucket (no table or SQL setup needed).
 */
export const maxDuration = 30;
const BUCKET = "zina-state";
const MAX = 8_000_000;

let admin: SupabaseClient | null = null;
function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  admin ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

async function userId(req: Request, sb: SupabaseClient): Promise<string | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await sb.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}

export async function GET(req: Request) {
  const sb = getAdmin();
  if (!sb) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const uid = await userId(req, sb);
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await sb.storage.from(BUCKET).download(`${uid}.json`);
  if (error || !data) {
    const msg = error?.message ?? "";
    if (/not.?found|does not exist/i.test(msg) || (error as { status?: number } | null)?.status === 404 || msg === "{}" || !msg) {
      return NextResponse.json({ state: null });
    }
    return NextResponse.json({ error: "server_error", message: msg.slice(0, 200) }, { status: 500 });
  }
  try {
    return NextResponse.json({ state: JSON.parse(await data.text()) });
  } catch {
    return NextResponse.json({ state: null });
  }
}

export async function PUT(req: Request) {
  const sb = getAdmin();
  if (!sb) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const uid = await userId(req, sb);
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const text = await req.text();
  if (text.length > MAX) return NextResponse.json({ error: "too_large" }, { status: 413 });
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !parsed.profile) throw new Error("shape");
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const put = () => sb.storage.from(BUCKET).upload(`${uid}.json`, text, { upsert: true, contentType: "application/json" });
  let { error } = await put();
  if (error && /bucket not found/i.test(error.message)) {
    await sb.storage.createBucket(BUCKET, { public: false });
    ({ error } = await put());
  }
  if (error) return NextResponse.json({ error: "server_error", message: error.message.slice(0, 200) }, { status: 500 });
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
