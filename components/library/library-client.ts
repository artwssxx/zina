"use client";

import { ApiError } from "@/lib/api";
import { shareRequest, copyCourseLocally } from "@/lib/class-client";
import { useZina } from "@/lib/store";
import type { Course } from "@/lib/types";
import type { LibrarySummary } from "@/app/api/class/_lib/types";

export type { LibrarySummary };

const KEYS = "zina-publish-keys";
/** Server limit is 400 KB; leave a little room for the envelope. */
const LIMIT = 395 * 1024;

export function getEditKey(publishedId: string): string | null {
  try {
    const map = JSON.parse(localStorage.getItem(KEYS) || "{}") as Record<string, string>;
    return map[publishedId] ?? null;
  } catch {
    return null;
  }
}

function setEditKey(publishedId: string, key: string | null) {
  try {
    const map = JSON.parse(localStorage.getItem(KEYS) || "{}") as Record<string, string>;
    if (key) map[publishedId] = key;
    else delete map[publishedId];
    localStorage.setItem(KEYS, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function fetchLibrary() {
  return shareRequest<{ courses: LibrarySummary[]; storage: boolean }>("GET", "/api/library");
}

export function fetchLibraryCourse(id: string) {
  return shareRequest<Course>("GET", `/api/library/${encodeURIComponent(id)}`);
}

function bytes(v: unknown) {
  return new Blob([JSON.stringify(v)]).size;
}

/** Strips local-only fields and trims the material text if the course is over the size limit. */
export function prepareForSharing(course: Course, ownerName: string | undefined): Course | null {
  const out: Course = {
    ...course,
    owner_name: ownerName || undefined,
    concepts: course.concepts.filter((c) => c.status === "ready" && c.tasks.length > 0),
  };
  let size = bytes(out);
  while (size > LIMIT && out.source_text.length > 0) {
    const cut = Math.max(1024, size - LIMIT + 1024);
    out.source_text = out.source_text.slice(0, Math.max(0, out.source_text.length - cut));
    size = bytes(out);
  }
  return size > LIMIT ? null : out;
}

/** Publishes (or updates) a local course. Throws ApiError("too_large") if it cannot fit. */
export async function publishCourse(courseId: string, showName: boolean) {
  const s = useZina.getState();
  const course = s.courses[courseId];
  if (!course) throw new Error("course_not_found");
  const prepared = prepareForSharing(course, showName ? s.profile.name.trim() : undefined);
  if (!prepared) throw new ApiError("too_large", "Course is too large", 413);
  const prevId = course.published_id && course.origin !== "library" ? course.published_id : undefined;
  const editKey = prevId ? getEditKey(prevId) : null;
  const res = await shareRequest<{ id: string; editKey?: string }>(
    "POST",
    "/api/library",
    prevId && editKey ? { course: prepared, id: prevId, editKey } : { course: prepared },
  );
  if (res.editKey) setEditKey(res.id, res.editKey);
  s.updateCourse(courseId, (c) => ({ ...c, published_id: res.id, visibility: "public" }));
  return res.id;
}

export async function unpublishCourse(courseId: string) {
  const s = useZina.getState();
  const course = s.courses[courseId];
  const id = course?.published_id;
  if (!id) return;
  const key = getEditKey(id);
  if (!key) throw new Error("no_edit_key");
  await shareRequest("DELETE", `/api/library/${encodeURIComponent(id)}`, undefined, { "x-edit-key": key });
  setEditKey(id, null);
  s.updateCourse(courseId, (c) => ({ ...c, published_id: undefined, visibility: "private" }));
}

/** Returns the id of the local course for a library entry, copying it into the store if needed. */
export async function takeLibraryCourse(publishedId: string): Promise<string> {
  const existing = Object.values(useZina.getState().courses).find((c) => c.published_id === publishedId);
  if (existing) return existing.id;
  const course = await fetchLibraryCourse(publishedId);
  return copyCourseLocally(course, "library", { published_id: publishedId });
}
