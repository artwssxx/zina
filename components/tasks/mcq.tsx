"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type A = { selected: number[] };

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const options: string[] = task.payload.options ?? [];
  const multiple = !!task.payload.multiple;
  const sel = value?.selected ?? [];
  const toggle = (i: number) => {
    if (disabled) return;
    if (multiple) onChange({ selected: sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i] });
    else onChange({ selected: [i] });
  };
  return (
    <div className="space-y-2">
      {multiple && <p className="text-sm text-fg-muted">{t("mcq.multiple")}</p>}
      {options.map((o, i) => {
        const on = sel.includes(i);
        return (
          <button
            key={i}
            type="button"
            disabled={disabled}
            onClick={() => toggle(i)}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-[15px] transition-colors",
              on ? "border-primary bg-primary-soft" : "border-line-strong bg-card hover:bg-bg-soft",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid size-5 shrink-0 place-items-center border-2 transition-colors",
                multiple ? "rounded-md" : "rounded-full",
                on ? "border-primary bg-primary text-primary-fg" : "border-line-strong",
              )}
            >
              {on && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span className="flex-1">{o}</span>
          </button>
        );
      })}
    </div>
  );
}

const mod: TaskModule<A> = { View, isComplete: (v) => !!v?.selected?.length };
export default mod;
