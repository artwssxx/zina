"use client";

import { Check, ChevronDown, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { MONO } from "@/components/progress/visuals";
import type { KeyPoint } from "@/lib/types";
import { cn } from "@/lib/utils";

const BLUR_WIDTHS = [86, 68, 92, 58, 78, 72];

/** Ascending bars — one per idea; lit ones turn accent (the Zina staircase). */
export function IdeaStairs({
  total,
  covered,
  size = "md",
  className,
}: {
  total: number;
  covered: Set<number>;
  size?: "sm" | "md";
  className?: string;
}) {
  const maxH = size === "sm" ? 26 : 46;
  const minH = size === "sm" ? 7 : 10;
  const w = size === "sm" ? 9 : 14;
  return (
    <div className={cn("flex items-end", size === "sm" ? "gap-[3px]" : "gap-1", className)} aria-hidden>
      {Array.from({ length: total }, (_, i) => {
        const lit = covered.has(i);
        const h = total <= 1 ? maxH : minH + ((maxH - minH) * i) / (total - 1);
        return (
          <div
            key={`${i}-${lit ? "on" : "off"}`}
            className={cn(
              "origin-bottom rounded-t-[3px] transition-colors duration-500",
              lit ? "animate-step-in border-[1.5px] border-fg bg-accent" : "border-[1.5px] border-dashed border-line-strong",
            )}
            style={{ width: w, height: h }}
          />
        );
      })}
    </div>
  );
}

function IdeaList({ points, covered, tone }: { points: KeyPoint[]; covered: Set<number>; tone: "newbie" | "socratic" }) {
  const t = useTranslations("dialog.ideas");
  const n = points.length;
  const step = n > 1 ? Math.min(14, 72 / (n - 1)) : 0;
  return (
    // bottom-up: idea 1 is the lowest step
    <ol className="flex flex-col-reverse gap-2">
      {points.map((p, i) => {
        const lit = covered.has(i);
        return (
          <li key={`${p.id}-${lit ? "on" : "off"}`} style={{ marginLeft: i * step }}>
            {lit ? (
              <div className="flex animate-fade-up items-start gap-2.5 rounded-lg border-[1.5px] border-fg bg-accent-soft px-3 py-2.5">
                <span className="mt-0.5 grid size-6 shrink-0 animate-step-in place-items-center rounded-md border-[1.5px] border-fg bg-accent text-[#2b1f00]">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <p className={cn(MONO, "text-[#7a5600] dark:text-accent")}>
                    {t("idea", { n: i + 1 })}
                  </p>
                  <p className="text-sm leading-snug text-fg">{p.text}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-lg border-[1.5px] border-dashed border-line-strong bg-bg-soft px-3 py-2.5">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border border-line-strong bg-card text-fg-faint">
                  <Lock className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-fg-muted">
                    {t(tone === "socratic" ? "lockedSocratic" : "locked", { n: i + 1 })}
                  </p>
                  <div aria-hidden className="mt-1.5 select-none space-y-1 blur-[1.5px]">
                    <div className="h-2 rounded-[2px] bg-fg-faint/30" style={{ width: `${BLUR_WIDTHS[i % BLUR_WIDTHS.length]}%` }} />
                    <div className="h-2 rounded-[2px] bg-fg-faint/20" style={{ width: `${BLUR_WIDTHS[(i + 3) % BLUR_WIDTHS.length] - 25}%` }} />
                  </div>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Live "ideas explained" meter: the concept's key points as steps that light up when covered.
 * Key point text is shown only after it was covered (otherwise it would be a cheat sheet).
 */
export function IdeaMeter({
  points,
  covered,
  tone = "newbie",
  variant = "panel",
  className,
}: {
  points: KeyPoint[];
  covered: number[];
  tone?: "newbie" | "socratic";
  /** compact = expandable strip (mobile); panel = full side panel (desktop) */
  variant?: "compact" | "panel";
  className?: string;
}) {
  const t = useTranslations("dialog.ideas");
  if (!points.length) return null;
  const set = new Set(covered);
  const n = covered.filter((i) => i >= 0 && i < points.length).length;
  const title = t(tone === "socratic" ? "titleSocratic" : "title");
  const all = n === points.length;

  if (variant === "compact")
    return (
      <details className={cn("group rounded-xl border-[1.5px] border-line-strong bg-card px-4 py-2", className)}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
          <IdeaStairs total={points.length} covered={set} size="sm" />
          <span className="min-w-0 flex-1">
            <span className={cn(MONO, "block text-fg-faint")}>{title}</span>
            <span className="font-display text-sm font-semibold tabular-nums" aria-live="polite">
              {t("count", { n, total: points.length })}
            </span>
          </span>
          <span className="text-xs font-semibold text-primary">{t("show")}</span>
          <ChevronDown className="size-4 text-fg-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-2 pb-2">
          <IdeaList points={points} covered={set} tone={tone} />
        </div>
      </details>
    );

  return (
    <section className={cn("rounded-2xl border-[1.5px] border-line-strong bg-card p-5", className)} aria-label={title}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className={cn(MONO, "text-fg-faint")}>{title}</p>
          <p className="mt-2 font-display text-4xl font-semibold leading-none tabular-nums" aria-live="polite">
            {n}
            <span className="text-xl text-fg-faint">/{points.length}</span>
          </p>
        </div>
        <IdeaStairs total={points.length} covered={set} />
      </div>
      <p className={cn("mt-2 text-sm", all ? "font-semibold text-primary" : "text-fg-muted")}>
        {all ? t(tone === "socratic" ? "allSocratic" : "all") : t(tone === "socratic" ? "hintSocratic" : "hint")}
      </p>
      <div className="mt-4">
        <IdeaList points={points} covered={set} tone={tone} />
      </div>
    </section>
  );
}
