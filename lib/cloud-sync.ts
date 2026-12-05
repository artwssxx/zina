"use client";

import { create } from "zustand";
import { getSupabase, supabaseConfigured } from "./supabase";
import { useZina, type ZinaState } from "./store";

/**
 * Cloud sync for signed-in users: the local-first store is merged with the copy in Supabase (table user_state,
 * protected by RLS) on sign-in, then pushed after every change (debounced). Guests keep everything in the browser.
 */
export const useAuth = create<{
  status: "off" | "loading" | "guest" | "signed_in";
  email?: string;
  userId?: string;
  sync: "idle" | "syncing" | "synced" | "error";
  lastSync?: string;
}>(() => ({ status: supabaseConfigured() ? "loading" : "off", sync: "idle" }));

const KEYS = [
  "profile", "courses", "courseOrder", "attempts", "mastery", "notes", "xpEvents", "badges", "quests",
  "dialogs", "calibration", "counters", "explainCache", "classes",
] as const;
type Snapshot = Pick<ZinaState, (typeof KEYS)[number]>;

function snapshot(): Snapshot {
  const s = useZina.getState();
  return Object.fromEntries(KEYS.map((k) => [k, s[k]])) as Snapshot;
}

function mergeRecord<T>(a: Record<string, T> = {}, b: Record<string, T> = {}, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...b };
  for (const [k, v] of Object.entries(a)) out[k] = k in b ? pick(v, b[k]) : v;
  return out;
}

export function mergeState(l: Snapshot, r: Partial<Snapshot>): Snapshot {
  const courses = { ...(r.courses ?? {}), ...l.courses };
  const xp = new Map([...(r.xpEvents ?? []), ...l.xpEvents].map((e) => [e.id, e]));
  const cal = new Map([...(r.calibration ?? []), ...l.calibration].map((e) => [`${e.task_id}|${e.at}`, e]));
  const counters = { ...l.counters };
  const rc = r.counters;
  if (rc) {
    for (const [k, v] of Object.entries(rc)) {
      const key = k as keyof typeof counters;
      if (Array.isArray(v)) (counters[key] as unknown) = [...new Set([...(counters[key] as string[]), ...v])];
      else if (typeof v === "number") (counters[key] as unknown) = Math.max(counters[key] as number, v);
    }
  }
  const rp = r.profile;
  const base = rp && rp.xp > l.profile.xp ? rp : l.profile;
  const profile = {
    ...base,
    id: rp?.id ?? l.profile.id,
    name: l.profile.name || rp?.name || "",
    ui_locale: l.profile.ui_locale,
    theme: l.profile.theme,
    onboarded: true,
  };
  const classes = [...(r.classes ?? []), ...l.classes].filter((c, i, arr) => arr.findIndex((x) => x.code === c.code) === i);
  return {
    profile,
    courses,
    courseOrder: [...new Set([...l.courseOrder, ...(r.courseOrder ?? [])])].filter((id) => courses[id]),
    attempts: mergeRecord(l.attempts, r.attempts, (a, b) => (a.updated_at >= b.updated_at ? a : b)),
    mastery: mergeRecord(l.mastery, r.mastery, (a, b) => (a.score >= b.score ? a : b)),
    notes: mergeRecord(l.notes, r.notes, (a, b) => ({ ...b, ...a })),
    xpEvents: [...xp.values()].sort((a, b) => a.at.localeCompare(b.at)).slice(-1000),
    badges: { ...(r.badges ?? {}), ...l.badges },
    quests: r.quests && r.quests.date > l.quests.date ? r.quests : l.quests,
    dialogs: mergeRecord(l.dialogs, r.dialogs, (a, b) => (a.messages.length >= b.messages.length ? a : b)),
    calibration: [...cal.values()].sort((a, b) => a.at.localeCompare(b.at)).slice(-500),
    counters,
    explainCache: { ...(r.explainCache ?? {}), ...l.explainCache },
    classes,
  };
}

let started = false;
let pulled = false;
let applying = false;
let timer: ReturnType<typeof setTimeout> | undefined;

async function token(): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token ?? null;
}

async function push() {
  const { status } = useAuth.getState();
  if (status !== "signed_in") return;
  const t = await token();
  if (!t) return;
  useAuth.setState({ sync: "syncing" });
  try {
    const r = await fetch("/api/sync", {
      method: "PUT",
      headers: { "content-type": "application/json", authorization: `Bearer ${t}` },
      body: JSON.stringify(snapshot()),
    });
    const j = (await r.json().catch(() => ({}))) as { at?: string };
    useAuth.setState({ sync: r.ok ? "synced" : "error", lastSync: r.ok ? j.at : useAuth.getState().lastSync });
  } catch {
    useAuth.setState({ sync: "error" });
  }
}

async function pullAndMerge() {
  const t = await token();
  if (!t) return;
  useAuth.setState({ sync: "syncing" });
  try {
    const r = await fetch("/api/sync", { headers: { authorization: `Bearer ${t}` } });
    if (!r.ok) {
      useAuth.setState({ sync: "error" });
      return;
    }
    const j = (await r.json()) as { state: Partial<Snapshot> | null };
    if (j.state) {
      applying = true;
      useZina.setState(mergeState(snapshot(), j.state));
      applying = false;
    }
    pulled = true;
    await push();
  } catch {
    useAuth.setState({ sync: "error" });
  }
}

function schedulePush() {
  if (applying || !pulled || useAuth.getState().status !== "signed_in") return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void push(), 2500);
}

export function startCloudSync() {
  if (started) return;
  started = true;
  const sb = getSupabase();
  if (!sb) return;
  sb.auth.onAuthStateChange((event, session) => {
    if (session?.user) {
      const changedUser = useAuth.getState().userId !== session.user.id;
      useAuth.setState({ status: "signed_in", email: session.user.email ?? undefined, userId: session.user.id });
      if (changedUser || event === "SIGNED_IN") {
        pulled = false;
        // defer: don't call Supabase inside the auth callback
        setTimeout(() => void pullAndMerge(), 0);
      }
    } else {
      pulled = false;
      useAuth.setState({ status: "guest", email: undefined, userId: undefined, sync: "idle" });
    }
  });
  useZina.subscribe(() => schedulePush());
}

export async function signOut() {
  const sb = getSupabase();
  if (timer) clearTimeout(timer);
  await push().catch(() => {});
  await sb?.auth.signOut();
}

export function syncNow() {
  return pulled ? push() : pullAndMerge();
}
