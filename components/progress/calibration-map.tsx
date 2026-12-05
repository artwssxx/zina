"use client";

import { AlertTriangle, Eye, ShieldCheck, Sprout } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useZina } from "@/lib/store";
import { cn } from "@/lib/utils";
import { calibrationStats, CALIBRATION_MIN } from "./compute";
import { CountUp, MONO } from "./visuals";

type QuadKey = "sureRight" | "sureWrong" | "unsureRight" | "unsureWrong";

/**
 * Colours carry meaning: emerald = solid knowledge, terracotta = the danger zone (sure but wrong),
 * lapis = hidden knowledge (unsure but right), saffron = honest growth zone.
 * The two quadrants that matter most stand on a hard shadow in their own colour once they have bets.
 */
const QUADS: Record<QuadKey, { icon: React.ComponentType<{ className?: string }>; tile: string; ink: string; step?: string }> = {
  sureRight: { icon: ShieldCheck, tile: "border-primary/60 bg-primary-soft", ink: "text-primary" },
  sureWrong: { icon: AlertTriangle, tile: "border-error bg-error-soft", ink: "text-error", step: "shadow-[4px_4px_0_0_var(--error)]" },
  unsureRight: { icon: Eye, tile: "border-info bg-info-soft", ink: "text-info", step: "shadow-[4px_4px_0_0_var(--info)]" },
  unsureWrong: { icon: Sprout, tile: "border-accent bg-accent-soft", ink: "text-[#7a5600] dark:text-accent" },
};

const ORDER: QuadKey[] = ["sureRight", "sureWrong", "unsureRight", "unsureWrong"];

/** Tiny 2×2 glyph used when there are no bets yet. */
function MatrixGlyph() {
  const cells = ["border-primary/60 bg-primary-soft", "border-error bg-error-soft", "border-info bg-info-soft", "border-accent bg-accent-soft"];
  return (
    <div className="grid size-16 grid-cols-2 gap-1" aria-hidden>
      {cells.map((c, i) => (
        <span key={i} className={cn("animate-pop rounded-[4px] border-[1.5px]", c)} style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  );
}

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
      <div className={cn("flex flex-col items-center rounded-xl border-[1.5px] border-dashed border-line-strong px-6 py-8 text-center sm:py-10", className)}>
        <MatrixGlyph />
        <h3 className="mt-5 font-display text-lg font-semibold">{t("emptyTitle")}</h3>
        <p className="mx-auto mt-1.5 max-w-lg text-fg-muted">{t("emptyBody")}</p>
        <div className="mx-auto mt-5 flex flex-wrap justify-center gap-2">
          {(["guess", "think", "sure"] as const).map((k, i) => (
            <span key={k} className="rounded-md border-[1.5px] border-line-strong bg-card px-3 py-1 font-mono text-xs font-medium text-fg-muted">
              <span className="mr-1.5 text-fg-faint">{i + 1}</span>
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
    const i = ORDER.indexOf(k);
    return (
      <div
        key={k}
        className={cn(
          "flex min-h-36 animate-pop flex-col rounded-xl border-[1.5px] p-3.5 sm:min-h-40 sm:p-4",
          q.tile,
          n > 0 && q.step,
        )}
        style={{ animationDelay: `${i * 90}ms` }}
      >
        <p className={cn("flex items-center gap-1.5 text-sm font-bold leading-tight", q.ink)}>
          <Icon className="size-4 shrink-0" />
          <span>{t(`q.${k}.title`)}</span>
        </p>
        <p className="mt-1.5 text-xs leading-snug text-fg-muted">{t(`q.${k}.body`)}</p>
        <div className="mt-auto flex items-baseline justify-between gap-2 pt-3">
          <CountUp value={n} className={cn("font-display text-4xl font-semibold leading-none", n > 0 ? q.ink : "text-fg-faint")} />
          <span className={cn(MONO, "text-fg-muted")}>{pct(n)}%</span>
        </div>
      </div>
    );
  };

  return (
    <div className={className}>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2.5 sm:gap-3.5">
        <div />
        <p className={cn(MONO, "text-center text-fg-muted")}>{t("correct")}</p>
        <p className={cn(MONO, "text-center text-fg-muted")}>{t("wrong")}</p>

        <p className={cn(MONO, "rotate-180 self-center text-fg-muted [writing-mode:vertical-rl]")}>{t("sure")}</p>
        {cell("sureRight")}
        {cell("sureWrong")}

        <p className={cn(MONO, "rotate-180 self-center text-fg-muted [writing-mode:vertical-rl]")}>{t("unsure")}</p>
        {cell("unsureRight")}
        {cell("unsureWrong")}
      </div>

      <div className="mt-7 grid gap-5 border-t-[1.5px] border-line-strong pt-6 sm:grid-cols-[auto_1fr] sm:gap-8">
        <div>
          <p className="font-display text-5xl font-semibold leading-none">
            <CountUp value={st.match} />
            <span className="text-3xl text-fg-faint">%</span>
          </p>
          <p className={cn(MONO, "mt-2 text-fg-muted")}>{t("betsN", { n: st.total })}</p>
        </div>
        <div className="min-w-0">
          <p className="font-semibold">{t("score", { pct: st.match })}</p>
          <ul className="mt-1.5 space-y-0.5 text-sm text-fg-muted">
            {st.sureAcc !== null && <li>{t("sureAcc", { pct: st.sureAcc })}</li>}
            {st.unsureAcc !== null && <li>{t("unsureAcc", { pct: st.unsureAcc })}</li>}
          </ul>
          <p
            className={cn(
              "mt-3 border-l-4 py-0.5 pl-3 text-sm",
              st.verdict === "danger" ? "border-error" : st.verdict === "hidden" ? "border-info" : "border-accent",
            )}
          >
            {t(`verdict.${st.verdict}`, { n: CALIBRATION_MIN })}
          </p>
        </div>
      </div>
    </div>
  );
}
