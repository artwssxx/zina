"use client";

import { useFormatter, useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { SUBJECT_META } from "@/lib/subjects";
import type { Subject } from "@/lib/types";
import { cn, daysBetween, todayKey } from "@/lib/utils";

/* ------------------------------------------------------------ shared kit */

/**
 * Interactive card that stands flat and "steps up" onto the hard ink shadow on hover, presses down on click.
 * (The global `.step-card` always shows the shadow; this one keeps it latent so lists don't get noisy.)
 */
export const LIFT =
  "border-[1.5px] border-line-strong transition-[translate,box-shadow,border-color] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-fg hover:shadow-[4px_4px_0_0_var(--step)] active:translate-x-0 active:translate-y-0 active:shadow-none";

/** Quiet container: visible warm border, no blur. */
export const PANEL = "rounded-2xl border-[1.5px] border-line-strong bg-card";

/** Small meta label in JetBrains Mono ("ШАГ 02", "09/10"). */
export const MONO = "font-mono text-[11px] font-medium uppercase tracking-[0.08em]";

/** A reward stamp (+XP, "done"): saffron, ink border, hard little step shadow. Pops in. */
export const STAMP =
  "inline-flex shrink-0 animate-pop items-center gap-1 rounded-md border-[1.5px] border-fg bg-accent px-2 py-0.5 font-display text-sm font-semibold tabular-nums text-[#2b1f00] shadow-[2px_2px_0_0_var(--step)] [&_svg]:size-3.5";

/** Rising saffron blocks with the Z mark on top: the "you climbed" illustration. */
export function ClimbArt({ steps = 4, size = 1, className }: { steps?: number; size?: number; className?: string }) {
  return (
    <div className={cn("inline-flex items-end gap-1.5 border-b-[1.5px] border-fg px-1", className)} aria-hidden>
      {Array.from({ length: steps }, (_, i) => (
        <div
          key={i}
          className="flex origin-bottom animate-step-in flex-col items-center justify-end"
          style={{ animationDelay: `${i * 90}ms` }}
        >
          {i === steps - 1 && (
            <span
              className="mb-1.5 block animate-pop"
              style={{ width: 26 * size, height: 26 * size, animationDelay: `${steps * 90 + 140}ms` }}
            >
              <LogoMark className="size-full" />
            </span>
          )}
          <span
            className="block rounded-t-md border-[1.5px] border-b-0 border-fg bg-accent"
            style={{ width: 28 * size, height: (16 + i * 18) * size }}
          />
        </div>
      ))}
    </div>
  );
}

/** Confident page title with a short human subtitle and optional actions on the right. */
export function PageHead({
  title,
  sub,
  meta,
  actions,
  className,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0 max-w-2xl">
        {meta && <p className={cn(MONO, "mb-2 text-fg-faint")}>{meta}</p>}
        <h1 className="text-3xl text-balance sm:text-4xl">{title}</h1>
        {sub && <p className="mt-2.5 text-[15px] leading-relaxed text-fg-muted sm:text-base">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Number that counts up to its value (and between values). Instant with reduced motion. */
export function CountUp({
  value,
  duration = 700,
  decimals = 0,
  className,
}: {
  value: number;
  duration?: number;
  decimals?: number;
  className?: string;
}) {
  const [shown, setShown] = useState(0);
  const current = useRef(0);
  useEffect(() => {
    const from = current.current;
    const to = Number.isFinite(value) ? value : 0;
    if (from === to || prefersReducedMotion()) {
      current.current = to;
      setShown(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const v = from + (to - from) * (1 - Math.pow(1 - p, 3));
      current.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span className={cn("tabular-nums", className)}>{shown.toFixed(decimals)}</span>;
}

/** Becomes true one frame after mount, so CSS transitions (bars filling, steps rising) run on entry. */
export function useEntered(delay = 0) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let raf = 0;
    const id = window.setTimeout(() => {
      raf = requestAnimationFrame(() => setOn(true));
    }, delay);
    return () => {
      window.clearTimeout(id);
      cancelAnimationFrame(raf);
    };
  }, [delay]);
  return on;
}

const STEP_TONE = {
  accent: "bg-accent",
  primary: "bg-primary",
  error: "bg-error",
  info: "bg-info",
} as const;

/**
 * Segmented "staircase" progress: each segment is a step that lights up (saffron by default).
 * `rising` makes segments grow taller left → right like stairs.
 */
export function StepBar({
  value,
  max,
  segments,
  rising = false,
  tone = "accent",
  size = "md",
  label,
  className,
}: {
  value: number;
  max: number;
  segments?: number;
  rising?: boolean;
  tone?: keyof typeof STEP_TONE;
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}) {
  const n = Math.max(1, Math.round(segments ?? Math.min(Math.max(max, 1), 10)));
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const lit = ratio >= 1 ? n : Math.floor(ratio * n + 1e-9);
  const h = { sm: 7, md: 11, lg: 16 }[size];
  const inked = size !== "sm";
  return (
    <div
      className={cn("flex items-end", size === "sm" ? "gap-[3px]" : "gap-1", className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      {Array.from({ length: n }, (_, i) => {
        const on = i < lit;
        const height = rising ? Math.round(h * (0.45 + (0.55 * (i + 1)) / n)) : h;
        return (
          <span
            key={`${i}-${on ? 1 : 0}`}
            className={cn(
              "min-w-0 flex-1 origin-bottom rounded-[3px]",
              on
                ? cn(STEP_TONE[tone], "animate-step-in", inked && "border-[1.5px] border-fg/85")
                : "border border-line-strong bg-bg-sunk",
            )}
            style={{ height, animationDelay: on ? `${i * 45}ms` : undefined }}
          />
        );
      })}
    </div>
  );
}

/** Two solid steps with the Z mark, then a missing step: used for "not found" and error screens. */
export function BrokenStairs({ className }: { className?: string }) {
  const heights = [22, 40, 58, 76];
  return (
    <div className={cn("inline-flex items-end gap-1.5 border-b-[1.5px] border-fg px-1", className)} aria-hidden>
      {heights.map((h, i) => (
        <div
          key={i}
          className="flex origin-bottom animate-step-in flex-col items-center justify-end"
          style={{ animationDelay: `${i * 90}ms` }}
        >
          {i === 1 && (
            <span className="mb-1.5 block size-7 animate-pop" style={{ animationDelay: "460ms" }}>
              <LogoMark className="size-full" />
            </span>
          )}
          <span
            className={cn(
              "block w-8 rounded-t-md border-[1.5px] border-b-0",
              i < 2 ? "border-fg bg-accent" : i === 2 ? "border-dashed border-error" : "border-dashed border-line-strong",
            )}
            style={{ height: h }}
          />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ subject tint */

/** CSS variables for a subject tint that also works in dark mode (`bg-[var(--tint)] dark:bg-[var(--tint-dark)]`). */
export function tintVars(subject: Subject | string): React.CSSProperties {
  const meta = SUBJECT_META[subject as Subject] ?? SUBJECT_META.other;
  return { "--tint": meta.tint, "--tint-dark": meta.darkTint, "--ink": meta.ink } as React.CSSProperties;
}

export const TINT_BG = "bg-[var(--tint)] dark:bg-[var(--tint-dark)]";
export const TINT_INK = "text-[color:var(--ink)] dark:text-[color:color-mix(in_srgb,var(--ink)_45%,white)]";

/** Subject marker: a small blocky tile in the subject's own tint (a tile, not a bubbly badge). */
export function SubjectIcon({ subject, className, size = "md" }: { subject: Subject | string; className?: string; size?: "sm" | "md" | "lg" }) {
  const meta = SUBJECT_META[subject as Subject] ?? SUBJECT_META.other;
  const Icon = meta.icon;
  const box = {
    sm: "size-7 rounded-md [&_svg]:size-3.5",
    md: "size-10 rounded-lg [&_svg]:size-[18px]",
    lg: "size-14 rounded-xl [&_svg]:size-7",
  }[size];
  return (
    <span
      style={tintVars(subject)}
      className={cn("grid shrink-0 place-items-center border border-[color:var(--ink)]/25", TINT_BG, TINT_INK, box, className)}
      aria-hidden
    >
      <Icon />
    </span>
  );
}

/* ------------------------------------------------------------ floor stairs */

/**
 * The signature: a window of floors drawn as rising steps standing on an ink ground line.
 * Climbed floors are saffron blocks, the current floor fills up with XP and carries the Z mark,
 * floors above are dashed outlines waiting to be built.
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
  const entered = useEntered(280);
  const fill = Math.max(0, Math.min(1, progress));
  const gap = "gap-1.5 sm:gap-2.5";
  return (
    <div className={cn("relative", className)} role="img" aria-label={hereLabel}>
      <div className={cn("flex h-44 items-end sm:h-48", gap)}>
        {floors.map((f, i) => {
          const h = 26 + i * 21;
          const done = f < floor;
          const current = f === floor;
          return (
            <div key={f} className="relative flex min-w-0 flex-1 flex-col items-center justify-end">
              {current && (
                <span
                  className="mb-2 grid animate-pop place-items-center rounded-lg border-[1.5px] border-fg bg-card p-1 shadow-[2px_2px_0_0_var(--step)]"
                  style={{ animationDelay: `${count * 70 + 120}ms` }}
                >
                  <LogoMark className="size-6" />
                </span>
              )}
              <div
                className={cn(
                  "relative w-full origin-bottom animate-step-in overflow-hidden rounded-t-md border-[1.5px] border-b-0",
                  done && "border-fg bg-accent",
                  current && "border-fg bg-accent-soft",
                  !done && !current && "border-dashed border-line-strong",
                )}
                style={{ height: h, animationDelay: `${i * 70}ms` }}
              >
                {current && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-accent transition-[height] duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                    style={{ height: `${(entered ? fill : 0) * 100}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="h-[1.5px] bg-fg" aria-hidden />
      <div className={cn("mt-1.5 flex", gap)} aria-hidden>
        {floors.map((f) => (
          <span
            key={f}
            className={cn(
              "min-w-0 flex-1 text-center font-mono text-[11px] tabular-nums",
              f === floor ? "font-bold text-fg" : "text-fg-faint",
            )}
          >
            {f}
          </span>
        ))}
      </div>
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
            x={i * sw + 0.75}
            y={h - sh + 0.75}
            width={sw - 1.5}
            height={sh - 1.5}
            rx={1}
            className={cn("transition-colors duration-500", filled ? "fill-accent stroke-fg" : "fill-bg-sunk stroke-line-strong")}
            strokeWidth={1}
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
    <div className={cn("flex h-14 items-end gap-[3px] border-b-[1.5px] border-fg", className)} aria-hidden>
      {steps.map((s, i) => (
        <div
          key={i}
          title={titles?.[i]}
          className={cn(
            "min-w-[4px] flex-1 origin-bottom animate-step-in rounded-t-[3px]",
            s >= 3 && "bg-accent",
            s === 2 && "bg-accent/60",
            s === 1 && "bg-accent/30",
            s <= 0 && "bg-bg-sunk",
            i === current && "outline-2 outline-offset-1 outline-primary",
          )}
          style={{ height: `${18 + (82 * (i + 1)) / n}%`, animationDelay: `${Math.min(i, 16) * 30}ms` }}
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
