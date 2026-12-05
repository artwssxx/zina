"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChoiceOption<T> {
  value: T;
  title: React.ReactNode;
  desc?: React.ReactNode;
  icon?: React.ReactNode;
}

/** Big radio cards (≥ 44px targets) used in onboarding and settings. */
export function ChoiceGroup<T extends string | number>({
  value,
  onChange,
  options,
  label,
  className,
  disabled,
}: {
  value: T;
  onChange: (v: T) => void;
  options: ChoiceOption<T>[];
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-2.5", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-[border-color,background,box-shadow] duration-150 disabled:opacity-60",
              on
                ? "border-primary bg-primary-soft/60 shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_14%,transparent)]"
                : "border-line-strong bg-card hover:border-primary/50 hover:bg-bg-soft",
            )}
          >
            {o.icon && (
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5",
                  on ? "bg-primary text-primary-fg" : "bg-bg-soft text-fg-muted",
                )}
              >
                {o.icon}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-tight">{o.title}</span>
              {o.desc && <span className="mt-0.5 block text-sm leading-snug text-fg-muted">{o.desc}</span>}
            </span>
            <span
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                on ? "border-primary bg-primary text-primary-fg" : "border-line-strong",
              )}
              aria-hidden
            >
              {on && <Check className="size-3" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
