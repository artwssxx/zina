import "server-only";
import type { CourseSummary } from "@/app/api/class/_lib/http";

/** Stored at library/index/{id}.json. `editKeyHash` never leaves the server. */
export interface LibraryIndexEntry extends CourseSummary {
  published_at: string;
  updated_at: string;
  editKeyHash?: string;
}

export const LIB_INDEX = "library/index/";
export const LIB_COURSES = "library/courses/";

export function publicEntry(e: LibraryIndexEntry): Omit<LibraryIndexEntry, "editKeyHash"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { editKeyHash, ...rest } = e;
  return rest;
}
