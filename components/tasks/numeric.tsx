"use client";

import { useId } from "react";
import { Calculator, Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseNumber } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type A = { value: string };

/** Pretty-print the parsed number so the learner sees how "3/4" or "12,5" is understood. */
function pretty(n: number, locale: string) {
  try {
    return new Intl.NumberFormat(locale === "uz" ? "uz-Latn" : locale, { maximumFractionDigits: 6 }).format(n);
  } catch {
    return String(n);
  }
}

/**
 * Numeric answer. Formulas (KaTeX) in the task prompt are rendered by the task page via <Markdown>,
 * so this component only owns the answer input.
 */
function View({ task, value, onChange, disabled, locale }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const id = useId();
  const unit = String(task.payload.unit ?? "").trim();
  const raw = value?.value ?? "";
  const parsed = raw.trim() ? parseNumber(raw) : null;
  const invalid = !!raw.trim() && parsed === null;
  // show the interpretation only when it differs from what was typed (fraction, comma, percent…)
  const showParsed = parsed !== null && raw.replace(/\s/g, "") !== String(parsed);

  return (
    <div className="max-w-md">
      <label htmlFor={id} className="mb-2 flex items-center gap-2 text-sm font-semibold text-fg">
        <Calculator className="size-4 text-primary" aria-hidden />
        {t("numeric.label")}
      </label>
      <div
        className={cn(
          "flex items-stretch overflow-hidden rounded-2xl border bg-card shadow-soft transition-[border-color,box-shadow]",
          "focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15",
          invalid ? "border-error/60" : "border-line-strong",
          disabled && "opacity-70",
        )}
      >
        <input
          id={id}
          autoFocus={!disabled}
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={raw}
          disabled={disabled}
          placeholder={t("numeric.placeholder")}
          aria-invalid={invalid}
          aria-describedby={`${id}-help`}
          onChange={(e) => onChange({ value: e.target.value })}
          className="h-16 min-w-0 flex-1 bg-transparent px-5 text-3xl font-bold tabular-nums tracking-tight text-fg placeholder:text-xl placeholder:font-medium placeholder:text-fg-faint focus:outline-none disabled:cursor-not-allowed"
        />
        {unit && (
          <span className="my-2.5 mr-2.5 inline-flex max-w-[40%] items-center truncate rounded-xl bg-primary-soft px-3.5 text-base font-semibold text-primary" title={unit}>
            {unit}
          </span>
        )}
      </div>
      <div id={`${id}-help`} className="mt-2 min-h-5 text-xs" aria-live="polite">
        {invalid ? (
          <p className="flex items-center gap-1.5 text-error">
            <Info className="size-3.5 shrink-0" aria-hidden />
            {t("numeric.invalid")}
          </p>
        ) : showParsed ? (
          <p className="text-fg-muted">
            {t("numeric.parsed")}{" "}
            <span className="font-semibold tabular-nums text-fg">
              {pretty(parsed!, locale)}
              {unit ? ` ${unit}` : ""}
            </span>
          </p>
        ) : (
          <p className="text-fg-faint">{t("numeric.formats")}</p>
        )}
      </div>
    </div>
  );
}

const mod: TaskModule<A> = { View, isComplete: (v) => !!v?.value?.trim() && parseNumber(v.value) !== null };
export default mod;
