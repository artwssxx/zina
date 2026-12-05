"use client";

import { useState } from "react";
import { Link2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Chip } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type A = { map: number[] };
type Sel = { side: "L" | "R"; i: number } | null;

/** Categorical pair colors built only from theme tokens, so they adapt to dark mode. Text uses var(--bg). */
const PAIR_COLORS = [
  "var(--primary)",
  "var(--info)",
  "color-mix(in srgb, var(--accent) 55%, var(--fg))",
  "var(--fg-muted)",
  "color-mix(in srgb, var(--info) 50%, var(--fg))",
  "color-mix(in srgb, var(--primary) 50%, var(--fg))",
];
const colorOf = (i: number) => PAIR_COLORS[i % PAIR_COLORS.length];

function Badge({ n, color, empty }: { n?: number; color?: string; empty?: boolean }) {
  if (empty)
    return <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-dashed border-line-strong" aria-hidden />;
  return (
    <span
      className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold tabular-nums", !color && "border border-line-strong bg-bg-soft text-fg-muted")}
      style={color ? { background: color, color: "var(--bg)" } : undefined}
      aria-hidden
    >
      {n}
    </span>
  );
}

function View({ task, value, onChange, disabled, result }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const left: string[] = task.payload.left ?? [];
  const right: string[] = task.payload.right ?? [];
  const map: number[] = left.map((_, i) => {
    const x = value?.map?.[i];
    return typeof x === "number" && x >= 0 && x < right.length ? x : -1;
  });
  const [sel, setSel] = useState<Sel>(null);

  const leftOfRight = (j: number) => map.indexOf(j);
  const paired = map.filter((x) => x >= 0).length;

  const pair = (i: number, j: number) => {
    const next = map.map((x) => (x === j ? -1 : x)); // a right item belongs to one pair only
    next[i] = j;
    onChange({ map: next });
    setSel(null);
  };
  const unpair = (i: number) => {
    const next = [...map];
    next[i] = -1;
    onChange({ map: next });
  };

  const clickLeft = (i: number) => {
    if (disabled) return;
    if (sel?.side === "R") return pair(i, sel.i);
    setSel(sel?.side === "L" && sel.i === i ? null : { side: "L", i });
  };
  const clickRight = (j: number) => {
    if (disabled) return;
    if (sel?.side === "L") return pair(sel.i, j);
    setSel(sel?.side === "R" && sel.i === j ? null : { side: "R", i: j });
  };

  const rightCount = typeof result?.extra?.right === "number" ? (result.extra.right as number) : null;
  const total = typeof result?.extra?.total === "number" ? (result.extra.total as number) : left.length;

  const status = disabled
    ? null
    : sel?.side === "L"
      ? t("match.pickRight", { item: left[sel.i] })
      : sel?.side === "R"
        ? t("match.pickLeft", { item: right[sel.i] })
        : paired === left.length
          ? t("match.allPaired")
          : t("match.instructions");

  const cardBase =
    "group flex w-full min-h-14 items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-[15px] leading-snug transition-[background-color,border-color,box-shadow] disabled:cursor-default";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {status && (
          <p className="flex items-center gap-1.5 text-sm text-fg-muted" aria-live="polite">
            <Link2 className="size-4 shrink-0 text-primary" aria-hidden />
            <span>{status}</span>
          </p>
        )}
        <div className="flex items-center gap-2">
          {rightCount !== null && !result?.correct && (
            <Chip tone="info" className="animate-pop">
              {t("match.correctCount", { n: rightCount, m: total })}
            </Chip>
          )}
          <Chip tone={paired === left.length ? "primary" : "neutral"}>{t("match.paired", { n: paired, m: left.length })}</Chip>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        {/* left column */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-faint">{t("match.leftTitle")}</p>
          <ul className="space-y-2">
            {left.map((l, i) => {
              const j = map[i];
              const isSel = sel?.side === "L" && sel.i === i;
              const color = j >= 0 ? colorOf(i) : undefined;
              return (
                <li key={i} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => clickLeft(i)}
                    aria-pressed={isSel}
                    aria-label={j >= 0 ? t("match.pairedWith", { a: l, b: right[j] }) : l}
                    className={cn(
                      cardBase,
                      isSel
                        ? "border-primary bg-primary-soft shadow-soft ring-3 ring-primary/15"
                        : j >= 0
                          ? "shadow-soft"
                          : "border-line-strong bg-card hover:border-primary/50 hover:bg-bg-soft",
                    )}
                    style={
                      !isSel && color
                        ? { borderColor: `color-mix(in srgb, ${color} 55%, transparent)`, background: `color-mix(in srgb, ${color} 9%, var(--card))` }
                        : undefined
                    }
                  >
                    <Badge n={i + 1} color={color} />
                    <span className="flex-1">{l}</span>
                  </button>
                  {j >= 0 && !disabled && (
                    <button
                      type="button"
                      onClick={() => unpair(i)}
                      aria-label={t("match.unpair", { a: l })}
                      className="grid size-10 shrink-0 place-items-center rounded-lg text-fg-faint transition-colors hover:bg-bg-soft hover:text-fg"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* right column */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-faint">{t("match.rightTitle")}</p>
          <ul className="space-y-2">
            {right.map((r, j) => {
              const i = leftOfRight(j);
              const isSel = sel?.side === "R" && sel.i === j;
              const color = i >= 0 ? colorOf(i) : undefined;
              const target = sel?.side === "L" && !isSel;
              return (
                <li key={j}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => clickRight(j)}
                    aria-pressed={isSel}
                    aria-label={i >= 0 ? t("match.pairedWith", { a: left[i], b: r }) : r}
                    className={cn(
                      cardBase,
                      isSel
                        ? "border-primary bg-primary-soft shadow-soft ring-3 ring-primary/15"
                        : i >= 0
                          ? "shadow-soft"
                          : cn("border-line-strong bg-card hover:border-primary/50 hover:bg-bg-soft", target && "border-dashed border-primary/50"),
                    )}
                    style={
                      !isSel && color
                        ? { borderColor: `color-mix(in srgb, ${color} 55%, transparent)`, background: `color-mix(in srgb, ${color} 9%, var(--card))` }
                        : undefined
                    }
                  >
                    {i >= 0 ? <Badge n={i + 1} color={color} /> : <Badge empty />}
                    <span className="flex-1">{r}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v, task) => {
    const n = (task.payload.left ?? []).length;
    const m = v?.map ?? [];
    return n > 0 && m.length === n && m.every((x) => typeof x === "number" && x >= 0) && new Set(m).size === n;
  },
};
export default mod;
