"use client";

import { ArrowRight, Eye, RotateCcw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AiErrorNote, Skeleton } from "@/components/ui/misc";
import { Markdown } from "@/components/markdown";
import { api, ApiError } from "@/lib/api";
import type { Attempt, Task } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Similar {
  prompt: string;
  steps: string[];
  answer_summary: string;
}

/**
 * Honest exit = a FADED worked example of a SIMILAR task: step 1 is shown, each next step the learner tries first,
 * then reveals and compares. Then back to their own task with a clean slate.
 */
export function HonestExit({ task, attempt, onClose, onReturn }: { task: Task; attempt?: Attempt; onClose: () => void; onReturn: () => void }) {
  const t = useTranslations("task");
  const [data, setData] = useState<Similar | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(1);
  const [tries, setTries] = useState<Record<number, string>>({});

  async function load() {
    setErr(null);
    try {
      const r = await api<{ similar_task: Similar }>("/api/similar", { task, hintsUsed: attempt?.hints_used ?? 0, fails: attempt?.fails ?? 0 });
      setData(r.similar_task);
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    }
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finished = data && revealed >= data.steps.length;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-bg/70 backdrop-blur-sm md:items-center md:p-6" role="dialog" aria-modal>
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-line bg-card shadow-[4px_4px_0_0_var(--step)] md:rounded-3xl animate-fade-up">
        <div className="flex items-center justify-between border-b border-line p-4 md:p-5">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase text-[#9a5b00] dark:text-accent">{t("exit.badge")}</p>
            <p className="text-lg font-bold">{t("exit.title")}</p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="close">
            <X />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-5 scrollbar-thin">
          {err && <AiErrorNote code={err} onRetry={load} />}
          {!data && !err && (
            <div className="space-y-3">
              <Skeleton className="h-16" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          )}
          {data && (
            <>
              <div className="mb-4 rounded-xl bg-bg-soft p-4">
                <p className="mb-1 font-mono text-[11px] font-bold uppercase text-fg-faint">{t("exit.similar")}</p>
                <Markdown>{data.prompt}</Markdown>
              </div>
              <p className="mb-3 text-sm text-fg-muted">{t("exit.fadedNote")}</p>
              <ol className="space-y-3">
                {data.steps.map((s, i) => {
                  const open = i < revealed;
                  const current = i === revealed;
                  if (!open && !current) return null;
                  return (
                    <li key={i} className={cn("rounded-xl border p-3.5", open ? "border-line bg-card" : "border-primary/30 bg-primary-soft/40")}>
                      <p className="mb-1.5 text-xs font-bold text-fg-faint">{t("exit.step", { n: i + 1 })}</p>
                      {open ? (
                        <>
                          {tries[i] && (
                            <p className="mb-2 rounded-lg bg-bg-soft px-3 py-2 text-sm text-fg-muted">
                              <span className="font-semibold">{t("exit.yourTry")}: </span>
                              {tries[i]}
                            </p>
                          )}
                          <Markdown className="text-[15px]">{s}</Markdown>
                        </>
                      ) : (
                        <>
                          <p className="mb-2 text-sm font-semibold">{t("exit.tryNext")}</p>
                          <Textarea rows={2} value={tries[i] ?? ""} onChange={(e) => setTries({ ...tries, [i]: e.target.value })} placeholder={t("exit.tryPlaceholder")} />
                          <Button size="sm" variant="secondary" className="mt-2" disabled={(tries[i] ?? "").trim().length < 3} onClick={() => setRevealed(i + 1)}>
                            <Eye /> {t("exit.reveal")}
                          </Button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ol>
              {finished && (
                <div className="mt-4 rounded-xl bg-accent-soft/70 p-4 animate-fade-up">
                  <p className="mb-1 font-mono text-[11px] font-bold uppercase text-[#7a5600] dark:text-accent">{t("exit.result")}</p>
                  <Markdown>{data.answer_summary}</Markdown>
                </div>
              )}
            </>
          )}
        </div>
        <div className="border-t border-line p-4 md:p-5">
          <Button className="w-full" disabled={!finished} onClick={onReturn}>
            <RotateCcw /> {t("exit.back")} <ArrowRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
