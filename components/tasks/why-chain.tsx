"use client";

import { ArrowDown, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { TaskModule, TaskViewProps } from "./types";

type Link = { cause: string; effect: string; because: string };
type A = { links: Link[] };

const empty = (): Link => ({ cause: "", effect: "", because: "" });

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const n = Math.max(2, Math.min(4, Number(task.payload.links) || 3));
  const links = value?.links?.length ? value.links : Array.from({ length: 2 }, empty);
  const set = (i: number, patch: Partial<Link>) => {
    const next = links.map((l, k) => (k === i ? { ...l, ...patch } : l));
    // the effect of link i is naturally the cause of link i+1
    if (patch.effect !== undefined && next[i + 1] && (!next[i + 1].cause || next[i + 1].cause === links[i].effect)) {
      next[i + 1] = { ...next[i + 1], cause: patch.effect };
    }
    onChange({ links: next });
  };
  return (
    <div>
      {task.payload.start && (
        <div className="mb-3 rounded-xl border border-dashed border-primary/40 bg-primary-soft/50 px-4 py-2.5 text-sm">
          <span className="font-semibold text-primary">{t("why_chain.start")}: </span>
          {task.payload.start}
        </div>
      )}
      <ol className="space-y-1">
        {links.map((l, i) => (
          <li key={i}>
            <div className="rounded-xl border-[1.5px] border-line-strong bg-card p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase text-fg-faint">{t("why_chain.link", { n: i + 1 })}</span>
                {links.length > 2 && !disabled && (
                  <button type="button" className="grid size-8 place-items-center rounded-lg text-fg-faint hover:bg-bg-soft hover:text-error" onClick={() => onChange({ links: links.filter((_, k) => k !== i) })} aria-label={t("why_chain.remove")}>
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                <Input value={l.cause} disabled={disabled} placeholder={t("why_chain.cause")} onChange={(e) => set(i, { cause: e.target.value })} />
                <span className="hidden px-1 text-lg font-bold text-accent sm:block">→</span>
                <Input value={l.effect} disabled={disabled} placeholder={t("why_chain.effect")} onChange={(e) => set(i, { effect: e.target.value })} />
              </div>
              <Textarea
                className="mt-2 min-h-16"
                rows={2}
                value={l.because}
                disabled={disabled}
                placeholder={t("why_chain.because")}
                onChange={(e) => set(i, { because: e.target.value })}
              />
            </div>
            {i < links.length - 1 && <ArrowDown className="mx-auto my-1 size-5 text-accent" />}
          </li>
        ))}
      </ol>
      {links.length < n + 1 && links.length < 4 && !disabled && (
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => onChange({ links: [...links, { ...empty(), cause: links[links.length - 1]?.effect ?? "" }] })}>
          <Plus /> {t("why_chain.add")}
        </Button>
      )}
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => (v?.links ?? []).filter((l) => l.cause.trim() && l.effect.trim() && l.because.trim()).length >= 2,
  evidence: true,
};
export default mod;
