"use client";

import { ArrowLeft, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/misc";
import type { Concept, Course, DialogKind } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DIALOG_KINDS, KIND_ICON } from "./session";

export function XpChip({ amount, className }: { amount: number; className?: string }) {
  return (
    <Chip tone="accent" className={cn("animate-pop tabular-nums", className)}>
      <Sparkles /> +{amount} XP
    </Chip>
  );
}

/** 0..max score as little rising steps (the staircase metaphor), lit in accent. */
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
        {hint && <p className="text-xs leading-snug text-fg-muted">{hint}</p>}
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
              "w-7 rounded-[5px]",
              i < value ? "animate-step-in bg-accent" : "border border-line-strong bg-bg-sunk",
            )}
            style={{ height: 10 + i * 8, animationDelay: `${i * 90}ms` }}
          />
        ))}
      </div>
      <span className="w-8 text-right text-sm font-bold tabular-nums text-fg">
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
                "block rounded-md",
                state === "done" && "animate-step-in bg-accent",
                state === "current" && "border border-primary/50 bg-primary-soft",
                state === "todo" && "border border-line bg-bg-sunk",
              )}
              style={{ height: 10 + i * 9 }}
            />
            <span
              className={cn(
                "truncate text-[11px] font-semibold sm:text-xs",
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
  const Icon = kind ? KIND_ICON[kind] : null;
  return (
    <header className="space-y-4">
      <Link
        href={`/app/course/${course.id}`}
        className="-ml-1 inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-fg-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="size-4 shrink-0" />
        <span className="shrink-0">{t("backToCourse")}</span>
        <span className="truncate font-normal text-fg-faint">· {course.title}</span>
      </Link>
      <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-balance md:text-3xl">{concept.title}</h1>
      <nav aria-label={t("modesLabel")} className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
        <ul className="flex w-max gap-2">
          {DIALOG_KINDS.map((k) => {
            const KIcon = KIND_ICON[k];
            const active = k === kind;
            return (
              <li key={k}>
                <Link
                  href={`/app/dialog/${k}/${concept.id}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                    active
                      ? "bg-primary text-primary-fg shadow-soft"
                      : "border border-line bg-card text-fg-muted hover:border-line-strong hover:text-fg",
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
      {kind && Icon && (
        <p className="flex items-start gap-2 text-[15px] text-fg-muted">
          <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
          {t(`modes.${kind}.line`)}
        </p>
      )}
    </header>
  );
}
