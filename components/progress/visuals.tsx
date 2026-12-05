"use client";

import { useFormatter, useLocale } from "next-intl";
import { useCallback } from "react";
import { LogoMark } from "@/components/brand/logo";
import { SUBJECT_META } from "@/lib/subjects";
import type { Subject } from "@/lib/types";
import { cn, daysBetween, todayKey } from "@/lib/utils";

/* ------------------------------------------------------------ subject tint */

/** CSS variables for a subject tint that also works in dark mode (`bg-[var(--tint)] dark:bg-[var(--tint-dark)]`). */
export function tintVars(subject: Subject | string): React.CSSProperties {
  const meta = SUBJECT_META[subject as Subject] ?? SUBJECT_META.other;
  return { "--tint": meta.tint, "--tint-dark": meta.darkTint, "--ink": meta.ink } as React.CSSProperties;
}

export const TINT_BG = "bg-[var(--tint)] dark:bg-[var(--tint-dark)]";
export const TINT_INK = "text-[color:var(--ink)] dark:text-[color:color-mix(in_srgb,var(--ink)_45%,white)]";

export function SubjectIcon({ subject, className, size = "md" }: { subject: Subject | string; className?: string; size?: "sm" | "md" | "lg" }) {
  const meta = SUBJECT_META[subject as Subject] ?? SUBJECT_META.other;
  const Icon = meta.icon;
  const box = { sm: "size-8 rounded-lg [&_svg]:size-4", md: "size-11 rounded-xl [&_svg]:size-5", lg: "size-14 rounded-2xl [&_svg]:size-7" }[size];
  return (
    <span style={tintVars(subject)} className={cn("grid shrink-0 place-items-center", TINT_BG, TINT_INK, box, className)} aria-hidden>
      <Icon />
    </span>
  );
}

/* ------------------------------------------------------------ floor stairs */

/**
 * A window of 6 floors drawn as a staircase. Floors below are solid accent (climbed), the current floor
 * fills up with XP progress and carries the Zina mark, floors above are dashed outlines.
 */
export function FloorStairs({
  floor,
  progress,
  count = 6,
  hereLabel,
  className,
}: {
  floor: number;
  progress: number;
  count?: number;
  hereLabel?: string;
  className?: string;
}) {
  const start = Math.max(1, floor - 2);
  const floors = Array.from({ length: count }, (_, i) => start + i);
  return (
    <div className={cn("flex h-40 items-end gap-1.5 sm:gap-2", className)} role="img" aria-label={hereLabel}>
      {floors.map((f, i) => {
        const h = 26 + i * 20;
        const done = f < floor;
        const current = f === floor;
        return (
          <div key={f} className="relative flex flex-1 flex-col items-center justify-end">
            {current && (
              <div className="mb-1.5 flex animate-pop flex-col items-center" style={{ animationDelay: `${i * 70 + 200}ms` }}>
                <LogoMark className="size-6" />
              </div>
            )}
            <div
              className={cn(
                "relative w-full overflow-hidden rounded-t-lg rounded-b-sm animate-step-in",
                done && "bg-accent",
                current && "bg-accent-soft outline-2 outline-accent animate-glow",
                !done && !current && "border border-dashed border-line-strong bg-bg-soft",
              )}
              style={{ height: h, animationDelay: `${i * 70}ms`, opacity: done ? 0.55 + (i / count) * 0.45 : 1 }}
            >
              {current && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-accent transition-[height] duration-700"
                  style={{ height: `max(22px, ${Math.max(0, Math.min(1, progress)) * 100}%)` }}
                />
              )}
              <span
                className={cn(
                  "absolute inset-x-0 bottom-1 text-center text-[11px] font-extrabold tabular-nums",
                  done || current ? "text-[#3d2c00]" : "text-fg-faint",
                )}
              >
                {f}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ ring */

export function ProgressRing({
  value,
  size = 88,
  stroke = 9,
  tone = "primary",
  children,
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  tone?: "primary" | "accent";
  children?: React.ReactNode;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={cn("relative inline-grid shrink-0 place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-bg-sunk" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          className={cn("transition-[stroke-dashoffset] duration-700", tone === "primary" ? "stroke-primary" : "stroke-accent")}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------ Leitner box stairs */

/** Tiny 4-step staircase for a Leitner box (1..4). */
export function BoxStairs({ box, className, size = 18 }: { box: number; className?: string; size?: number }) {
  const w = size * 1.6;
  const h = size;
  const sw = w / 4;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className={cn("shrink-0", className)} aria-hidden>
      {[0, 1, 2, 3].map((i) => {
        const sh = (h / 4) * (i + 1);
        const filled = i < box;
        return (
          <rect
            key={i}
            x={i * sw + 0.6}
            y={h - sh + 0.6}
            width={sw - 1.2}
            height={sh - 1.2}
            rx={1.8}
            className={cn("transition-colors duration-500", filled ? "fill-accent" : "fill-bg-sunk stroke-line-strong")}
            strokeWidth={filled ? 0 : 1}
          />
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------ course staircase */

/** Compact bottom-up staircase of a course: one rising bar per concept, coloured by its 0..3 steps. */
export function ConceptStaircase({
  steps,
  titles,
  current,
  className,
}: {
  steps: number[];
  titles?: string[];
  current?: number;
  className?: string;
}) {
  const n = Math.max(1, steps.length);
  return (
    <div className={cn("flex h-12 items-end gap-[3px]", className)} aria-hidden>
      {steps.map((s, i) => (
        <div
          key={i}
          title={titles?.[i]}
          className={cn(
            "min-w-[4px] flex-1 rounded-t-[4px] rounded-b-[2px] transition-colors",
            s >= 3 && "bg-accent",
            s === 2 && "bg-accent/55",
            s === 1 && "bg-accent/25",
            s <= 0 && "bg-bg-sunk",
            i === current && "ring-2 ring-primary ring-offset-1 ring-offset-card",
          )}
          style={{ height: `${18 + (82 * (i + 1)) / n}%` }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ dates */

/** "today" / "tomorrow" / "in 3 days" / "12 December" — day-level and localized via Intl. */
export function useDayLabel() {
  const locale = useLocale();
  const format = useFormatter();
  return useCallback(
    (date: Date | string) => {
      const d = typeof date === "string" ? new Date(date) : date;
      const diff = daysBetween(todayKey(), todayKey(d));
      if (Math.abs(diff) <= 6) {
        try {
          return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(diff, "day");
        } catch {
          /* fall through */
        }
      }
      return format.dateTime(d, { day: "numeric", month: "long" });
    },
    [locale, format],
  );
}
