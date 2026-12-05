"use client";

import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { useZina } from "@/lib/store";
import { todayKey } from "@/lib/utils";

/** localStorage key of the persisted zustand store (lib/store.ts). */
export const STORE_KEY = "zina-v1";
const MAX_FILE = 20 * 1024 * 1024;

/** Downloads the persisted store as a JSON file. Returns false if there is nothing to export. */
export function exportProgress(): boolean {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
  } catch {
    return false;
  }
  if (!raw) return false;
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `zina-progress-${todayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

export interface ParsedProgress {
  data: { state: Record<string, unknown>; version: number };
  name: string;
  courses: number;
  xp: number;
}

export type ImportError = "not_json" | "not_zina" | "too_large" | "version";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Parses and validates an exported progress file (must be `{state:{profile:{id}}, version?}`). */
export async function parseProgressFile(file: File): Promise<{ ok: true; value: ParsedProgress } | { ok: false; error: ImportError }> {
  if (file.size > MAX_FILE) return { ok: false, error: "too_large" };
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: "not_json" };
  }
  if (!isRecord(data) || !isRecord(data.state) || !isRecord(data.state.profile) || typeof data.state.profile.id !== "string") {
    return { ok: false, error: "not_zina" };
  }
  if (data.version !== undefined && data.version !== 1) return { ok: false, error: "version" };
  const state = data.state;
  const profile = state.profile as Record<string, unknown>;
  return {
    ok: true,
    value: {
      data: { state, version: 1 },
      name: typeof profile.name === "string" ? profile.name : "",
      courses: isRecord(state.courses) ? Object.keys(state.courses).length : 0,
      xp: typeof profile.xp === "number" ? profile.xp : 0,
    },
  };
}

/** Replaces the local store with the imported one. Caller reloads / navigates afterwards. */
export async function applyProgress(p: ParsedProgress): Promise<{ ok: true } | { ok: false; error: ImportError }> {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(p.data));
  } catch {
    return { ok: false, error: "too_large" };
  }
  const profile = p.data.state.profile as Record<string, unknown>;
  if (isLocale(profile.ui_locale)) {
    document.cookie = `${LOCALE_COOKIE}=${profile.ui_locale}; path=/; max-age=31536000; samesite=lax`;
  }
  if (profile.theme === "light" || profile.theme === "dark" || profile.theme === "system") {
    try {
      localStorage.setItem("zina-theme", profile.theme);
    } catch {
      /* ignore */
    }
  }
  // load the imported state into memory so a late write from this tab cannot overwrite it before the reload
  await useZina.persist.rehydrate();
  return { ok: true };
}
