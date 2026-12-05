"use client";

import { ArrowLeft, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { STAMP } from "@/components/progress/visuals";
import type { Concept, Course, DialogKind } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DIALOG_KINDS, KIND_ICON } from "./session";

/**
 * Crisper chat bubbles, applied from the outside (chat.tsx stays untouched): tighter radii with a sharp
 * "tail" corner, visible borders on every bubble, a squared "?" badge and the learner's conclusion
 * standing on a hard step shadow. Pass as `className` to <ChatThread>.
 */
export const CRISP_CHAT = cn(
  "[&_.rounded-tl-md]:rounded-tl-[3px] [&_.rounded-tl-md]:rounded-tr-xl [&_.rounded-tl-md]:rounded-b-xl",
  "[&_.rounded-tr-md]:rounded-tr-[3px] [&_.rounded-tr-md]:rounded-tl-xl [&_.rounded-tr-md]:rounded-b-xl",
  "[&_.border-line]:border-[1.5px] [&_.border-line]:border-line-strong",
  "[&_.bg-primary-soft]:border-[1.5px] [&_.bg-primary-soft]:border-primary/45",
  "[&_.rounded-full.bg-primary]:rounded-md",
  "[&_.border-accent]:shadow-[3px_3px_0_0_var(--step)]",
);

export function XpChip({ amount, className }: { amount: number; className?: string }) {
  return <span className={cn(STAMP, className)}>+{amount} XP</span>;
}

/** 0..max score as little rising steps (the staircase metaphor), lit in saffron. */
export function ScoreBar({
  label,
  hint,
  value,
  max = 2,
  className,
}: {
  label: string;
  hint?: string;
  value: number;
  max?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight text-fg">{label}</p>
        {hint && <p className="mt-0.5 text-xs leading-snug text-fg-muted">{hint}</p>}
      </div>
      <div
        className="flex items-end gap-1"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        {Array.from({ length: max }, (_, i) => (
          <span
            key={`${i}-${i < value}`}
            className={cn(
              "w-7 origin-bottom rounded-t-[4px]",
              i < value
                ? "animate-step-in border-[1.5px] border-fg bg-accent"
                : "border-[1.5px] border-dashed border-line-strong",
            )}
            style={{ height: 11 + i * 9, animationDelay: `${i * 110}ms` }}
          />
        ))}
      </div>
      <span className="w-9 text-right font-display text-sm font-semibold tabular-nums text-fg">
        {value}/{max}
      </span>
    </div>
  );
}

/** Horizontal staircase of stages (used by debate). */
export function StageStairs({ stages, done, className }: { stages: string[]; done: number; className?: string }) {
  return (
    <ol className={cn("grid items-end gap-1.5", className)} style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}>
      {stages.map((s, i) => {
        const state = i < done ? "done" : i === done ? "current" : "todo";
        return (
          <li key={s} className="flex flex-col gap-1.5" aria-current={state === "current" ? "step" : undefined}>
            <span
              key={state}
              className={cn(
                "block origin-bottom rounded-t-[4px] border-[1.5px]",
                state === "done" && "animate-step-in border-fg bg-accent",
                state === "current" && "border-primary bg-primary-soft",
                state === "todo" && "border-dashed border-line-strong",
              )}
              style={{ height: 11 + i * 9 }}
            />
            <span
              className={cn(
                "truncate font-mono text-[11px] font-medium",
                state === "todo" ? "text-fg-faint" : state === "current" ? "text-primary" : "text-fg-muted",
              )}
            >
              {s}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function StartOverButton({ onClick, label, className }: { onClick: () => void; label?: string; className?: string }) {
  const t = useTranslations("dialog");
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className={className}>
      <RotateCcw /> {label ?? t("startOver")}
    </Button>
  );
}

export function DialogHeader({ course, concept, kind }: { course: Course; concept: Concept; kind: DialogKind | null }) {
  const t = useTranslations("dialog");
  return (
    <header className="animate-fade-up space-y-5">
      <Link
        href={`/app/course/${course.id}`}
        className="-ml-1 inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-fg-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="size-4 shrink-0" />
        <span className="shrink-0">{t("backToCourse")}</span>
        <span className="truncate font-normal text-fg-faint">· {course.title}</span>
      </Link>
      <h1 className="text-3xl text-balance md:text-4xl">{concept.title}</h1>
      <nav aria-label={t("modesLabel")} className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
        <ul className="inline-flex w-max gap-1 rounded-xl border-[1.5px] border-fg/80 bg-card p-1">
          {DIALOG_KINDS.map((k) => {
            const KIcon = KIND_ICON[k];
            const active = k === kind;
            return (
              <li key={k}>
                <Link
                  href={`/app/dialog/${k}/${concept.id}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors",
                    active ? "bg-fg text-bg" : "text-fg-muted hover:bg-bg-soft hover:text-fg",
                  )}
                >
                  <KIcon className="size-4" />
                  {t(`modes.${k}.name`)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {kind && (
        <p className="max-w-3xl border-l-4 border-accent pl-3 text-[15px] leading-relaxed text-fg-muted">{t(`modes.${kind}.line`)}</p>
      )}
    </header>
  );
}
