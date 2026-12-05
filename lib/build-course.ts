"use client";

import { api, ApiError, conceptCtx } from "./api";
import { useZina } from "./store";
import { typePlan } from "./plan";
import type { Concept, Course, Locale, Subject, Task } from "./types";
import { uid } from "./utils";

interface OutlineResp {
  title: string;
  subject: Subject;
  summary: string;
  concepts: Concept[];
  source_text: string;
  cached?: boolean;
}

const running = new Set<string>();

/** Step 1: outline (fast, opens the course). Step 2: tasks per concept, 2 at a time, filled in progressively. */
export async function createCourse(input: {
  text?: string;
  fileBase64?: string;
  fileName?: string;
  sourceLanguage: string;
  locale: Locale;
  sampleId?: string;
}): Promise<string> {
  const outline = await api<OutlineResp>("/api/build/outline", input);
  const course: Course = {
    id: uid("course"),
    title: outline.title,
    summary: outline.summary,
    subject: outline.subject,
    source_text: outline.source_text,
    source_language: input.sourceLanguage,
    locale: input.locale,
    created_at: new Date().toISOString(),
    concepts: outline.concepts.map((c) => ({ ...c, tasks: [], status: "pending" })),
    visibility: "private",
    origin: input.sampleId ? "sample" : "upload",
    sample_id: input.sampleId,
  };
  useZina.getState().upsertCourse(course);
  void buildTasks(course.id);
  return course.id;
}

export async function buildTasks(courseId: string, onlyConceptId?: string) {
  const key = courseId + (onlyConceptId ?? "");
  if (running.has(key)) return;
  running.add(key);
  try {
    const course = useZina.getState().courses[courseId];
    if (!course) return;
    const plan = typePlan(course.subject, course.concepts.length);
    const queue = course.concepts
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => (onlyConceptId ? c.id === onlyConceptId : c.status !== "ready"));
    const worker = async () => {
      while (queue.length) {
        const { c, i } = queue.shift()!;
        const st = useZina.getState();
        st.updateConcept(courseId, c.id, { status: "building", error: undefined });
        try {
          const r = await api<{ tasks: Task[] }>("/api/build/tasks", {
            courseTitle: course.title,
            subject: course.subject,
            locale: course.locale,
            material: course.source_text,
            concept: { id: c.id, ...conceptCtx(c) },
            types: plan[i],
            sampleId: course.sample_id,
            conceptIndex: i,
          });
          useZina.getState().updateConcept(courseId, c.id, { tasks: r.tasks, status: "ready" });
        } catch (e) {
          useZina.getState().updateConcept(courseId, c.id, {
            status: "error",
            error: e instanceof ApiError ? e.code : "server_error",
          });
        }
      }
    };
    await Promise.all([worker(), worker()]);
  } finally {
    running.delete(key);
  }
}
