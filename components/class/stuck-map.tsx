"use client";

import { AlertCircle, Lightbulb, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { MONO, SubjectIcon } from "@/components/progress/visuals";
import { EmptyState } from "@/components/ui/misc";
import { isStuck, type ConceptProgress, type OverviewResponse } from "@/app/api/class/_lib/types";
import { cn } from "@/lib/utils";

function cellTone(p: ConceptProgress | undefined) {
  if (!p) return "border border-dashed border-line-strong bg-transparent text-fg-faint";
  return [
    "border border-line-strong bg-bg-sunk text-fg-muted",
    "border border-primary/40 bg-primary/20 text-fg",
    "border border-primary/70 bg-primary/50 text-fg",
    "border-[1.5px] border-fg bg-accent text-[#2b1f00]",
  ][Math.max(0, Math.min(3, p.steps))];
}

function Legend() {
  const t = useTranslations("class.map");
  const items: { label: string; cls: string }[] = [
    { label: t("legend.none"), cls: "border border-dashed border-line-strong" },
    { label: t("legend.step", { n: 0 }), cls: "border border-line-strong bg-bg-sunk" },
    { label: t("legend.step", { n: 1 }), cls: "border border-primary/40 bg-primary/20" },
    { label: t("legend.step", { n: 2 }), cls: "border border-primary/70 bg-primary/50" },
    { label: t("legend.done"), cls: "border-[1.5px] border-fg bg-accent" },
    { label: t("legend.stuck"), cls: "border border-line-strong bg-bg-sunk ring-2 ring-error" },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-fg-muted">
      {items.map((i) => (
        <li key={i.label} className="inline-flex items-center gap-1.5">
          <span className={cn("size-3.5 rounded-[3px]", i.cls)} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** Concepts × members heatmap + "where they get stuck" insights (misconceptions with text, weakest rubric criteria). */
export function StuckMap({ data }: { data: OverviewResponse }) {
  const t = useTranslations("class.map");
  const tc = useTranslations("class.criteria");
  const { courses, members, aggregate } = data;

  if (!courses.length) return null;
  if (!members.length) {
    return <EmptyState icon={<Users />} title={t("noMembers.title")} body={t("noMembers.body")} />;
  }

  return (
    <div className="space-y-10">
      {courses.map((course) => {
        const insights = course.concepts
          .map((k) => ({ k, a: aggregate[k.id] }))
          .filter(({ a }) => a && (a.stuck > 0 || a.misconceptions.length > 0 || a.weak_criteria.length > 0))
          .sort((x, y) => y.a.stuck - x.a.stuck || y.a.misconceptions.length - x.a.misconceptions.length)
          .slice(0, 6);
        return (
          <section key={course.id} aria-label={course.title}>
            <div className="flex items-center gap-3">
              <SubjectIcon subject={course.subject} size="sm" />
              <h3 className="min-w-0 flex-1 truncate font-display text-lg font-semibold">{course.title}</h3>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border-[1.5px] border-line-strong scrollbar-thin">
              <table className="w-full border-collapse text-sm">
                <caption className="sr-only">{t("caption", { title: course.title })}</caption>
                <thead>
                  <tr className="border-b-[1.5px] border-line-strong bg-bg-soft">
                    <th scope="col" className={cn(MONO, "sticky left-0 z-10 min-w-48 bg-bg-soft px-4 py-3 text-left align-bottom text-fg-muted")}>
                      {t("concept")}
                    </th>
                    {members.map((m) => (
                      <th key={m.member_id} scope="col" className="px-1 pb-3 pt-3 align-bottom font-semibold">
                        <span className="mx-auto block max-h-28 truncate text-xs [writing-mode:vertical-rl] rotate-180" title={m.name}>
                          {m.name}
                        </span>
                      </th>
                    ))}
                    <th scope="col" className={cn(MONO, "px-4 py-3 text-right align-bottom text-fg-muted")}>
                      {t("stuckCol")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {course.concepts.map((k, i) => {
                    const a = aggregate[k.id];
                    return (
                      <tr key={k.id} className="border-t border-line">
                        <th scope="row" className="sticky left-0 z-10 max-w-64 bg-card px-4 py-2 text-left font-medium">
                          <span className="mr-2 font-mono text-[11px] tabular-nums text-fg-faint">{String(i + 1).padStart(2, "0")}</span>
                          <span className="line-clamp-2">{k.title}</span>
                        </th>
                        {members.map((m) => {
                          const p = m.concepts?.[k.id];
                          const stuck = isStuck(p);
                          const label = p
                            ? t("cellLabel", { name: m.name, steps: p.steps, hints: p.hints_used_total, fails: p.fails })
                            : t("cellNone", { name: m.name });
                          return (
                            <td key={m.member_id} className="px-1 py-1.5 text-center">
                              <span
                                title={label}
                                className={cn(
                                  "mx-auto grid size-8 place-items-center rounded-[5px] font-mono text-xs font-semibold tabular-nums",
                                  cellTone(p),
                                  stuck && "ring-2 ring-error",
                                )}
                              >
                                <span aria-hidden>{p ? (p.hints_used_total > 0 ? p.hints_used_total : "") : ""}</span>
                                <span className="sr-only">{label}</span>
                              </span>
                            </td>
                          );
                        })}
                        <td className="px-4 py-2 text-right tabular-nums">
                          {a?.stuck ? (
                            <span className="inline-flex items-center gap-1 rounded-md border-[1.5px] border-error px-1.5 py-px font-mono text-xs font-semibold text-error">
                              {a.stuck}
                            </span>
                          ) : (
                            <span className="text-fg-faint">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Legend />
              <p className="text-xs text-fg-faint">{t("cellHint")}</p>
            </div>

            <div className="mt-6">
              <h4 className="font-display text-base font-semibold">{t("insightsTitle")}</h4>
              {insights.length === 0 ? (
                <p className="mt-2 text-sm text-fg-muted">{t("noInsights")}</p>
              ) : (
                <ul className="mt-3 grid gap-3 lg:grid-cols-2">
                  {insights.map(({ k, a }) => (
                    <li key={k.id} className="rounded-xl border-[1.5px] border-line-strong bg-card p-4">
                      <p className="font-semibold leading-snug">{k.title}</p>
                      <p className="mt-1 font-mono text-[11px] text-fg-muted">
                        {t("insightStats", { stuck: a.stuck, started: a.started, hints: a.hints_total, avg: a.avg_steps })}
                      </p>
                      {a.misconceptions.length > 0 && (
                        <div className="mt-3">
                          <p className={cn(MONO, "flex items-center gap-1.5 text-error")}>
                            <AlertCircle className="size-3.5" aria-hidden /> {t("misconceptions")}
                          </p>
                          <ul className="mt-1.5 space-y-1.5">
                            {a.misconceptions.slice(0, 3).map((m) => (
                              <li key={m.id} className="flex gap-2 text-sm">
                                <span className="shrink-0 rounded-md border border-error/60 bg-error-soft px-1.5 font-mono text-[11px] font-semibold leading-5 text-error tabular-nums">
                                  {t("students", { n: m.count })}
                                </span>
                                <span className="leading-5">{m.text}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {a.weak_criteria.length > 0 && (
                        <div className="mt-3">
                          <p className={cn(MONO, "flex items-center gap-1.5 text-fg-faint")}>
                            <Lightbulb className="size-3.5" aria-hidden /> {t("weakCriteria")}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {a.weak_criteria.slice(0, 3).map((w) => (
                              <span key={w.key} className="rounded-md border border-line-strong bg-bg-soft px-2 py-0.5 text-xs font-semibold">
                                {tc(w.key)} · {w.count}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
