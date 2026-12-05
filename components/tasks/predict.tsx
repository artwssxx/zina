"use client";

import { useId } from "react";
import { Eye, Lock, Telescope } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Chip } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type A = { prediction: string; explanation: string; locked?: boolean };

const MIN_PREDICTION = 8;

function PhaseDot({ n, active, done }: { n: number; active: boolean; done: boolean }) {
  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold transition-colors",
        done ? "bg-primary text-primary-fg" : active ? "border-2 border-primary text-primary" : "border border-line-strong text-fg-faint",
      )}
      aria-hidden
    >
      {n}
    </span>
  );
}

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const pid = useId();
  const eid = useId();
  const v: A = { prediction: "", explanation: "", locked: false, ...(value ?? {}) };
  const setup = String(task.payload.setup ?? "");
  const question = String(task.payload.question ?? "");
  const reveal = String(task.payload.reveal ?? "");
  const locked = !!v.locked;
  const canLock = v.prediction.trim().length >= MIN_PREDICTION && !disabled;

  return (
    <div className="space-y-4">
      {(setup || question) && (
        <div className="rounded-xl border-[1.5px] border-line-strong bg-bg-soft px-4 py-3.5 sm:px-5">
          {setup && <p className="text-[15px] leading-relaxed text-fg">{setup}</p>}
          {question && (
            <p className={cn("flex items-start gap-2 text-[15px] font-bold leading-snug", setup && "mt-2.5")}>
              <Telescope className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {question}
            </p>
          )}
        </div>
      )}

      {/* phase 1 — prediction */}
      <section aria-labelledby={`${pid}-h`}>
        <div className="mb-2 flex items-center gap-2">
          <PhaseDot n={1} active={!locked} done={locked} />
          <h3 id={`${pid}-h`} className="text-sm font-bold">
            {t("predict.step1")}
          </h3>
          {locked && (
            <Chip tone="neutral" className="ml-auto animate-pop">
              <Lock /> {t("predict.locked")}
            </Chip>
          )}
        </div>
        {locked ? (
          <div className="relative rounded-xl border border-line bg-bg-sunk px-4 py-3 pr-11">
            <Lock className="absolute right-3.5 top-3.5 size-4 text-fg-faint" aria-hidden />
            <p className="sr-only">{t("predict.yourPrediction")}</p>
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg">{v.prediction}</p>
          </div>
        ) : (
          <>
            <label htmlFor={pid} className="sr-only">
              {t("predict.yourPrediction")}
            </label>
            <Textarea
              id={pid}
              rows={3}
              value={v.prediction}
              disabled={disabled}
              placeholder={t("predict.placeholder")}
              onChange={(e) => onChange({ ...v, prediction: e.target.value })}
            />
            {!disabled && (
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                <Button onClick={() => onChange({ ...v, locked: true })} disabled={!canLock}>
                  <Lock /> {t("predict.lock")}
                </Button>
                <p className="text-xs text-fg-faint">{t("predict.lockHint")}</p>
              </div>
            )}
          </>
        )}
      </section>

      {/* phase 2 — reveal + explanation */}
      {locked ? (
        <section className="space-y-3" aria-labelledby={`${eid}-h`}>
          <div className="animate-fade-up rounded-2xl border border-primary/30 bg-primary-soft/60 px-4 py-3.5  sm:px-5">
            <p className="mb-1.5 flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-primary">
              <Eye className="size-4" aria-hidden />
              {t("predict.revealTitle")}
            </p>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-fg">{reveal}</p>
          </div>
          <div className="animate-fade-up [animation-delay:120ms]">
            <div className="mb-2 flex items-center gap-2">
              <PhaseDot n={2} active={v.explanation.trim().length <= 20} done={v.explanation.trim().length > 20} />
              <h3 id={`${eid}-h`} className="text-sm font-bold">
                <label htmlFor={eid}>{t("predict.step2")}</label>
              </h3>
            </div>
            <p className="mb-2 text-xs text-fg-muted">{t("predict.step2Hint")}</p>
            <Textarea
              id={eid}
              rows={4}
              value={v.explanation}
              disabled={disabled}
              placeholder={t("predict.explainPlaceholder")}
              onChange={(e) => onChange({ ...v, explanation: e.target.value })}
            />
          </div>
        </section>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-fg-faint">
          <PhaseDot n={2} active={false} done={false} />
          <Eye className="size-4" aria-hidden />
          {t("predict.revealLocked")}
        </div>
      )}
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => !!v?.locked && (v.explanation?.trim().length ?? 0) > 20,
};
export default mod;
