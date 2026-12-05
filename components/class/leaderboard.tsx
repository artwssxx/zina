"use client";

import { Trophy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/misc";
import { classApi, errorCode, type LeaderboardResponse } from "@/lib/class-client";
import { MONO } from "@/components/progress/visuals";
import { cn } from "@/lib/utils";
import { ClassError } from "./shared";

/** Weekly class leaderboard (opt-in members only, XP from independent work). */
export function ClassLeaderboard({ code, memberId, optedIn, version }: { code: string; memberId: string; optedIn: boolean; version: number }) {
  const t = useTranslations("class.board");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await classApi.leaderboard(code, memberId));
    } catch (e) {
      setError(errorCode(e));
    }
  }, [code, memberId]);

  useEffect(() => {
    void load();
  }, [load, version]);

  if (error) return <ClassError code={error} onRetry={() => void load()} />;
  if (!data) return <Skeleton className="h-24" />;
  if (!data.enabled) return <p className="text-sm text-fg-muted">{t("off")}</p>;

  return (
    <div>
      <div className="flex items-center gap-2">
        <Trophy className="size-4 text-[#9a5b00] dark:text-accent" aria-hidden />
        <p className="font-display text-base font-semibold">{t("title")}</p>
        <span className={cn(MONO, "text-fg-faint")}>{t("week", { week: data.week })}</span>
      </div>
      {!optedIn && <p className="mt-2 text-sm text-fg-muted">{t("notIn")}</p>}
      {data.rows.length === 0 ? (
        <p className="mt-3 text-sm text-fg-muted">{t("empty")}</p>
      ) : (
        <ol className="mt-3 divide-y divide-line overflow-hidden rounded-xl border-[1.5px] border-line-strong">
          {data.rows.map((r, i) => (
            <li
              key={`${r.name}-${i}`}
              className={cn("flex animate-fade-up items-center gap-3 px-4 py-2.5", r.me && "bg-accent-soft")}
              style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-md font-mono text-xs font-semibold tabular-nums",
                  r.rank === 1
                    ? "border-[1.5px] border-fg bg-accent text-[#2b1f00] shadow-[2px_2px_0_0_var(--step)]"
                    : "border border-line-strong text-fg-muted",
                )}
              >
                {r.rank}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium">
                {r.name}
                {r.me && <span className={cn(MONO, "ml-2 text-fg-muted")}>{t("you")}</span>}
              </span>
              <span className="font-display text-sm font-semibold tabular-nums">{t("xp", { n: r.xp })}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-2 text-xs text-fg-faint">{t("rule")}</p>
    </div>
  );
}
