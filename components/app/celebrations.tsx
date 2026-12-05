"use client";

import { ArrowUpRight, Award, Flag, Target } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useZina, type Celebration } from "@/lib/store";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

function Toast({ c }: { c: Celebration }) {
  const t = useTranslations("game");
  const pop = useZina((s) => s.popCelebration);
  useEffect(() => {
    const id = setTimeout(() => pop(c.id), c.type === "xp" ? 2200 : 4200);
    return () => clearTimeout(id);
  }, [c, pop]);
  if (c.type === "xp")
    return (
      <div className="animate-pop rounded-lg border-[1.5px] border-fg bg-accent px-4 py-2 font-display text-sm font-bold text-[#2b1f00] shadow-[3px_3px_0_0_var(--step)] tabular-nums">
        +{c.amount} XP
      </div>
    );
  if (c.type === "badge")
    return (
      <div className="flex animate-fade-up items-center gap-3 rounded-xl border-[1.5px] border-fg bg-card px-4 py-3 shadow-[4px_4px_0_0_var(--step)]">
        <span className="grid size-9 place-items-center rounded-lg border-[1.5px] border-fg bg-accent text-[#2b1f00]"><Award className="size-5" /></span>
        <div>
          <p className="text-xs font-semibold text-fg-muted">{t("newBadge")}</p>
          <p className="font-bold">{t(`badges.${c.key}.name`)}</p>
        </div>
      </div>
    );
  if (c.type === "quest")
    return (
      <div className="flex animate-fade-up items-center gap-3 rounded-xl border-[1.5px] border-fg bg-card px-4 py-3 shadow-[4px_4px_0_0_var(--step)]">
        <span className="grid size-9 place-items-center rounded-lg border-[1.5px] border-fg bg-primary text-primary-fg"><Flag className="size-5" /></span>
        <div>
          <p className="text-xs font-semibold text-fg-muted">{t("questDone")}</p>
          <p className="font-bold">{t(`quests.${c.key}`, { n: 1 })}</p>
        </div>
      </div>
    );
  if (c.type === "goal")
    return (
      <div className="flex animate-fade-up items-center gap-3 rounded-xl border-[1.5px] border-fg bg-card px-4 py-3 shadow-[4px_4px_0_0_var(--step)]">
        <span className="grid size-9 place-items-center rounded-lg border-[1.5px] border-fg bg-primary text-primary-fg"><Target className="size-5" /></span>
        <p className="font-bold">{t("goalDone")}</p>
      </div>
    );
  return null;
}

function FloorUp({ c }: { c: Extract<Celebration, { type: "floor" }> }) {
  const t = useTranslations("game");
  const pop = useZina((s) => s.popCelebration);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-bg/70 p-6 backdrop-blur-sm" role="dialog" aria-modal>
      <div className="tile-pattern w-full max-w-sm animate-pop rounded-2xl border-[1.5px] border-fg bg-card p-8 text-center shadow-[8px_8px_0_0_var(--step)]">
        <div className="relative mx-auto mb-6 h-36 w-48">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="absolute rounded-[4px] border-[1.5px] border-fg bg-accent animate-step-in"
              style={{ left: i * 34, bottom: 0, width: 32, height: 22 + i * 26, animationDelay: `${i * 90}ms`, opacity: 0.35 + i * 0.16 }}
            />
          ))}
          <div className="absolute animate-pop" style={{ left: 4 * 34 + 2, bottom: 22 + 4 * 26 + 4, animationDelay: "520ms" }}>
            <LogoMark className="size-7" />
          </div>
        </div>
        <p className="font-mono text-xs font-bold uppercase text-primary">{t("floorUp")}</p>
        <p className="mt-1 font-display text-4xl font-bold">{t("floorN", { n: c.floor })}</p>
        <p className="mt-2 text-fg-muted">{t("floorUpBody")}</p>
        <Button className="mt-6 w-full" onClick={() => pop(c.id)}>
          <ArrowUpRight /> {t("continue")}
        </Button>
      </div>
    </div>
  );
}

export function Celebrations() {
  const list = useZina((s) => s.celebrations);
  const floor = list.find((c) => c.type === "floor") as Extract<Celebration, { type: "floor" }> | undefined;
  const toasts = list.filter((c) => c.type !== "floor").slice(-4);
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex flex-col items-center gap-2 px-4 md:top-6" aria-live="polite">
        {toasts.map((c) => (
          <Toast key={c.id} c={c} />
        ))}
      </div>
      {floor && <FloorUp c={floor} />}
    </>
  );
}
