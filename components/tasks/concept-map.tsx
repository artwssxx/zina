"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeftRight, ArrowRight, Check, MousePointerClick, Pencil, Trash2, Waypoints, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Chip } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type Edge = { from: string; to: string; label: string };
type A = { edges: Edge[] };
type Draft = { from: number; to: number; label: string; edit: number | null };
type Pt = { x: number; y: number };

const PAD = 8;

/** Point where the ray from the center of a box (half sizes hw, hh) towards (dx, dy) leaves the box. */
function boxExit(c: Pt, hw: number, hh: number, dx: number, dy: number, gap: number): Pt {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tx = Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : Infinity;
  const ty = Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : Infinity;
  const tt = Math.min(tx, ty) + gap;
  return { x: c.x + ux * tt, y: c.y + uy * tt };
}

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const nodes: string[] = task.payload.nodes ?? [];
  const n = nodes.length;
  const edges: Edge[] = (value?.edges ?? []).filter((e) => nodes.includes(e.from) && nodes.includes(e.to));
  const need = Math.max(1, n - 1);
  const labelled = edges.filter((e) => e.label.trim()).length;

  const wrapRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [dims, setDims] = useState<{ w: number; h: number }[]>([]);
  const [from, setFrom] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  // measure canvas + node boxes (labels wrap differently at 375px and on desktop)
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setSize((p) => (p.w === w && p.h === h ? p : { w, h }));
      const d = nodeRefs.current.slice(0, n).map((b) => ({ w: b?.offsetWidth ?? 0, h: b?.offsetHeight ?? 0 }));
      setDims((p) => (p.length === d.length && p.every((x, i) => x.w === d[i].w && x.h === d[i].h) ? p : d));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    nodeRefs.current.slice(0, n).forEach((b) => b && ro.observe(b));
    return () => ro.disconnect();
  }, [n]);

  const ready = size.w > 0 && dims.length === n && dims.every((d) => d.w > 0);
  const maxHalfW = Math.max(0, ...dims.map((d) => d.w / 2));
  const maxHalfH = Math.max(0, ...dims.map((d) => d.h / 2));
  const cx = size.w / 2;
  const cy = size.h / 2;
  const rx = Math.max(20, cx - maxHalfW - PAD);
  const ry = Math.max(20, cy - maxHalfH - PAD);
  const offset = n % 2 === 0 ? Math.PI / n : 0;
  const pos: Pt[] = nodes.map((_, i) => {
    const a = -Math.PI / 2 + offset + (2 * Math.PI * i) / n;
    const hw = (dims[i]?.w ?? 0) / 2;
    const hh = (dims[i]?.h ?? 0) / 2;
    const x = Math.min(Math.max(cx + rx * Math.cos(a), hw + PAD), size.w - hw - PAD);
    const y = Math.min(Math.max(cy + ry * Math.sin(a), hh + PAD), size.h - hh - PAD);
    return { x, y };
  });
  const nodeMaxW = size.w ? Math.round(Math.min(170, Math.max(92, size.w * 0.3))) : 140;

  const geometry = (fi: number, ti: number, both: boolean) => {
    const a = pos[fi];
    const b = pos[ti];
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // two arrows between the same nodes → draw them side by side
    const shift = both ? 9 : 0;
    const nx = (-dy / len) * shift;
    const ny = (dx / len) * shift;
    const A = { x: a.x + nx, y: a.y + ny };
    const B = { x: b.x + nx, y: b.y + ny };
    dx = B.x - A.x;
    dy = B.y - A.y;
    const p1 = boxExit(A, (dims[fi]?.w ?? 0) / 2, (dims[fi]?.h ?? 0) / 2, dx, dy, 3);
    const p2 = boxExit(B, (dims[ti]?.w ?? 0) / 2, (dims[ti]?.h ?? 0) / 2, -dx, -dy, 5);
    return { p1, p2, mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 } };
  };

  const edgeIndex = (fi: number, ti: number) => edges.findIndex((e) => e.from === nodes[fi] && e.to === nodes[ti]);
  const hasReverse = (e: Edge) => edges.some((o) => o.from === e.to && o.to === e.from);

  const openDraft = (d: Draft) => {
    setDraft(d);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const clickNode = (i: number) => {
    if (disabled) return;
    if (draft) setDraft(null);
    if (from === null || draft) return setFrom(i);
    if (from === i) return setFrom(null);
    const existing = edgeIndex(from, i);
    openDraft({ from, to: i, label: existing >= 0 ? edges[existing].label : "", edit: existing >= 0 ? existing : null });
    setFrom(null);
  };

  const save = (label: string) => {
    if (!draft || !label.trim()) return;
    const e: Edge = { from: nodes[draft.from], to: nodes[draft.to], label: label.trim() };
    let next: Edge[];
    if (draft.edit !== null) next = edges.map((x, k) => (k === draft.edit ? e : x));
    else {
      const dup = edgeIndex(draft.from, draft.to);
      next = dup >= 0 ? edges.map((x, k) => (k === dup ? e : x)) : [...edges, e];
    }
    onChange({ edges: next });
    setDraft(null);
  };

  const remove = (k: number) => {
    onChange({ edges: edges.filter((_, i) => i !== k) });
    if (draft?.edit === k) setDraft(null);
  };

  const suggestions = (t.raw("concept_map.suggestions") as string[]) ?? [];

  const status = disabled
    ? null
    : draft
      ? t("concept_map.nameLink")
      : from !== null
        ? t("concept_map.pickTarget", { node: nodes[from] })
        : t("concept_map.pickSource");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {status && (
          <p className="flex items-center gap-1.5 text-sm text-fg-muted" aria-live="polite">
            <MousePointerClick className="size-4 shrink-0 text-primary" aria-hidden />
            {status}
          </p>
        )}
        <Chip tone={labelled >= need ? "primary" : "neutral"}>
          {labelled >= need && <Check />}
          {t("concept_map.progress", { n: labelled, need })}
        </Chip>
      </div>

      {/* canvas */}
      <div
        ref={wrapRef}
        className="bg-grid relative h-[340px] touch-manipulation overflow-hidden rounded-xl border-[1.5px] border-line-strong bg-bg-soft sm:h-[400px]"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setFrom(null);
            setDraft(null);
          }
        }}
      >
        {ready && (
          <svg className="pointer-events-none absolute inset-0" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden>
            <defs>
              <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0.5 L10,5 L0,9.5 z" className="fill-fg-muted" />
              </marker>
              <marker id={`${uid}-p`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0.5 L10,5 L0,9.5 z" className="fill-primary" />
              </marker>
            </defs>
            {edges.map((e, k) => {
              const fi = nodes.indexOf(e.from);
              const ti = nodes.indexOf(e.to);
              const g = geometry(fi, ti, hasReverse(e));
              const active = draft?.edit === k;
              return (
                <line
                  key={k}
                  x1={g.p1.x}
                  y1={g.p1.y}
                  x2={g.p2.x}
                  y2={g.p2.y}
                  className={active ? "stroke-primary" : "stroke-fg-muted"}
                  strokeWidth={active ? 2.25 : 1.75}
                  strokeLinecap="round"
                  markerEnd={`url(#${uid}-${active ? "p" : "a"})`}
                />
              );
            })}
            {draft && draft.edit === null && (() => {
              const g = geometry(draft.from, draft.to, edges.some((e) => e.from === nodes[draft.to] && e.to === nodes[draft.from]));
              return (
                <line
                  x1={g.p1.x}
                  y1={g.p1.y}
                  x2={g.p2.x}
                  y2={g.p2.y}
                  className="stroke-primary"
                  strokeWidth={2.25}
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                  markerEnd={`url(#${uid}-p)`}
                />
              );
            })()}
          </svg>
        )}

        {/* link labels */}
        {ready &&
          edges.map((e, k) => {
            const g = geometry(nodes.indexOf(e.from), nodes.indexOf(e.to), hasReverse(e));
            return (
              <button
                key={`l${k}`}
                type="button"
                disabled={disabled}
                onClick={() => openDraft({ from: nodes.indexOf(e.from), to: nodes.indexOf(e.to), label: e.label, edit: k })}
                className={cn(
                  "absolute z-10 max-w-[7.5rem] -translate-x-1/2 -translate-y-1/2 truncate rounded-full border bg-card px-2 py-0.5 text-[11px] font-semibold leading-4  transition-colors disabled:cursor-default",
                  draft?.edit === k ? "border-primary text-primary" : "border-line text-fg-muted hover:border-primary/50 hover:text-fg",
                )}
                style={{ left: g.mid.x, top: g.mid.y }}
                title={`${e.from} → ${e.label} → ${e.to}`}
                aria-label={t("concept_map.editLink", { from: e.from, label: e.label, to: e.to })}
              >
                {e.label}
              </button>
            );
          })}

        {/* nodes */}
        {nodes.map((label, i) => {
          const isFrom = from === i;
          const inDraft = draft && (draft.from === i || draft.to === i);
          const linked = edges.some((e) => e.from === label || e.to === label);
          return (
            <button
              key={i}
              ref={(el) => {
                nodeRefs.current[i] = el;
              }}
              type="button"
              disabled={disabled}
              onClick={() => clickNode(i)}
              aria-pressed={isFrom}
              className={cn(
                "absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-xl border px-2.5 py-2 text-center text-[13px] font-semibold leading-tight  transition-[background-color,border-color,box-shadow,opacity] duration-150 disabled:cursor-default sm:text-sm",
                ready ? "opacity-100" : "opacity-0",
                isFrom
                  ? "border-primary bg-primary text-primary-fg shadow-[4px_4px_0_0_var(--step)] ring-4 ring-primary/20"
                  : inDraft
                    ? "border-primary bg-primary-soft text-fg ring-3 ring-primary/15"
                    : linked
                      ? "border-line-strong bg-card text-fg hover:border-primary/60"
                      : "border-dashed border-line-strong bg-card text-fg hover:border-primary/60",
              )}
              style={{ left: pos[i]?.x ?? 0, top: pos[i]?.y ?? 0, maxWidth: nodeMaxW, minWidth: 64 }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* link editor ("popover" under the canvas — comfortable on phones) */}
      {draft && !disabled && (
        <div className="animate-fade-up rounded-2xl border border-primary/40 bg-card p-3.5 shadow-[4px_4px_0_0_var(--step)]" role="dialog" aria-label={t("concept_map.nameLink")}>
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5 text-sm font-semibold">
            <span className="rounded-lg bg-bg-soft px-2 py-1">{nodes[draft.from]}</span>
            <ArrowRight className="size-4 text-primary" aria-hidden />
            <span className="rounded-lg bg-bg-soft px-2 py-1">{nodes[draft.to]}</span>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, from: draft.to, to: draft.from, edit: draft.edit })}
              className="ml-auto grid size-9 place-items-center rounded-lg text-fg-muted transition-colors hover:bg-bg-soft hover:text-fg"
              aria-label={t("concept_map.swap")}
              title={t("concept_map.swap")}
            >
              <ArrowLeftRight className="size-4" />
            </button>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              save(draft.label);
            }}
          >
            <Input
              ref={inputRef}
              value={draft.label}
              maxLength={60}
              aria-label={t("concept_map.labelInput")}
              placeholder={t("concept_map.labelPlaceholder")}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Escape") setDraft(null);
              }}
            />
            <Button type="submit" disabled={!draft.label.trim()} aria-label={t("concept_map.save")}>
              <Check /> <span className="hidden sm:inline">{t("concept_map.save")}</span>
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={() => setDraft(null)} aria-label={t("concept_map.cancel")}>
              <X />
            </Button>
          </form>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => save(s)}
                className="h-8 rounded-full border border-line-strong bg-bg-soft px-3 text-xs font-semibold text-fg-muted transition-colors hover:border-primary/50 hover:bg-primary-soft hover:text-primary"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* links list */}
      {edges.length > 0 ? (
        <ul className="space-y-1.5" aria-label={t("concept_map.listLabel")}>
          {edges.map((e, k) => (
            <li key={k} className="flex items-center gap-2 rounded-xl border border-line bg-card py-1.5 pl-3 pr-1.5 text-sm">
              <Waypoints className="size-4 shrink-0 text-fg-faint" aria-hidden />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="font-semibold">{e.from}</span>
                <span className="mx-1.5 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary">
                  {e.label}
                  <ArrowRight className="size-3" aria-hidden />
                </span>
                <span className="font-semibold">{e.to}</span>
              </span>
              {!disabled && (
                <>
                  <button
                    type="button"
                    onClick={() => openDraft({ from: nodes.indexOf(e.from), to: nodes.indexOf(e.to), label: e.label, edit: k })}
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-fg-faint transition-colors hover:bg-bg-soft hover:text-fg"
                    aria-label={t("concept_map.editLink", { from: e.from, label: e.label, to: e.to })}
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(k)}
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-fg-faint transition-colors hover:bg-bg-soft hover:text-error"
                    aria-label={t("concept_map.remove", { from: e.from, to: e.to })}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-center text-sm text-fg-muted">{t("concept_map.empty", { need })}</p>
      )}
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v, task) => {
    const nodes: string[] = task.payload.nodes ?? [];
    const ok = (v?.edges ?? []).filter((e) => e.label?.trim() && nodes.includes(e.from) && nodes.includes(e.to)).length;
    return ok >= Math.max(1, nodes.length - 1);
  },
};
export default mod;
