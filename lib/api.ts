"use client";

import { useZina } from "./store";

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** POST JSON to an internal AI route. Throws ApiError with a stable `code` (ai_unavailable, ai_quota, ai_key, rate_limited, bad_request, network...). */
export async function api<T>(path: string, body: unknown, opts: { signal?: AbortSignal } = {}): Promise<T> {
  const user = useZina.getState().profile.id;
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-zina-user": user },
      body: JSON.stringify(body),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("network", (e as Error).message, 0);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(d.error ?? (res.status === 504 ? "timeout" : "server_error"), d.message ?? res.statusText, res.status);
  }
  return data as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { "x-zina-user": useZina.getState().profile.id } });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(d.error ?? "server_error", d.message ?? res.statusText, res.status);
  }
  return data as T;
}

/** Concept context sent to AI routes (no task secrets — those travel sealed). */
export function conceptCtx(c: { title: string; explanation: string; key_points: { id: string; text: string }[]; misconceptions: { id: string; text: string }[] }) {
  return {
    title: c.title,
    explanation: c.explanation,
    key_points: c.key_points.map((k) => ({ id: k.id, text: k.text })),
    misconceptions: c.misconceptions.map((m) => ({ id: m.id, text: m.text })),
  };
}
