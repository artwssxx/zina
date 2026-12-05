import { handle, rateLimit, requireStorage } from "../../_lib/http";
import { codeOrThrow, loadCourses, loadMembers, loadMeta, publicMeta, requireTeacher } from "../../_lib/class";
import { isStuck, type ClassCourseSlim, type ConceptAggregate, type OverviewResponse } from "../../_lib/types";

export const dynamic = "force-dynamic";

/** GET (header x-teacher-key) → class meta, slim course outlines, member progress and per-concept aggregates. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  return handle(async (): Promise<OverviewResponse> => {
    rateLimit(req, "class-overview", 60);
    requireStorage();
    const code = codeOrThrow((await params).code);
    const meta = await loadMeta(code);
    requireTeacher(req, meta);
    const [courses, members] = await Promise.all([loadCourses(code, meta.course_ids), loadMembers(code)]);

    const slim: ClassCourseSlim[] = courses.map((c) => ({
      id: c.id,
      title: c.title,
      subject: c.subject,
      concepts: [...c.concepts]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((k) => ({
          id: k.id,
          title: k.title,
          order: k.order ?? 0,
          misconceptions: (k.misconceptions ?? []).map((m) => ({ id: m.id, text: m.text })),
        })),
    }));

    const aggregate: Record<string, ConceptAggregate> = {};
    for (const course of slim) {
      for (const concept of course.concepts) {
        const texts = new Map(concept.misconceptions.map((m) => [m.id, m.text]));
        const mis = new Map<string, number>();
        const weak = new Map<string, number>();
        let started = 0;
        let done = 0;
        let stuck = 0;
        let steps = 0;
        let hints = 0;
        let fails = 0;
        for (const m of members) {
          const p = m.concepts?.[concept.id];
          if (!p) continue;
          started++;
          steps += p.steps;
          hints += p.hints_used_total;
          fails += p.fails;
          if (p.steps >= 3) done++;
          if (isStuck(p)) stuck++;
          for (const id of p.misconception_ids) mis.set(id, (mis.get(id) ?? 0) + 1);
          for (const k of p.weak_criteria) weak.set(k, (weak.get(k) ?? 0) + 1);
        }
        aggregate[concept.id] = {
          started,
          done,
          stuck,
          avg_steps: started ? Math.round((steps / started) * 10) / 10 : 0,
          hints_total: hints,
          fails_total: fails,
          misconceptions: [...mis.entries()]
            .filter(([id]) => texts.has(id))
            .map(([id, count]) => ({ id, text: texts.get(id) ?? "", count }))
            .sort((a, b) => b.count - a.count),
          weak_criteria: [...weak.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count),
        };
      }
    }

    members.sort((a, b) => a.name.localeCompare(b.name));
    return { meta: publicMeta(meta), courses: slim, members, aggregate };
  });
}
