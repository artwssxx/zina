import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Static replica of the teacher's stuck map (components/class/stuck-map.tsx) for the landing page, clearly marked as
 * an example. Cells pop in when the parent <Reveal> gets `.is-in`.
 */

type Cell = { s: number; h?: number; stuck?: boolean };
/** rows = concepts, cols = students. s: steps 0..3 (-1 = not started), h: hints used, stuck: many hints / fails. */
const GRID: Cell[][] = [
  [{ s: 3 }, { s: 3 }, { s: 3, h: 1 }, { s: 2 }, { s: 3 }, { s: 3 }],
  [{ s: 3 }, { s: 2, h: 1 }, { s: 3 }, { s: 1, h: 2 }, { s: 3 }, { s: 2 }],
  [{ s: 2, h: 1 }, { s: 0, h: 3, stuck: true }, { s: 2 }, { s: 0, h: 3, stuck: true }, { s: 1, h: 3, stuck: true }, { s: 2, h: 1 }],
  [{ s: 1 }, { s: -1 }, { s: 1 }, { s: -1 }, { s: 0 }, { s: 1 }],
];

function tone(s: number) {
  if (s < 0) return "border border-dashed border-line-strong text-fg-faint";
  return ["bg-bg-sunk text-fg-muted", "bg-primary/25 text-fg", "bg-primary/55 text-fg", "bg-accent text-[#2b1f00]"][Math.min(3, s)];
}

export function StuckMapDemo() {
  const t = useTranslations("landing.class.map");
  const students = t.raw("students") as string[];
  const concepts = t.raw("concepts") as string[];
  const stuckTotal = GRID[2].filter((c) => c.stuck).length;

  const cellLabel = (c: Cell) =>
    c.s < 0 ? t("legend.none") : c.stuck ? t("legend.stuck") : c.s >= 3 ? t("legend.done") : t("legend.progress");

  return (
    <div className="overflow-hidden rounded-2xl border-[1.5px] border-fg bg-card shadow-[6px_6px_0_0_var(--step)]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b-[1.5px] border-fg px-4 py-3 sm:px-5">
        <p className="font-display text-base font-semibold tracking-[-0.01em]">{t("title")}</p>
        <span className="text-sm text-fg-muted">{t("course")}</span>
        <span className="ml-auto inline-flex items-center gap-2">
          <span className="rounded bg-fg px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-bg">{t("example")}</span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-fg-faint">{t("code")}</span>
          <span className="rounded-md border-[1.5px] border-fg bg-bg-soft px-2 py-0.5 font-mono text-sm font-bold tracking-[0.18em]">K7M4QX</span>
        </span>
      </div>

      <div className="overflow-x-auto px-4 py-4 scrollbar-thin sm:px-5">
        <table className="w-full min-w-[30rem] border-collapse text-sm">
          <caption className="sr-only">{t("caption")}</caption>
          <thead>
            <tr>
              <th scope="col" className="pb-2 text-left font-mono text-[10px] font-medium uppercase tracking-wider text-fg-faint">
                {t("concept")}
              </th>
              {students.map((s) => (
                <th key={s} scope="col" className="pb-2 font-mono text-[11px] font-semibold text-fg-muted">
                  {s}
                </th>
              ))}
              <th scope="col" className="pb-2 pl-2 text-right font-mono text-[10px] font-medium uppercase tracking-wider text-fg-faint">
                {t("stuck")}
              </th>
            </tr>
          </thead>
          <tbody>
            {GRID.map((row, r) => {
              const stuckN = row.filter((c) => c.stuck).length;
              return (
                <tr key={r} className="border-t border-line">
                  <th scope="row" className="py-1.5 pr-3 text-left text-[13px] font-medium leading-tight">
                    <span className="mr-1.5 font-mono text-[10px] text-fg-faint">0{r + 1}</span>
                    {concepts[r]}
                  </th>
                  {row.map((c, k) => (
                    <td key={k} className="px-0.5 py-1.5">
                      <span
                        className={cn(
                          "zs-a mx-auto grid size-8 place-items-center rounded-md font-mono text-[11px] font-bold [.is-in_&]:animate-pop",
                          tone(c.s),
                          c.stuck && "ring-2 ring-error ring-offset-1 ring-offset-card",
                        )}
                        style={{ animationDelay: `${250 + (r * row.length + k) * 35}ms` }}
                      >
                        <span aria-hidden>{c.h ?? ""}</span>
                        <span className="sr-only">
                          {students[k]}: {cellLabel(c)}
                        </span>
                      </span>
                    </td>
                  ))}
                  <td className="py-1.5 pl-2 text-right">
                    {stuckN ? (
                      <span className="rounded-md bg-error-soft px-1.5 py-0.5 font-mono text-xs font-bold text-error">{stuckN}</span>
                    ) : (
                      <span className="font-mono text-fg-faint">·</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 px-4 pb-4 text-xs text-fg-muted sm:px-5">
        {(
          [
            ["done", "bg-accent"],
            ["progress", "bg-primary/55"],
            ["none", "border border-dashed border-line-strong"],
            ["stuck", "bg-bg-sunk ring-2 ring-error"],
          ] as const
        ).map(([k, cls]) => (
          <li key={k} className="inline-flex items-center gap-1.5">
            <span className={cn("size-3 rounded-[3px]", cls)} aria-hidden />
            {t(`legend.${k}`)}
          </li>
        ))}
        <li className="ml-auto font-mono text-[10.5px] text-fg-faint">{t("cellHint")}</li>
      </ul>

      <div className="grid gap-3 border-t-[1.5px] border-fg p-4 sm:grid-cols-[1.5fr_1fr] sm:p-5">
        <div className="rounded-lg border border-error/40 bg-error-soft p-3">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-error">{t("insight", { n: stuckTotal })}</p>
          <p className="mt-1 text-sm font-semibold leading-snug">{t("insightText")}</p>
          <p className="mt-1 text-xs text-fg-muted">{t("insightConcept")}</p>
        </div>
        <div className="rounded-lg border border-line-strong bg-bg-soft p-3">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">{t("weak")}</p>
          <p className="mt-1 text-sm font-semibold">{t("weakValue")}</p>
          <p className="mt-1 text-xs text-fg-muted">{t("weakNote")}</p>
        </div>
      </div>
    </div>
  );
}
