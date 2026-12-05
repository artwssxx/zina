"use client";

import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import type { TaskModule, TaskViewProps } from "./types";

type A = { thesis: string; reasons: [string, string]; evidence: string };

function Part({ n, label, hint, children }: { n: string; label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="relative rounded-xl border-[1.5px] border-line-strong bg-card p-3 pl-12 ">
      <span className="absolute left-3 top-3 grid size-7 place-items-center rounded-lg bg-primary-soft text-xs font-extrabold text-primary">{n}</span>
      <p className="text-sm font-bold">{label}</p>
      <p className="mb-2 text-xs text-fg-muted">{hint}</p>
      {children}
    </div>
  );
}

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const v: A = value ?? { thesis: "", reasons: ["", ""], evidence: "" };
  const set = (patch: Partial<A>) => onChange({ ...v, ...patch });
  return (
    <div className="space-y-3">
      {task.payload.question && <p className="rounded-xl bg-bg-soft px-4 py-2.5 text-sm font-semibold">{task.payload.question}</p>}
      <Part n="1" label={t("argument.thesis")} hint={t("argument.thesisHint")}>
        <Textarea rows={2} className="min-h-14" disabled={disabled} value={v.thesis} onChange={(e) => set({ thesis: e.target.value })} />
      </Part>
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1].map((i) => (
          <Part key={i} n={`2.${i + 1}`} label={t("argument.reason", { n: i + 1 })} hint={t("argument.reasonHint")}>
            <Textarea
              rows={3}
              className="min-h-20"
              disabled={disabled}
              value={v.reasons[i]}
              onChange={(e) => {
                const r = [...v.reasons] as [string, string];
                r[i] = e.target.value;
                set({ reasons: r });
              }}
            />
          </Part>
        ))}
      </div>
      <Part n="3" label={t("argument.evidence")} hint={t("argument.evidenceHint")}>
        <Textarea rows={2} className="min-h-14" disabled={disabled} value={v.evidence} onChange={(e) => set({ evidence: e.target.value })} />
      </Part>
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => !!v && !!v.thesis.trim() && v.reasons.every((r) => r.trim()) && !!v.evidence.trim(),
  evidence: true,
};
export default mod;
