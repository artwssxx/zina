import { SUBJECT_META } from "@/lib/subjects";
import type { Subject } from "@/lib/types";
import { cn } from "@/lib/utils";

/*
 * Shared subject helpers (used by the class and library pages). The old hero staircase lived here; the landing page
 * now uses components/site/hero-scene.tsx.
 */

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
