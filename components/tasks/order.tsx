"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, GripVertical, ListOrdered } from "lucide-react";
import { useTranslations } from "next-intl";
import { Chip } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type A = { order: number[] };

const identity = (n: number) => Array.from({ length: n }, (_, i) => i);

function validOrder(order: number[] | undefined, n: number): order is number[] {
  return !!order && order.length === n && new Set(order).size === n && order.every((x) => x >= 0 && x < n);
}

function View({ task, value, onChange, disabled, result }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const items: string[] = task.payload.items ?? [];
  const n = items.length;
  const order = validOrder(value?.order, n) ? value!.order : identity(n);

  const [dragItem, setDragItem] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const handleRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const focusAfter = useRef<number | null>(null);

  // The shuffled order shown on screen is already a valid answer: report it so "Check" works without moving anything.
  useEffect(() => {
    if (!disabled && n > 0 && !validOrder(value?.order, n)) onChange({ order: identity(n) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  // keep keyboard focus on the item that was moved
  useEffect(() => {
    if (focusAfter.current !== null) {
      handleRefs.current[focusAfter.current]?.focus();
      focusAfter.current = null;
    }
  });

  const move = (item: number, to: number, opts: { keepFocus?: boolean } = {}) => {
    const from = order.indexOf(item);
    if (from < 0 || to < 0 || to >= n || from === to) return;
    const next = [...order];
    next.splice(from, 1);
    next.splice(to, 0, item);
    if (opts.keepFocus) focusAfter.current = item;
    onChange({ order: next });
    setAnnounce(t("order.moved", { item: items[item], pos: to + 1, total: n }));
  };

  /* ---------------- pointer drag (mouse + touch + pen), no dependencies ---------------- */
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, item: number) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragItem(item);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragItem === null) return;
    const y = e.clientY;
    const from = order.indexOf(dragItem);
    let target = from;
    for (let k = 0; k < n; k++) {
      if (k === from) continue;
      const r = rowRefs.current[k]?.getBoundingClientRect();
      if (!r) continue;
      const mid = r.top + r.height / 2;
      if (k < from && y < mid) {
        target = k;
        break;
      }
      if (k > from && y > mid) target = k;
    }
    if (target !== from) move(dragItem, target);
  };
  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragItem === null) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDragItem(null);
  };

  const onHandleKey = (e: React.KeyboardEvent<HTMLButtonElement>, item: number, pos: number) => {
    if (disabled) return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      move(item, pos - 1, { keepFocus: true });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      move(item, pos + 1, { keepFocus: true });
    } else if (e.key === "Home") {
      e.preventDefault();
      move(item, 0, { keepFocus: true });
    } else if (e.key === "End") {
      e.preventDefault();
      move(item, n - 1, { keepFocus: true });
    }
  };

  const inPlace = typeof result?.extra?.in_place === "number" ? (result.extra.in_place as number) : null;
  const total = typeof result?.extra?.total === "number" ? (result.extra.total as number) : n;
  const solved = !!result?.correct;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm text-fg-muted">
          <ListOrdered className="size-4 text-primary" aria-hidden />
          {disabled ? t("order.readOnly") : t("order.instructions")}
        </p>
        {inPlace !== null && !solved && (
          <Chip tone="info" className="animate-pop">
            {t("order.inPlace", { n: inPlace, m: total })}
          </Chip>
        )}
      </div>

      <ol className="space-y-2" aria-label={t("order.listLabel")}>
        {order.map((item, pos) => {
          const dragging = dragItem === item;
          // staircase rail: each next step is a little wider, so the rail reads as a flight of stairs
          const tread = n > 1 ? 45 + (55 * pos) / (n - 1) : 100;
          return (
            <li
              key={item}
              ref={(el) => {
                rowRefs.current[pos] = el;
              }}
              className={cn("flex items-stretch gap-2 transition-transform duration-150", dragging && "relative z-10 scale-[1.015]")}
            >
              <div className="flex w-12 shrink-0 items-stretch justify-end" aria-hidden>
                <div
                  className={cn(
                    "flex items-center justify-end rounded-l-lg pr-2 text-sm font-extrabold tabular-nums transition-[width,background-color] duration-300",
                    solved ? "bg-accent text-[#3d2c00]" : "bg-primary-soft text-primary",
                  )}
                  style={{ width: `${tread}%` }}
                >
                  {pos + 1}
                </div>
              </div>
              <div
                className={cn(
                  "flex min-h-14 flex-1 items-center gap-1 rounded-xl rounded-l-md border bg-card py-1.5 pl-1 pr-1.5 transition-[box-shadow,border-color]",
                  dragging ? "border-primary shadow-[4px_4px_0_0_var(--step)] ring-3 ring-primary/15" : "border-line-strong ",
                )}
              >
                {!disabled && (
                  <button
                    type="button"
                    ref={(el) => {
                      handleRefs.current[item] = el;
                    }}
                    aria-label={t("order.handle", { item: items[item], pos: pos + 1, total: n })}
                    aria-roledescription={t("order.handleRole")}
                    onPointerDown={(e) => onPointerDown(e, item)}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={(e) => onHandleKey(e, item, pos)}
                    className={cn(
                      "grid size-10 shrink-0 touch-none place-items-center rounded-lg text-fg-faint transition-colors hover:bg-bg-soft hover:text-fg",
                      dragging ? "cursor-grabbing text-primary" : "cursor-grab",
                    )}
                  >
                    <GripVertical className="size-5" />
                  </button>
                )}
                <span className={cn("flex-1 py-1 text-[15px] leading-snug", disabled && "pl-3")}>{items[item]}</span>
                {!disabled && (
                  <div className="flex shrink-0 flex-col sm:flex-row">
                    <button
                      type="button"
                      onClick={() => move(item, pos - 1, { keepFocus: false })}
                      disabled={pos === 0}
                      aria-label={t("order.up", { item: items[item] })}
                      className="grid size-9 place-items-center rounded-lg text-fg-muted transition-colors hover:bg-primary-soft hover:text-primary disabled:pointer-events-none disabled:opacity-30 sm:size-10"
                    >
                      <ChevronUp className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(item, pos + 1, { keepFocus: false })}
                      disabled={pos === n - 1}
                      aria-label={t("order.down", { item: items[item] })}
                      className="grid size-9 place-items-center rounded-lg text-fg-muted transition-colors hover:bg-primary-soft hover:text-primary disabled:pointer-events-none disabled:opacity-30 sm:size-10"
                    >
                      <ChevronDown className="size-5" />
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {!disabled && <p className="mt-2.5 text-xs text-fg-faint">{t("order.keyboard")}</p>}
      <p className="sr-only" aria-live="assertive">
        {announce}
      </p>
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v, task) => validOrder(v?.order, (task.payload.items ?? []).length),
};
export default mod;
