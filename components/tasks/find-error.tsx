"use client";

import { Search, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import { splitSentences, cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type A = { error: string; explanation: string; flagged?: number[] };

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const v: A = value ?? { error: "", explanation: "", flagged: [] };
  const sentences = splitSentences(String(task.payload.other_answer ?? ""));
  const flagged = v.flagged ?? [];
  return (
    <div className="space-y-3">
      <div className="rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-fg-muted">
          <span className="grid size-7 place-items-center rounded-full bg-card"><UserRound className="size-4" /></span>
          {t("find_error.otherStudent")}
        </div>
        <p className="text-[15px] leading-relaxed">
          {sentences.map((s, i) => (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => {
                const f = flagged.includes(i) ? flagged.filter((x) => x !== i) : [...flagged, i];
                onChange({ ...v, flagged: f, error: f.map((k) => sentences[k]).join(" ") || v.error });
              }}
              className={cn(
                "mr-1 inline rounded-md px-0.5 text-left transition-colors [box-decoration-break:clone]",
                flagged.includes(i) ? "bg-error-soft text-fg underline decoration-error decoration-wavy decoration-2 underline-offset-4" : "hover:bg-card",
              )}
            >
              {s}
            </button>
          ))}
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-fg-faint"><Search className="size-3.5" /> {t("find_error.tapHint")}</p>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-bold">{t("find_error.whatsWrong")}</p>
        <Textarea rows={2} className="min-h-14" disabled={disabled} value={v.error} onChange={(e) => onChange({ ...v, error: e.target.value })} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-bold">{t("find_error.why")}</p>
        <Textarea rows={3} disabled={disabled} value={v.explanation} onChange={(e) => onChange({ ...v, explanation: e.target.value })} />
      </div>
    </div>
  );
}

const mod: TaskModule<A> = { View, isComplete: (v) => !!v?.error?.trim() && (v?.explanation?.trim().length ?? 0) > 15 };
export default mod;
