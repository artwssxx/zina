"use client";

import { useTranslations } from "next-intl";
import type { Confidence } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Metacognition: bet on your confidence BEFORE checking. Feeds the calibration map. */
export function ConfidenceBet({ value, onChange, disabled }: { value?: Confidence; onChange: (c: Confidence) => void; disabled?: boolean }) {
  const t = useTranslations("methods");
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{t("confidence.title")}</p>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("confidence.title")}>
        {([1, 2, 3] as Confidence[]).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            disabled={disabled}
            onClick={() => onChange(c)}
            className={cn(
              "flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition-all",
              value === c ? "border-primary bg-primary-soft text-primary" : "border-line bg-card text-fg-muted hover:bg-bg-soft",
            )}
          >
            <span className="flex items-end gap-0.5" aria-hidden>
              {[1, 2, 3].map((k) => (
                <span key={k} className={cn("w-1.5 rounded-sm", k <= c ? (value === c ? "bg-primary" : "bg-fg-faint") : "bg-line-strong")} style={{ height: 4 + k * 4 }} />
              ))}
            </span>
            {t(`confidence.levels.${c}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
