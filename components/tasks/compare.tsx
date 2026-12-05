"use client";

import { useId } from "react";
import { Plus, Scale, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type Criterion = { name: string; a: string; b: string };
type A = { criteria: Criterion[]; conclusion: string };

const MIN = 2;
const MAX = 4;
const empty = (): Criterion => ({ name: "", a: "", b: "" });
const full = (c: Criterion) => !!c.name.trim() && !!c.a.trim() && !!c.b.trim();

function Tag({ side, className }: { side: "A" | "B"; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-md text-[11px] font-extrabold",
        side === "A" ? "bg-primary text-primary-fg" : "bg-info text-bg",
        className,
      )}
      aria-hidden
    >
      {side}
    </span>
  );
}

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const cid = useId();
  const itemA = String(task.payload.a ?? "");
  const itemB = String(task.payload.b ?? "");
  const criteria = value?.criteria?.length ? value.criteria : Array.from({ length: MIN }, empty);
  const conclusion = value?.conclusion ?? "";
  const done = criteria.filter(full).length;

  const setRow = (i: number, patch: Partial<Criterion>) =>
    onChange({ criteria: criteria.map((c, k) => (k === i ? { ...c, ...patch } : c)), conclusion });
  const removeRow = (i: number) => onChange({ criteria: criteria.filter((_, k) => k !== i), conclusion });
  const addRow = () => onChange({ criteria: [...criteria, empty()], conclusion });

  return (
    <div className="space-y-4">
      {/* what is compared */}
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            ["A", itemA],
            ["B", itemB],
          ] as const
        ).map(([side, text]) => (
          <div key={side} className="flex items-start gap-2.5 rounded-xl border border-line bg-bg-soft px-3.5 py-3">
            <Tag side={side} className="mt-0.5" />
            <p className="text-[15px] font-semibold leading-snug">{text}</p>
          </div>
        ))}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <Scale className="size-4 text-primary" aria-hidden />
            {t("compare.tableTitle")}
          </p>
          <span className="text-xs font-semibold text-fg-faint tabular-nums">{t("compare.filled", { n: done, min: MIN })}</span>
        </div>
        <p className="mb-3 text-xs text-fg-muted">{t("compare.tableHint")}</p>

        <div className="overflow-hidden rounded-xl border-[1.5px] border-line-strong bg-card">
          {/* header (tablet+) */}
          <div className="hidden grid-cols-[minmax(9rem,0.8fr)_1fr_1fr_2.5rem] gap-3 border-b border-line bg-bg-soft px-4 py-2.5 text-xs font-bold text-fg-muted md:grid">
            <span>{t("compare.criterion")}</span>
            <span className="flex min-w-0 items-center gap-1.5">
              <Tag side="A" />
              <span className="truncate" title={itemA}>{itemA}</span>
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <Tag side="B" />
              <span className="truncate" title={itemB}>{itemB}</span>
            </span>
            <span />
          </div>

          <ol className="divide-y divide-line">
            {criteria.map((c, i) => (
              <li key={i} className="animate-fade-up p-3 md:px-4">
                <div className="grid gap-2.5 md:grid-cols-[minmax(9rem,0.8fr)_1fr_1fr_2.5rem] md:gap-3">
                  <div className="flex items-start gap-2">
                    <span className="mt-3 text-xs font-bold tabular-nums text-fg-faint md:hidden">{i + 1}.</span>
                    <Input
                      value={c.name}
                      disabled={disabled}
                      aria-label={t("compare.criterionN", { n: i + 1 })}
                      placeholder={t("compare.criterionPlaceholder")}
                      onChange={(e) => setRow(i, { name: e.target.value })}
                      className="font-semibold"
                    />
                    {!disabled && criteria.length > MIN && (
                      <button
                        type="button"
                        onClick={() => removeRow(i)}
                        aria-label={t("compare.remove", { n: i + 1 })}
                        className="grid size-11 shrink-0 place-items-center rounded-lg text-fg-faint transition-colors hover:bg-bg-soft hover:text-error md:hidden"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                  {(["a", "b"] as const).map((k) => (
                    <div key={k} className="flex items-start gap-2">
                      <Tag side={k === "a" ? "A" : "B"} className="mt-2.5 md:hidden" />
                      <Textarea
                        rows={2}
                        className="min-h-[4.25rem]"
                        value={c[k]}
                        disabled={disabled}
                        aria-label={t("compare.cellLabel", { n: i + 1, item: k === "a" ? itemA : itemB })}
                        placeholder={t(k === "a" ? "compare.cellA" : "compare.cellB")}
                        onChange={(e) => setRow(i, { [k]: e.target.value })}
                      />
                    </div>
                  ))}
                  <div className="hidden md:block">
                    {!disabled && criteria.length > MIN && (
                      <button
                        type="button"
                        onClick={() => removeRow(i)}
                        aria-label={t("compare.remove", { n: i + 1 })}
                        className="grid size-10 place-items-center rounded-lg text-fg-faint transition-colors hover:bg-bg-soft hover:text-error"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {!disabled && criteria.length < MAX && (
            <div className="border-t border-line bg-bg-soft/60 px-3 py-2">
              <Button variant="ghost" size="sm" onClick={addRow}>
                <Plus /> {t("compare.add")}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div>
        <label htmlFor={cid} className="mb-1 block text-sm font-bold">
          {t("compare.conclusion")}
        </label>
        <p className="mb-2 text-xs text-fg-muted">{t("compare.conclusionHint")}</p>
        <Textarea
          id={cid}
          rows={3}
          value={conclusion}
          disabled={disabled}
          placeholder={t("compare.conclusionPlaceholder")}
          onChange={(e) => onChange({ criteria, conclusion: e.target.value })}
        />
      </div>
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => (v?.criteria ?? []).filter(full).length >= MIN && (v?.conclusion?.trim().length ?? 0) > 10,
  evidence: true,
};
export default mod;
