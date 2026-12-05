"use client";

import { cn } from "@/lib/utils";

/** Three-step stair meter: progress of a concept (0..3 steps). */
export function StepMeter({ steps, className, size = 28 }: { steps: number; className?: string; size?: number }) {
  const w = size * 1.25;
  const h = size;
  const sw = w / 3;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className={cn("shrink-0", className)} aria-label={`${steps}/3`}>
      {[0, 1, 2].map((i) => {
        const sh = (h / 3) * (i + 1);
        const filled = i < steps;
        return (
          <rect
            key={i}
            x={i * sw + 0.75}
            y={h - sh + 0.75}
            width={sw - 1.5}
            height={sh - 1.5}
            rx={2.5}
            className={cn("transition-colors duration-500", filled ? "fill-accent stroke-fg" : "fill-transparent stroke-line-strong")}
            strokeWidth={1.25}
          />
        );
      })}
    </svg>
  );
}

/** Big 3-step ladder used on the task screen; `active` is the step currently open. */
export function HintStairs({ used, className }: { used: number; className?: string }) {
  return (
    <div className={cn("flex items-end gap-1.5", className)} aria-hidden>
      {[1, 2, 3].map((lv) => (
        <div
          key={lv}
          className={cn(
            "w-7 rounded-[4px] border-[1.5px] transition-all duration-500",
            lv <= used ? "border-fg bg-accent animate-step-in" : "border-line-strong bg-transparent",
          )}
          style={{ height: 10 + lv * 10 }}
        />
      ))}
    </div>
  );
}

export function FloorGlyph({ floor, className }: { floor: number; className?: string }) {
  return (
    <span className={cn("relative inline-grid size-10 place-items-center overflow-hidden rounded-lg border-[1.5px] border-fg bg-primary text-primary-fg", className)}>
      <svg viewBox="0 0 24 24" className="absolute -bottom-0.5 -right-0.5 size-7 opacity-30" aria-hidden>
        <path d="M2 22h6v-6h6v-6h6V4h4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="miter" />
      </svg>
      <span className="relative font-display text-base font-bold tabular-nums">{floor}</span>
    </span>
  );
}
