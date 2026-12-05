"use client";

import { useTranslations } from "next-intl";
import type { RubricScores } from "@/lib/types";
import { cn } from "@/lib/utils";

const KEYS: (keyof RubricScores)[] = ["accuracy", "reasoning", "evidence", "own_words", "depth"];

/** The rubric is shown as 5 small scales, never as a single grade. */
export function RubricBars({ scores, className }: { scores: RubricScores; className?: string }) {
  const t = useTranslations("task");
  return (
    <div className={cn("grid grid-cols-5 gap-2", className)}>
      {KEYS.map((k) => (
        <div key={k} className="text-center">
          <div className="mx-auto flex h-14 w-full max-w-12 items-end justify-center gap-1 rounded-md border-[1.5px] border-line-strong bg-card p-1.5">
            {[1, 2].map((lv) => (
              <span
                key={lv}
                className={cn("w-3 rounded-sm transition-all duration-500", scores[k] >= lv ? "border-[1.5px] border-fg bg-accent" : "border-[1.5px] border-dashed border-line-strong")}
                style={{ height: lv === 1 ? "50%" : "100%" }}
              />
            ))}
          </div>
          <p className="mt-1.5 text-[11px] font-semibold leading-tight text-fg-muted">{t(`rubric.${k}`)}</p>
          <p className="text-xs font-bold tabular-nums">{scores[k]}/2</p>
        </div>
      ))}
    </div>
  );
}
