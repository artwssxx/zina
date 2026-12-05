"use client";

import { AlertTriangle, Eye, Gauge, ShieldCheck, Sprout } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useZina } from "@/lib/store";
import { cn } from "@/lib/utils";
import { calibrationStats, CALIBRATION_MIN } from "./compute";

type QuadKey = "sureRight" | "sureWrong" | "unsureRight" | "unsureWrong";

const QUADS: Record<QuadKey, { icon: React.ComponentType<{ className?: string }>; box: string; ink: string }> = {
  sureRight: { icon: ShieldCheck, box: "bg-primary-soft border-primary/25", ink: "text-primary" },
  sureWrong: { icon: AlertTriangle, box: "bg-error-soft border-error/40", ink: "text-error" },
  unsureRight: { icon: Eye, box: "bg-info-soft border-info/25", ink: "text-info" },
  unsureWrong: { icon: Sprout, box: "bg-accent-soft border-accent/40", ink: "text-[#7a5600] dark:text-accent" },
};

/** Metacognition widget: confidence bets vs. outcomes as a 2×2 matrix. */
export function CalibrationMap({ className, conceptIds }: { className?: string; conceptIds?: string[] }) {
  const t = useTranslations("gaps.calibration");
  const calibration = useZina((s) => s.calibration);
  const entries = useMemo(() => {
    if (!conceptIds) return calibration;
    const set = new Set(conceptIds);
    return calibration.filter((e) => set.has(e.concept_id));
  }, [calibration, conceptIds]);
  const st = useMemo(() => calibrationStats(entries), [entries]);

  if (!st.total) {
    return (
      <div className={cn("rounded-2xl border border-dashed border-line-strong p-6 text-center sm:p-8", className)}>
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
          <Gauge className="size-6" />
        </div>
        <h3 className="text-lg font-bold">{t("emptyTitle")}</h3>
        <p className="mx-auto mt-1 max-w-lg text-fg-muted">{t("emptyBody")}</p>
        <div className="mx-auto mt-5 flex max-w-md flex-wrap justify-center gap-2 text-sm">
          {(["guess", "think", "sure"] as const).map((k) => (
            <span key={k} className="rounded-full border border-line bg-bg-soft px-3 py-1 font-semibold text-fg-muted">
              {t(`levels.${k}`)}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const pct = (n: number) => Math.round((n / st.total) * 100);
  const cell = (k: QuadKey) => {
    const q = QUADS[k];
    const Icon = q.icon;
    const n = st[k];
    return (
      <div
        key={k}
        className={cn(
          "flex min-h-32 flex-col rounded-xl border p-3.5 transition-shadow sm:min-h-36 sm:p-4",
          q.box,
          k === "sureWrong" && n > 0 && "shadow-[0_0_0_3px_color-mix(in_srgb,var(--error)_18%,transparent)]",
        )}
      >
        <div className={cn("flex items-center gap-1.5 text-sm font-bold", q.ink)}>
          <Icon className="size-4 shrink-0" />
          <span className="leading-tight">{t(`q.${k}.title`)}</span>
        </div>
        <p className="mt-1 text-xs leading-snug text-fg-muted">{t(`q.${k}.body`)}</p>
        <div className="mt-auto flex items-baseline gap-2 pt-3">
          <span className="text-3xl font-extrabold tabular-nums">{n}</span>
          <span className="text-sm font-semibold tabular-nums text-fg-muted">{pct(n)}%</span>
        </div>
      </div>
    );
  };

  return (
    <div className={className}>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2 sm:gap-3">
        <div />
        <p className="text-center text-xs font-bold uppercase tracking-wide text-fg-faint">{t("correct")}</p>
        <p className="text-center text-xs font-bold uppercase tracking-wide text-fg-faint">{t("wrong")}</p>

        <p className="self-center text-xs font-bold uppercase tracking-wide text-fg-faint [writing-mode:vertical-rl] rotate-180">
          {t("sure")}
        </p>
        {cell("sureRight")}
        {cell("sureWrong")}

        <p className="self-center text-xs font-bold uppercase tracking-wide text-fg-faint [writing-mode:vertical-rl] rotate-180">
          {t("unsure")}
        </p>
        {cell("unsureRight")}
        {cell("unsureWrong")}
      </div>

      <div className="mt-5 rounded-xl bg-bg-soft p-4">
        <p className="font-semibold">
          {t("score", { pct: st.match })} <span className="font-normal text-fg-muted">{t("bets", { n: st.total })}</span>
        </p>
        <ul className="mt-1.5 space-y-0.5 text-sm text-fg-muted">
          {st.sureAcc !== null && <li>{t("sureAcc", { pct: st.sureAcc })}</li>}
          {st.unsureAcc !== null && <li>{t("unsureAcc", { pct: st.unsureAcc })}</li>}
        </ul>
        <p
          className={cn(
            "mt-3 border-l-3 pl-3 text-sm",
            st.verdict === "danger" ? "border-error" : st.verdict === "hidden" ? "border-info" : "border-accent",
          )}
        >
          {t(`verdict.${st.verdict}`, { n: CALIBRATION_MIN })}
        </p>
      </div>
    </div>
  );
}
