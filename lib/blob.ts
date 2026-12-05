import "server-only";
import { put, get, list, del } from "@vercel/blob";

export function blobEnabled(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

export async function getJSON<T>(pathname: string): Promise<T | null> {
  if (!blobEnabled()) return null;
  try {
    const r = await get(pathname, { access: "private", useCache: false });
    if (!r) return null;
    return JSON.parse(await new Response(r.stream).text()) as T;
  } catch {
    return null;
  }
}

export async function putJSON(pathname: string, data: unknown): Promise<void> {
  if (!blobEnabled()) throw new Error("Storage is not configured");
  await put(pathname, JSON.stringify(data), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

export async function listPaths(prefix: string, limit = 200): Promise<{ pathname: string; uploadedAt: Date }[]> {
  if (!blobEnabled()) return [];
  const out: { pathname: string; uploadedAt: Date }[] = [];
  let cursor: string | undefined;
  do {
    const r = await list({ prefix, cursor, limit: Math.min(1000, limit) });
    out.push(...r.blobs.map((b) => ({ pathname: b.pathname, uploadedAt: b.uploadedAt })));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor && out.length < limit);
  return out;
}

export async function removePath(pathname: string) {
  if (!blobEnabled()) return;
  await del(pathname);
}
