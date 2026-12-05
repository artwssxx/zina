import { Flag } from "lucide-react";
import { SUBJECT_META } from "@/lib/subjects";
import type { Subject } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Bottom → top. */
export const STAIR_SUBJECTS: Subject[] = [
  "history",
  "literature",
  "social_law",
  "economics",
  "philosophy_critical_thinking",
  "ai_prompting",
  "language",
  "math",
  "science",
  "programming",
];

export function subjectStyle(subject: Subject): React.CSSProperties {
  const m = SUBJECT_META[subject] ?? SUBJECT_META.other;
  return { "--tint": m.tint, "--tint-dark": m.darkTint, "--ink": m.ink } as React.CSSProperties;
}

/** Tinted icon tile that works in light and dark themes (needs subjectStyle() on itself or a parent). */
export function SubjectIcon({ subject, className }: { subject: Subject; className?: string }) {
  const Icon = (SUBJECT_META[subject] ?? SUBJECT_META.other).icon;
  return (
    <span
      style={subjectStyle(subject)}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--tint)] text-[var(--ink)] dark:bg-[var(--tint-dark)] dark:text-[color-mix(in_srgb,var(--ink)_45%,white)]",
        className,
      )}
    >
      <Icon className="size-[55%]" aria-hidden />
    </span>
  );
}

/**
 * Hero visual: a staircase whose steps are subject cards. Each step is a slab anchored to the right edge, so the
 * left edges form the stairs. Floating cards (sm+) illustrate a hint step and a confidence bet.
 */
export function HeroStairs({
  labels,
  hint,
  bet,
  topLabel,
}: {
  labels: Record<Subject, string>;
  hint: { label: string; text: string };
  bet: { label: string; options: [string, string, string] };
  topLabel: string;
}) {
  const n = STAIR_SUBJECTS.length;
  return (
    <div className="relative mx-auto w-full max-w-xl [--sy:40px] sm:[--sy:46px]" style={{ height: `calc(${n} * var(--sy) + 28px)` }}>
      {/* soft glow */}
      <div className="pointer-events-none absolute -inset-8 rounded-[40px] bg-[radial-gradient(60%_55%_at_70%_60%,color-mix(in_srgb,var(--primary)_14%,transparent),transparent_70%)]" aria-hidden />

      <ol className="absolute inset-x-0 bottom-0" style={{ height: `calc(${n} * var(--sy))` }} aria-label={topLabel}>
        {STAIR_SUBJECTS.map((s, i) => {
          const top = i === n - 1;
          return (
            <li
              key={s}
              className={cn(
                "absolute right-0 flex items-center gap-2.5 rounded-l-xl rounded-r-md border border-line bg-card pl-2 pr-3 shadow-soft animate-step-in",
                top && "border-accent/70 ring-2 ring-accent/30",
              )}
              style={{
                left: `${i * 5.2}%`,
                bottom: `calc(${i} * var(--sy))`,
                height: `calc(var(--sy) - 5px)`,
                animationDelay: `${120 + i * 55}ms`,
                zIndex: i + 1,
              }}
            >
              <SubjectIcon subject={s} className="size-7 rounded-lg sm:size-8" />
              <span className="truncate text-[13px] font-semibold sm:text-sm">{labels[s]}</span>
              {top && (
                <span className="ml-auto grid size-7 shrink-0 place-items-center rounded-full bg-accent text-[#3d2c00] shadow-soft animate-pop [animation-delay:900ms]">
                  <Flag className="size-3.5" aria-hidden />
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {/* floating: a hint is a question */}
      <div
        className="absolute left-0 top-0 z-20 hidden w-[40%] rounded-2xl border border-line bg-card p-3.5 shadow-lift animate-fade-up [animation-delay:700ms] sm:block"
        aria-hidden
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wide text-primary">{hint.label}</span>
          <span className="flex items-end gap-0.5">
            <span className="h-2 w-2.5 rounded-sm bg-accent" />
            <span className="h-3 w-2.5 rounded-sm bg-accent" />
            <span className="h-4 w-2.5 rounded-sm border border-line bg-bg-sunk" />
          </span>
        </div>
        <p className="mt-2 text-[13px] leading-snug text-fg">{hint.text}</p>
      </div>

      {/* floating: confidence bet */}
      <div
        className="absolute -bottom-3 right-2 z-20 hidden w-[52%] rounded-2xl border border-line bg-card p-3.5 shadow-lift animate-fade-up [animation-delay:1000ms] sm:block"
        aria-hidden
      >
        <p className="text-[11px] font-bold uppercase tracking-wide text-fg-faint">{bet.label}</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {bet.options.map((o, i) => (
            <span
              key={o}
              className={cn(
                "truncate rounded-lg px-1.5 py-1.5 text-center text-xs font-semibold",
                i === 1 ? "bg-primary text-primary-fg" : "bg-bg-soft text-fg-muted",
              )}
            >
              {o}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
