"use client";

import { Lock, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { KeyPoint } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Live idea meter: each key idea is a step. It glows while the learner's words touch it (instant, local stems)
 * and turns gold + reveals its text once the AI confirms it was really explained.
 */
export function IdeaMeter({
  points,
  live,
  confirmed,
  className,
  compact = false,
}: {
  points: KeyPoint[];
  live: Record<string, number>;
  confirmed: string[];
  className?: string;
  compact?: boolean;
}) {
  const t = useTranslations("methods");
  const done = points.filter((p) => confirmed.includes(p.id)).length;
  return (
    <div className={cn("rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-3", className)}>
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-fg-muted">
        <span>{t("ideaMeter.title")}</span>
        <span className="tabular-nums">{t("ideaMeter.count", { done, total: points.length })}</span>
      </div>
      <div className="flex items-end gap-1.5">
        {points.map((p, i) => {
          const ok = confirmed.includes(p.id);
          const warm = !ok && (live[p.id] ?? 0) >= 0.5;
          return (
            <div key={p.id} className="flex-1">
              <div
                className={cn(
                  "rounded-md transition-all duration-500",
                  ok ? "bg-accent border-[1.5px] border-fg" : warm ? "bg-primary/45 border-[1.5px] border-primary" : "border-[1.5px] border-dashed border-line-strong",
                )}
                style={{ height: 10 + (i + 1) * (compact ? 5 : 8) }}
              />
            </div>
          );
        })}
      </div>
      {!compact && (
        <ul className="mt-3 space-y-1.5">
          {points.map((p, i) => {
            const ok = confirmed.includes(p.id);
            const warm = !ok && (live[p.id] ?? 0) >= 0.5;
            return (
              <li key={p.id} className="flex items-start gap-2 text-sm">
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md text-[10px] font-bold",
                    ok ? "border-[1.5px] border-fg bg-accent text-[#2b1f00]" : warm ? "bg-primary-soft text-primary" : "bg-bg-sunk text-fg-faint",
                  )}
                >
                  {ok ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                </span>
                {ok ? (
                  <span className="animate-fade-up">{p.text}</span>
                ) : (
                  <span className={cn("flex items-center gap-1.5", warm ? "text-primary" : "text-fg-faint")}>
                    <Lock className="size-3" />
                    {warm ? t("ideaMeter.warm") : t("ideaMeter.hidden", { n: i + 1 })}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
