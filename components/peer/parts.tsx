"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Chip } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export const PEER_KEYS = ["accuracy", "reasoning", "evidence", "own_words", "depth"] as const;
export type PeerKey = (typeof PEER_KEYS)[number];

/** Two rising steps, `value` of them filled — the rubric mark as a tiny staircase. */
export function MarkSteps({
  value,
  tone = "accent",
  animate = false,
  delay = 0,
  className,
}: {
  value: number;
  tone?: "accent" | "ink";
  animate?: boolean;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={cn("flex items-end gap-[3px]", className)} aria-hidden>
      {[0, 1].map((i) => {
        const filled = i < value;
        return (
          <span
            key={`${i}-${filled}`}
            className={cn(
              "block w-[0.55em] rounded-[2px] border-[1.5px]",
              filled ? (tone === "accent" ? "border-fg bg-accent" : "border-fg bg-fg") : "border-current opacity-40",
              filled && animate && "animate-step-in",
            )}
            style={{ height: i === 0 ? "0.6em" : "1.05em", animationDelay: animate ? `${delay + i * 110}ms` : undefined }}
          />
        );
      })}
    </span>
  );
}

/** One rubric criterion with three step buttons 0 / 1 / 2. */
export function GradeRow({
  k,
  value,
  onChange,
  disabled,
}: {
  k: PeerKey;
  value: number | undefined;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("peer");
  const name = t(`criteria.${k}.name`);
  return (
    <div className="grid gap-2 py-3.5">
      <div className="min-w-0">
        <p className="font-semibold leading-tight">{name}</p>
        <p className="mt-0.5 text-xs leading-snug text-fg-muted">{t(`criteria.${k}.hint`)}</p>
      </div>
      <div role="radiogroup" aria-label={name} className="grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((v) => {
          const on = value === v;
          const level = t(`levels.${v}`);
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={t("markAria", { criterion: name, v, level })}
              disabled={disabled}
              onClick={() => onChange(v)}
              className={cn(
                "flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg border-[1.5px] px-2 text-sm font-semibold transition-[transform,box-shadow,background-color,color,border-color] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] disabled:opacity-60",
                on
                  ? "border-fg bg-fg text-bg shadow-none"
                  : "border-line-strong bg-card text-fg-muted shadow-[2px_2px_0_0_var(--line-strong)] hover:border-fg hover:text-fg active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
              )}
            >
              <MarkSteps value={v} className="text-[13px]" />
              <span className="font-mono font-bold tabular-nums">{v}</span>
              <span className="hidden truncate text-xs font-medium min-[400px]:inline">{level}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DiffChip({ diff }: { diff: number }) {
  const t = useTranslations("peer.result");
  if (diff === 0)
    return (
      <Chip tone="primary">
        <Check /> {t("match")}
      </Chip>
    );
  const n = Math.abs(diff);
  return <Chip tone={n >= 2 ? "error" : "info"}>{diff > 0 ? t("softer", { n }) : t("stricter", { n })}</Chip>;
}

/** Result row: the learner's mark vs Zina's mark, steps filling in, the difference highlighted. */
export function CompareRow({
  k,
  learner,
  ai,
  diff,
  reason,
  index,
}: {
  k: PeerKey;
  learner: number;
  ai: number;
  diff: number;
  reason?: string;
  index: number;
}) {
  const t = useTranslations("peer");
  const base = 250 + index * 160;
  const mismatch = diff !== 0;
  return (
    <li
      className={cn(
        "animate-fade-up rounded-xl border-[1.5px] p-3.5",
        mismatch ? "border-line-strong bg-bg-soft" : "border-line bg-card",
        mismatch && (Math.abs(diff) >= 2 ? "border-l-[5px] border-l-error" : "border-l-[5px] border-l-info"),
      )}
      style={{ animationDelay: `${index * 160}ms` }}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="min-w-0 flex-1 font-semibold leading-tight">{t(`criteria.${k}.name`)}</p>
        <div className="flex items-end gap-4" role="group" aria-label={t(`criteria.${k}.name`)}>
          <span className="flex flex-col items-center gap-1">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-fg-faint">{t("result.you")}</span>
            <span className="flex items-end gap-1.5 text-[18px] text-fg-faint">
              <MarkSteps value={learner} tone="ink" animate delay={base} />
              <span className="font-mono text-sm font-bold tabular-nums text-fg">{learner}</span>
            </span>
          </span>
          <span className="flex flex-col items-center gap-1">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-fg-faint">{t("result.zina")}</span>
            <span className="flex items-end gap-1.5 text-[18px] text-fg-faint">
              <MarkSteps value={ai} animate delay={base + 80} />
              <span className="font-mono text-sm font-bold tabular-nums text-fg">{ai}</span>
            </span>
          </span>
        </div>
        <DiffChip diff={diff} />
      </div>
      {reason && <p className="mt-2 text-sm leading-relaxed text-fg-muted">{reason}</p>}
    </li>
  );
}

/** Counts up to `target` once (ease-out); jumps straight there with reduced motion. */
export function useCountUp(target: number, ms = 1100, delay = 200) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (reduce) {
      raf = requestAnimationFrame(() => setV(target));
      return () => cancelAnimationFrame(raf);
    }
    timer = setTimeout(() => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / ms);
        setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => {
      if (timer) clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [target, ms, delay]);
  return v;
}

/** The student's answer on notebook paper: ruled lines, a margin, lapis "pen", slightly crooked like a real sheet. */
export function StudentPaper({ question, answer }: { question: string; answer: string }) {
  const t = useTranslations("peer");
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border-[1.5px] border-line-strong bg-card p-4 md:p-5">
        <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-primary">{t("question")}</p>
        <p className="mt-1.5 text-[17px] font-semibold leading-snug text-balance">{question}</p>
      </section>
      <article
        className="step-card relative -rotate-[0.6deg] rounded-xl bg-card px-4 pb-4 pl-12 pt-3.5 sm:pl-14"
        style={{
          // notebook margin line
          backgroundImage:
            "linear-gradient(to right, transparent 2.1rem, color-mix(in srgb, var(--error) 45%, transparent) 2.1rem, color-mix(in srgb, var(--error) 45%, transparent) calc(2.1rem + 1.5px), transparent calc(2.1rem + 1.5px))",
        }}
      >
        <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-fg-faint">{t("answer")}</p>
        <p
          className="mt-2 whitespace-pre-wrap pb-7 text-[17px] leading-7 tracking-[0.01em] text-info"
          style={{
            // ruled lines sit exactly under each line of writing
            backgroundImage:
              "repeating-linear-gradient(to bottom, transparent 0, transparent calc(1.75rem - 1px), var(--line-strong) calc(1.75rem - 1px), var(--line-strong) 1.75rem)",
          }}
        >
          {answer}
        </p>
      </article>
      <p className="px-1 text-xs leading-snug text-fg-faint">{t("honest")}</p>
    </div>
  );
}
