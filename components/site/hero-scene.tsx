"use client";

import { Check, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/**
 * Hero "product moment": a mini replica of a course in Zina. The concept steps rise one by one, the Z mark climbs to
 * the current step, then a task card appears, the hint ladder lights up and the 5-scale rubric fills.
 * Plain CSS keyframes with staggered delays; a new run = remount (key) of the animated parts. The examples rotate
 * gently (paused on hover/focus, off-screen, after a manual pick and with reduced motion).
 */

type CourseKey = "history" | "math" | "law";
type Scores = [number, number, number, number, number];

const COURSES: { key: CourseKey; hints: 0 | 1 | 2; scores: Scores }[] = [
  { key: "history", hints: 1, scores: [2, 2, 1, 2, 1] },
  { key: "math", hints: 0, scores: [2, 2, 2, 2, 1] },
  { key: "law", hints: 2, scores: [2, 1, 1, 2, 2] },
];
const RUBRIC = ["accuracy", "reasoning", "evidence", "own_words", "depth"] as const;
/** Step heights in % of the staircase box (keep in sync with zs-climb in site-styles.tsx). */
const HEIGHTS = [30, 48, 66, 84];
/** XP rules from lib/game.ts: solved with 0/1/2/3 hints, +10 per rubric scale at 2/2. */
const XP_BY_HINTS = [30, 20, 15, 10];
const XP_RUBRIC_MAX = 10;
const CYCLE_MS = 11500;

const EASE = "cubic-bezier(.2,.8,.2,1)";
const STEP_IN = "step-in 420ms cubic-bezier(.2,.9,.3,1.2)";

/* timeline, ms after (re)mount */
const T_BLOCK = (i: number) => 150 + i * 120;
const T_CLIMB = 750; // zs-climb lasts 3400ms
const T_DONE = [1770, 3060]; // when the mark leaves step 1 and step 2
const T_CURRENT = 3540; // lands on step 3
const T_CARD = 3900;
const T_HINT = T_CARD + 800;

export function HeroScene({ className }: { className?: string }) {
  const t = useTranslations("landing.scene");
  const [idx, setIdx] = useState(0);
  const [run, setRun] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hold, setHold] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [reduced, setReduced] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || hold || reduced || !onScreen) return;
    const id = window.setTimeout(() => {
      setIdx((i) => (i + 1) % COURSES.length);
      setRun((r) => r + 1);
    }, CYCLE_MS);
    return () => window.clearTimeout(id);
  }, [auto, hold, reduced, onScreen, run]);

  const c = COURSES[idx];
  const pick = (i: number) => {
    setIdx(i);
    setRun((r) => r + 1);
    setAuto(false);
  };

  return (
    <div
      ref={ref}
      className={cn("relative", className)}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <div className="flex flex-col md:flex-row md:items-start">
        {/* ---------------------------------------------------------------- course panel */}
        <div className="relative w-full overflow-hidden rounded-2xl border-[1.5px] border-fg bg-card shadow-[6px_6px_0_0_var(--step)] md:w-[60%]">
          <div className="flex border-b-[1.5px] border-fg" role="group" aria-label={t("tabs")}>
            {COURSES.map((k, i) => (
              <button
                key={k.key}
                type="button"
                aria-pressed={i === idx}
                onClick={() => pick(i)}
                className={cn(
                  "h-11 min-w-0 flex-1 truncate border-r-[1.5px] border-fg px-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors last:border-r-0",
                  i === idx ? "bg-fg text-bg" : "text-fg-muted hover:bg-fg/[0.06] hover:text-fg",
                )}
              >
                {t(`courses.${k.key}.tab`)}
              </button>
            ))}
          </div>

          <div key={`panel-${run}`} className="px-4 pb-4 pt-3 sm:px-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="zs-a font-display text-[15px] font-semibold leading-tight sm:text-base" style={{ animation: `fade-up 360ms ${EASE} 40ms both` }}>
                {t(`courses.${c.key}.title`)}
              </p>
              <p className="shrink-0 font-mono text-[11px] text-fg-muted">{t("concepts")}</p>
            </div>

            <div className="relative mt-4 aspect-[16/11] border-b-[1.5px] border-fg sm:aspect-[16/10]">
              {HEIGHTS.map((h, i) => {
                const state = i < 2 ? "done" : i === 2 ? "current" : "locked";
                const anims = [`${STEP_IN} ${T_BLOCK(i)}ms both`];
                if (state === "done") anims.push(`zs-from-card 360ms ease ${T_DONE[i]}ms both`);
                if (state === "current") anims.push(`zs-from-card 360ms ease ${T_CURRENT}ms both`);
                return (
                  <div
                    key={i}
                    className={cn(
                      "zs-a absolute bottom-0 flex origin-bottom flex-col gap-1 rounded-t-lg border-[1.5px] border-b-0 p-1.5 sm:p-2",
                      state === "done" && "border-fg bg-accent text-[#2b1f00]",
                      state === "current" && "border-fg bg-primary text-primary-fg",
                      state === "locked" && "border-dashed border-fg/40 bg-bg-sunk text-fg-faint",
                    )}
                    style={{
                      left: `${i * 25}%`,
                      width: i === HEIGHTS.length - 1 ? "25%" : "calc(25% + 1.5px)",
                      height: `${h}%`,
                      zIndex: i + 1,
                      animation: anims.join(", "),
                    }}
                  >
                    <span className="flex items-center gap-1 font-mono text-[10px] font-semibold leading-none opacity-80">
                      0{i + 1}
                      {state === "done" && (
                        <span className="zs-a inline-flex" style={{ animation: `zs-fade 200ms ease ${T_DONE[i]}ms both` }}>
                          <Check className="size-3" aria-hidden />
                        </span>
                      )}
                      {state === "locked" && <Lock className="size-3" aria-hidden />}
                    </span>
                    <span className="text-[11px] font-semibold leading-tight [hyphens:auto] [overflow-wrap:anywhere] sm:text-[12.5px]">
                      {t(`courses.${c.key}.c${i + 1}`)}
                    </span>
                  </div>
                );
              })}

              {/* the Z mark climbs to the current step */}
              <div className="zs-a absolute z-20" style={{ left: "62.5%", bottom: "66%", animation: `zs-climb 3400ms linear ${T_CLIMB}ms both` }} aria-hidden>
                <div className="-translate-x-1/2">
                  <div className="zs-a" style={{ animation: `zs-bob 2.8s ease-in-out ${T_CURRENT + 300}ms infinite` }}>
                    <span className="grid size-8 place-items-center rounded-md border-[1.5px] border-fg bg-card shadow-[2px_2px_0_0_var(--step)] sm:size-9">
                      <LogoMark className="size-6 sm:size-7" />
                    </span>
                  </div>
                </div>
              </div>
              <span
                className="zs-a absolute z-20 -translate-x-1/2 whitespace-nowrap rounded bg-fg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-bg"
                style={{ left: "62.5%", bottom: "calc(66% + 2.75rem)", animation: `zs-fade 300ms ease ${T_CURRENT + 120}ms both` }}
              >
                {t("here")}
              </span>
            </div>
          </div>
        </div>

        {/* ---------------------------------------------------------------- task card */}
        <TaskCard key={`card-${run}`} courseKey={c.key} hints={c.hints} scores={c.scores} />
      </div>
    </div>
  );
}

