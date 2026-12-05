"use client";

import { useId } from "react";
import { HelpCircle, PenLine, Quote, ShieldCheck, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import type { TaskModule, TaskViewProps } from "./types";

type A = { author: string; purpose: string; trust: string; missing: string };
type Key = keyof A;

const FIELDS: { key: Key; icon: LucideIcon }[] = [
  { key: "author", icon: PenLine },
  { key: "purpose", icon: Target },
  { key: "trust", icon: ShieldCheck },
  { key: "missing", icon: HelpCircle },
];

function Field({ k, icon: Icon, value, disabled, onChange }: { k: Key; icon: LucideIcon; value: string; disabled?: boolean; onChange: (v: string) => void }) {
  const t = useTranslations("types");
  const id = useId();
  return (
    <div className="rounded-2xl border border-line bg-card p-3.5 shadow-soft">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-bold">
        <span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
        {t(`source_analysis.${k}`)}
      </label>
      <p id={`${id}-hint`} className="mb-2 mt-1 text-xs text-fg-muted">
        {t(`source_analysis.${k}Hint`)}
      </p>
      <Textarea id={id} aria-describedby={`${id}-hint`} rows={3} className="min-h-20" disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const v: A = { author: "", purpose: "", trust: "", missing: "", ...(value ?? {}) };
  const source = String(task.payload.source ?? "");
  const attribution = String(task.payload.attribution ?? "").trim();
  const filled = FIELDS.filter((f) => v[f.key].trim().length >= 5).length;

  return (
    <div className="space-y-4">
      <figure className="relative overflow-hidden rounded-2xl border border-line border-l-4 border-l-accent bg-bg-soft px-5 py-4 shadow-soft sm:px-6 sm:py-5">
        <Quote className="absolute right-4 top-3 size-10 text-line-strong" aria-hidden />
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-faint">{t("source_analysis.source")}</p>
        <blockquote className="relative whitespace-pre-line font-serif text-[16.5px] leading-relaxed text-fg">{source}</blockquote>
        <figcaption className="mt-3 text-sm text-fg-muted">— {attribution || t("source_analysis.unknownAttribution")}</figcaption>
      </figure>

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">{t("source_analysis.questions")}</p>
        <span className="text-xs font-semibold tabular-nums text-fg-faint">{t("source_analysis.progress", { n: filled, m: FIELDS.length })}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {FIELDS.map((f) => (
          <Field key={f.key} k={f.key} icon={f.icon} value={v[f.key]} disabled={disabled} onChange={(x) => onChange({ ...v, [f.key]: x })} />
        ))}
      </div>
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => !!v && (["author", "purpose", "trust", "missing"] as const).every((k) => (v[k]?.trim().length ?? 0) >= 5),
  evidence: true,
};
export default mod;
