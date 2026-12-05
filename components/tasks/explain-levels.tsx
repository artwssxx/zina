"use client";

import { useId } from "react";
import { GraduationCap, Smile } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import { words } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/types";
import type { TaskModule, TaskViewProps } from "./types";

type A = { kid: string; exam: string };

/** Typical average word length of plain speech (letters). Russian/Uzbek words are naturally longer than English. */
const BASE: Record<string, number> = { ru: 6, uz: 6.3, en: 5 };

/** 0..1 — the shorter the words, the simpler the text sounds */
function simplicity(text: string, locale: Locale): { score: number; avg: number; count: number } {
  const ws = words(text).filter((w) => /\p{L}/u.test(w));
  if (!ws.length) return { score: 0, avg: 0, count: 0 };
  const avg = ws.reduce((s, w) => s + w.replace(/'/g, "").length, 0) / ws.length;
  const base = BASE[locale] ?? 5.5;
  const score = Math.max(0, Math.min(1, (base + 1.5 - avg) / 3));
  return { score, avg, count: ws.length };
}

function Card({
  icon: Icon,
  title,
  hint,
  value,
  placeholder,
  disabled,
  onChange,
  tone,
  footer,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  value: string;
  placeholder: string;
  disabled?: boolean;
  onChange: (v: string) => void;
  tone: "kid" | "exam";
  footer: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col rounded-xl border-[1.5px] border-line-strong bg-card p-4">
      <div className="mb-3 flex items-start gap-3">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            tone === "kid" ? "rotate-[-6deg] bg-info-soft text-info" : "bg-bg-sunk text-fg",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <label htmlFor={id} className="block text-[15px] font-bold leading-tight">
            {title}
          </label>
          <p id={`${id}-hint`} className="mt-0.5 text-xs text-fg-muted">
            {hint}
          </p>
        </div>
      </div>
      <Textarea
        id={id}
        aria-describedby={`${id}-hint`}
        rows={6}
        className="flex-1"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="mt-2 min-h-5">{footer}</div>
    </div>
  );
}

function View({ task, value, onChange, disabled, locale }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const v: A = { kid: "", exam: "", ...(value ?? {}) };
  const term = String(task.payload.term ?? "");
  const kidWords = words(v.kid).length;
  const examWords = words(v.exam).length;
  const simp = simplicity(v.kid, locale);
  const level = simp.score >= 0.6 ? "simple" : simp.score >= 0.3 ? "medium" : "complex";

  return (
    <div className="space-y-4">
      {term && (
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-sm text-fg-muted">{t("explain_levels.term")}:</span>
          <span className="rounded-lg bg-primary-soft px-2.5 py-1 text-base font-bold text-primary">{term}</span>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <Card
          tone="kid"
          icon={Smile}
          title={t("explain_levels.kidTitle")}
          hint={t("explain_levels.kidHint")}
          placeholder={t("explain_levels.kidPlaceholder")}
          value={v.kid}
          disabled={disabled}
          onChange={(x) => onChange({ ...v, kid: x })}
          footer={
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-fg-faint tabular-nums">{t("explain_levels.words", { n: kidWords })}</span>
                {simp.count >= 5 && (
                  <span className="flex items-center gap-2 text-fg-muted">
                    {t("explain_levels.simplicity")}
                    <span
                      className="flex h-2 w-20 overflow-hidden rounded-full bg-bg-sunk"
                      role="meter"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(simp.score * 100)}
                      aria-label={t("explain_levels.simplicity")}
                    >
                      <span
                        className={cn("h-full rounded-full transition-[width] duration-500", level === "complex" ? "bg-fg-faint" : "bg-primary")}
                        style={{ width: `${Math.max(8, simp.score * 100)}%` }}
                      />
                    </span>
                    <span className="font-semibold text-fg">{t(`explain_levels.level.${level}`)}</span>
                  </span>
                )}
              </div>
              {simp.count >= 5 && level === "complex" && <p className="text-xs text-fg-muted animate-fade-up">{t("explain_levels.tooComplex")}</p>}
            </div>
          }
        />
        <Card
          tone="exam"
          icon={GraduationCap}
          title={t("explain_levels.examTitle")}
          hint={t("explain_levels.examHint")}
          placeholder={t("explain_levels.examPlaceholder")}
          value={v.exam}
          disabled={disabled}
          onChange={(x) => onChange({ ...v, exam: x })}
          footer={<span className="text-xs text-fg-faint tabular-nums">{t("explain_levels.words", { n: examWords })}</span>}
        />
      </div>
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => (v?.kid?.trim().length ?? 0) > 20 && (v?.exam?.trim().length ?? 0) > 20,
};
export default mod;