function TaskCard({ courseKey, hints, scores }: { courseKey: CourseKey; hints: 0 | 1 | 2; scores: Scores }) {
  const t = useTranslations("landing.scene");
  const maxed = scores.filter((s) => s === 2).length;
  const xp = XP_BY_HINTS[hints] + maxed * XP_RUBRIC_MAX;
  const tNote = T_HINT + Math.max(1, hints) * 420;
  const tRubric = tNote + 700;
  const tXp = tRubric + RUBRIC.length * 150 + 250;

  return (
    <div
      className="zs-a relative z-10 -mt-6 ml-5 rounded-2xl border-[1.5px] border-fg bg-card p-4 shadow-[6px_6px_0_0_var(--step)] sm:ml-12 sm:p-5 md:-ml-[6%] md:mt-24 md:w-[46%]"
      style={{ animation: `rise 600ms ${EASE} ${T_CARD}ms both` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">{t(`courses.${courseKey}.kind`)}</span>
        <span className="shrink-0 font-mono text-[11px] text-fg-faint">{t("taskNo")}</span>
      </div>
      <p className="mt-2 text-[15px] font-semibold leading-snug">{t(`courses.${courseKey}.q`)}</p>

      {/* hint ladder */}
      <div className="mt-4 flex items-end gap-3">
        <div className="flex items-end gap-1" aria-hidden>
          {[0, 1, 2].map((k) => (
            <span key={k} className="relative w-4 rounded-[3px] border border-line-strong bg-bg-sunk" style={{ height: 8 + k * 6 }}>
              {k < hints && (
                <span
                  className="zs-a absolute -inset-px origin-bottom rounded-[3px] border-[1.5px] border-fg bg-accent"
                  style={{ animation: `${STEP_IN} ${T_HINT + k * 420}ms both` }}
                />
              )}
            </span>
          ))}
        </div>
        <span className="font-mono text-[11px] leading-none text-fg-muted">{t("hintsUsed", { n: hints })}</span>
      </div>
      {hints > 0 ? (
        <div className="zs-a mt-2 rounded-lg border border-line-strong bg-bg-soft px-3 py-2" style={{ animation: `fade-up 360ms ${EASE} ${tNote}ms both` }}>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
            {t("hintStep", { n: hints })} · {t(`courses.${courseKey}.hintKind`)}
          </p>
          <p className="mt-0.5 text-[13px] leading-snug">{t(`courses.${courseKey}.hint`)}</p>
        </div>
      ) : (
        <p
          className="zs-a mt-2 rounded-lg border border-primary/30 bg-primary-soft px-3 py-2 text-[13px] font-semibold leading-snug text-fg"
          style={{ animation: `fade-up 360ms ${EASE} ${tNote}ms both` }}
        >
          {t("selfNote")}
        </p>
      )}

      {/* rubric: five scales, never a single grade */}
      <div className="mt-4 border-t border-line pt-3">
        <p className="font-mono text-[10px] uppercase tracking-wider text-fg-faint">{t("rubricTitle")}</p>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {RUBRIC.map((k, i) => (
            <div key={k} className="min-w-0 text-center">
              <div className="mx-auto flex h-9 w-full max-w-10 items-end justify-center gap-1 rounded-md bg-bg-sunk p-1" aria-hidden>
                {[1, 2].map((lv) => (
                  <span key={lv} className="relative w-2 rounded-[2px] bg-line-strong/60" style={{ height: lv === 1 ? "50%" : "100%" }}>
                    {scores[i] >= lv && (
                      <span
                        className="zs-a absolute inset-0 origin-bottom rounded-[2px] bg-accent"
                        style={{ animation: `${STEP_IN} ${tRubric + i * 150 + (lv - 1) * 90}ms both` }}
                      />
                    )}
                  </span>
                ))}
              </div>
              <p className="mt-1 flex min-h-[2.3em] items-start justify-center text-[10px] leading-[1.15] text-fg-muted [overflow-wrap:anywhere]">{t(`rubric.${k}`)}</p>
              <p className="zs-a font-mono text-[11px] font-semibold" style={{ animation: `zs-fade 200ms ease ${tRubric + i * 150 + 120}ms both` }}>
                {scores[i]}/2
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="min-w-0 font-mono text-[10.5px] leading-tight text-fg-muted">{t("xpWhy", { hints, max: maxed })}</span>
        <span
          className="zs-a shrink-0 rounded-md border-[1.5px] border-fg bg-accent px-2 py-0.5 font-display text-sm font-bold text-[#2b1f00]"
          style={{ animation: `pop 380ms cubic-bezier(.2,.9,.3,1.4) ${tXp}ms both` }}
        >
          +{xp} XP
        </span>
      </div>
    </div>
  );
}
