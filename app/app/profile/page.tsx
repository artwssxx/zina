"use client";

import {
  ArrowRight, Award, Baby, Building2, Check, Flame, GraduationCap, Languages, Library, Lock, MessageCircleQuestion,
  FlaskConical, Pencil, ScrollText, Search, Snowflake, Swords, Undo2, Users, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  calibrationStats, dateOfKey, freezesLeft, lastDays, rubricOf, xpByDay,
} from "@/components/progress/compute";
import { CountUp, MONO, PANEL, StepBar } from "@/components/progress/visuals";
import { useZina, type Counters } from "@/lib/store";
import { BADGES, floorOf, floorProgress, XP_PER_FLOOR } from "@/lib/game";
import { cn, daysBetween, todayKey } from "@/lib/utils";

type Extra = { floor: number; streak: number; xp: number };

const BADGE_META: Record<string, { icon: LucideIcon; progress?: (c: Counters, e: Extra) => [number, number] }> = {
  self_teacher: { icon: GraduationCap, progress: (c) => [c.noHintStreak ?? 0, 5] },
  newbie_teacher: { icon: Users, progress: (c) => [c.newbiePassed ?? 0, 3] },
  explain_simple: { icon: Baby, progress: (c) => [c.newbieKidPassed ?? 0, 3] },
  socrates: { icon: MessageCircleQuestion, progress: (c) => [c.socraticDone ?? 0, 5] },
  devils_advocate: { icon: Swords, progress: (c) => [c.debates ?? 0, 3] },
  detective: { icon: Search, progress: (c) => [c.findErrorSolved ?? 0, 5] },
  historian: { icon: ScrollText, progress: (c) => [c.sourceAnalysisSolved ?? 0, 3] },
  prompt_engineer: { icon: FlaskConical },
  comeback: { icon: Undo2, progress: (c) => [c.weakClosed ?? 0, 1] },
  polyglot: { icon: Languages, progress: (c) => [c.localesUsed?.length ?? 0, 2] },
  erudite: { icon: Library, progress: (c) => [c.subjects?.length ?? 0, 3] },
  first_floor: { icon: Building2, progress: (_c, e) => [e.xp, XP_PER_FLOOR] },
  week_streak: { icon: Flame, progress: (_c, e) => [e.streak, 7] },
};

export default function ProfilePage() {
  return (
    <div className="space-y-12">
      <IdentityCard />
      <StatsStrip />
      <Badges />
      <div className="grid gap-5 lg:grid-cols-2">
        <Activity />
        <CalibrationSummary />
      </div>
      <XpHistory />
    </div>
  );
}

/* ------------------------------------------------------------- identity */

function IdentityCard() {
  const t = useTranslations("profile");
  const tc = useTranslations("common");
  const format = useFormatter();
  const profile = useZina((s) => s.profile);
  const setProfile = useZina((s) => s.setProfile);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const xp = profile.xp;
  const floor = floorOf(xp);
  const inFloor = xp % XP_PER_FLOOR;
  const freezes = freezesLeft(profile);
  const gap = profile.last_active_date ? daysBetween(profile.last_active_date, todayKey()) : null;
  const streak = gap !== null && (gap <= 1 || (gap === 2 && freezes > 0)) ? profile.streak : 0;
  const name = profile.name.trim();

  const startEdit = () => {
    setDraft(name);
    setEditing(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const save = () => {
    setProfile({ name: draft.trim().slice(0, 40) });
    setEditing(false);
  };

  return (
    <section className="animate-fade-up overflow-hidden rounded-2xl border-[1.5px] border-fg bg-card shadow-[6px_6px_0_0_var(--step)]">
      <div className="flex items-center gap-4 p-5 sm:gap-6 sm:p-7">
        <span
          className="grid size-16 shrink-0 -rotate-3 place-items-center rounded-xl border-[1.5px] border-fg bg-accent font-display text-3xl font-semibold text-[#2b1f00] shadow-[3px_3px_0_0_var(--step)] sm:size-20 sm:text-4xl"
          aria-hidden
        >
          {name ? name[0]!.toUpperCase() : <Users className="size-8" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn(MONO, "text-fg-faint")}>{t("title")}</p>
          {editing ? (
            <form
              className="mt-1.5 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <Input
                ref={inputRef}
                value={draft}
                maxLength={40}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
                placeholder={t("namePlaceholder")}
                aria-label={t("nameLabel")}
                className="max-w-xs text-lg font-bold"
              />
              <Button type="submit" size="icon" aria-label={tc("save")}>
                <Check />
              </Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => setEditing(false)} aria-label={tc("cancel")}>
                <X />
              </Button>
            </form>
          ) : (
            <div className="mt-1 flex min-w-0 items-center gap-1">
              <h1 className={cn("truncate text-3xl sm:text-4xl", !name && "text-fg-faint")}>{name || t("namePlaceholder")}</h1>
              <Button variant="ghost" size="icon-sm" onClick={startEdit} aria-label={t("editName")} className="shrink-0">
                <Pencil />
              </Button>
            </div>
          )}
          <p className="mt-1.5 text-sm text-fg-muted">
            {t("since", { date: format.dateTime(new Date(profile.created_at), { day: "numeric", month: "long", year: "numeric" }) })}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-3 divide-x-[1.5px] divide-line-strong border-t-[1.5px] border-fg bg-bg-soft">
        <div className="p-4 sm:p-6">
          <dt className={cn(MONO, "text-fg-faint")}>{t("floorLabel")}</dt>
          <dd className="mt-2">
            <CountUp value={floor} className="font-display text-3xl font-semibold leading-none sm:text-4xl" />
            <StepBar className="mt-3" value={floorProgress(xp)} max={1} segments={10} size="sm" label={tc("floor", { n: floor })} />
            <p className={cn(MONO, "mt-1.5 text-fg-muted")}>
              {inFloor}/{XP_PER_FLOOR}
            </p>
          </dd>
        </div>
        <div className="p-4 sm:p-6">
          <dt className={cn(MONO, "text-fg-faint")}>{t("totalXp")}</dt>
          <dd className="mt-2">
            <CountUp value={xp} duration={900} className="font-display text-3xl font-semibold leading-none sm:text-4xl" />
          </dd>
        </div>
        <div className="p-4 sm:p-6">
          <dt className={cn(MONO, "flex items-center gap-1.5 text-fg-faint")}>
            <Flame className={cn("size-3.5", streak > 0 && "text-[#9a5b00] dark:text-accent")} /> {t("streakLabel")}
          </dt>
          <dd className="mt-2">
            <CountUp value={streak} className="font-display text-3xl font-semibold leading-none sm:text-4xl" />
            <p className="mt-1.5 text-xs text-fg-muted">{t("streakDays", { n: streak })}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-info" title={t("freezes", { n: freezes })}>
              <Snowflake className="size-3" /> <span className="font-mono">{freezes}</span>
            </p>
          </dd>
        </div>
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------- stats */

function StatsStrip() {
  const t = useTranslations("profile.stats");
  const attempts = useZina((s) => s.attempts);
  const xpEvents = useZina((s) => s.xpEvents);
  const s = useMemo(() => {
    const list = Object.values(attempts);
    const solved = list.filter((a) => a.status !== "in_progress");
    const self = solved.filter((a) => a.status === "solved_self").length;
    const fromAttempts = list.reduce((n, a) => n + (a.explanations ?? []).filter((e) => e.ok).length, 0);
    const fromXp = xpEvents.filter((e) => e.kind === "explanation_ok").length;
    const rubrics = list.map(rubricOf).filter((r): r is NonNullable<typeof r> => !!r);
    const rubricAvg = rubrics.length
      ? rubrics.reduce((sum, r) => sum + r.accuracy + r.reasoning + r.evidence + r.own_words + r.depth, 0) / rubrics.length
      : null;
    return {
      solved: solved.length,
      selfPct: solved.length ? Math.round((self / solved.length) * 100) : null,
      explanations: Math.max(fromAttempts, fromXp),
      rubricAvg,
    };
  }, [attempts, xpEvents]);

  const tiles: { key: string; value: number | null; decimals?: number; suffix?: string; sub?: string }[] = [
    { key: "solved", value: s.solved },
    { key: "noHints", value: s.selfPct, suffix: "%", sub: t("noHintsSub") },
    { key: "explanations", value: s.explanations },
    { key: "rubric", value: s.rubricAvg, decimals: 1, sub: s.rubricAvg === null ? t("rubricNone") : t("rubricOf") },
  ];

  return (
    <section aria-labelledby="stats-title" className="animate-fade-up" style={{ animationDelay: "60ms" }}>
      <h2 id="stats-title" className="text-2xl">
        {t("title")}
      </h2>
      <dl className={cn(PANEL, "mt-5 grid grid-cols-2 gap-[1.5px] overflow-hidden bg-line-strong lg:grid-cols-4")}>
        {tiles.map(({ key, value, decimals, suffix, sub }) => (
          <div key={key} className="bg-card p-4 sm:p-5">
            <dt className={cn(MONO, "text-fg-faint")}>{t(key)}</dt>
            <dd className="mt-2.5 flex flex-wrap items-baseline gap-x-1.5">
              {value === null ? (
                <span className="font-display text-3xl font-semibold leading-none text-fg-faint sm:text-4xl">—</span>
              ) : (
                <span className="font-display text-3xl font-semibold leading-none sm:text-4xl">
                  <CountUp value={value} decimals={decimals} />
                  {suffix && <span className="text-xl text-fg-faint">{suffix}</span>}
                </span>
              )}
              {sub && <span className="text-xs font-semibold text-fg-faint">{sub}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------- badges */

/** 8-point star from Samarkand tilework: two squares, one turned 45°. */
const STAR = Array.from({ length: 16 }, (_, i) => {
  const a = (Math.PI / 8) * i - Math.PI / 2;
  const r = i % 2 === 0 ? 28 : 21.4;
  return `${(32 + r * Math.cos(a)).toFixed(2)},${(32 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

/** A stamped token: earned = saffron star on a hard ink shadow; locked = dashed outline waiting to be stamped. */
function BadgeToken({ icon: Icon, earned, delay }: { icon: LucideIcon; earned: boolean; delay: number }) {
  return (
    <span
      className={cn("relative grid size-20 shrink-0 place-items-center", earned ? "animate-pop" : "animate-fade-up")}
      style={{ animationDelay: `${delay}ms` }}
      aria-hidden
    >
      <svg viewBox="0 0 64 64" className={cn("absolute inset-0 size-full overflow-visible", earned && "-rotate-6")}>
        {earned && <polygon points={STAR} transform="translate(3.5 3.5)" className="fill-step" />}
        <polygon
          points={STAR}
          strokeLinejoin="round"
          strokeWidth={earned ? 2 : 1.5}
          strokeDasharray={earned ? undefined : "3.5 3"}
          className={earned ? "fill-accent stroke-fg" : "fill-bg-soft stroke-line-strong"}
        />
        {earned && <circle cx={32} cy={32} r={14.5} fill="none" strokeWidth={1.2} className="stroke-fg/35" />}
      </svg>
      <Icon className={cn("relative size-7", earned ? "text-[#2b1f00]" : "text-fg-faint")} />
      {!earned && (
        <span className="absolute bottom-1 right-1 grid size-5 place-items-center rounded-md border-[1.5px] border-line-strong bg-card text-fg-muted">
          <Lock className="size-3" />
        </span>
      )}
    </span>
  );
}

function Badges() {
  const t = useTranslations("profile.badges");
  const tg = useTranslations("game");
  const format = useFormatter();
  const earned = useZina((s) => s.badges);
  const counters = useZina((s) => s.counters);
  const profile = useZina((s) => s.profile);
  const extra: Extra = { floor: floorOf(profile.xp), streak: profile.streak, xp: profile.xp };
  const count = BADGES.filter((b) => earned[b.key]).length;

  const sorted = useMemo(
    () => [...BADGES].sort((a, b) => Number(!!earned[b.key]) - Number(!!earned[a.key])),
    [earned],
  );

  return (
    <section aria-labelledby="badges-title" className="animate-fade-up" style={{ animationDelay: "120ms" }}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="badges-title" className="text-2xl">
            {t("title")}
          </h2>
          <p className="mt-1.5 text-sm text-fg-muted">{t("caption")}</p>
        </div>
        <p className="shrink-0 font-display text-2xl font-semibold leading-none">
          <span className="sr-only">{t("earned", { n: count, total: BADGES.length })}</span>
          <span aria-hidden>
            {count}
            <span className="text-fg-faint">/{BADGES.length}</span>
          </span>
        </p>
      </div>
      <ul className={cn(PANEL, "tile-pattern mt-5 grid grid-cols-2 gap-x-4 gap-y-9 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:grid-cols-4 xl:grid-cols-5")}>
        {sorted.map((b, i) => {
          const at = earned[b.key];
          const meta = BADGE_META[b.key] ?? { icon: Award };
          const prog = !at && meta.progress ? meta.progress(counters, extra) : null;
          const name = tg.has(`badges.${b.key}.name`) ? tg(`badges.${b.key}.name`) : b.key;
          const desc = tg.has(`badges.${b.key}.desc`) ? tg(`badges.${b.key}.desc`) : "";
          return (
            <li key={b.key} className="flex flex-col items-center text-center">
              <BadgeToken icon={meta.icon} earned={!!at} delay={120 + i * 45} />
              <p className={cn("mt-3 font-bold leading-snug", !at && "text-fg-muted")}>{name}</p>
              {desc && <p className="mt-1 line-clamp-3 max-w-[16rem] text-xs leading-snug text-fg-muted">{desc}</p>}
              {at ? (
                <p className={cn(MONO, "mt-2 text-[#7a5600] dark:text-accent")}>
                  {t("earnedAt", { date: format.dateTime(new Date(at), { day: "numeric", month: "short" }) })}
                </p>
              ) : prog ? (
                <div className="mt-2.5 flex w-full max-w-36 items-center gap-2">
                  <StepBar value={Math.min(prog[0], prog[1])} max={prog[1]} segments={Math.min(prog[1], 7)} size="sm" tone="primary" className="flex-1" label={name} />
                  <span className={cn(MONO, "shrink-0 text-fg-muted")}>
                    {Math.min(prog[0], prog[1])}/{prog[1]}
                  </span>
                </div>
              ) : (
                <p className={cn(MONO, "mt-2 text-fg-faint")}>{t("locked")}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------- activity */

function Activity() {
  const t = useTranslations("profile.activity");
  const format = useFormatter();
  const xpEvents = useZina((s) => s.xpEvents);
  const days = useMemo(() => lastDays(14), []);
  const byDay = useMemo(() => xpByDay(xpEvents), [xpEvents]);
  const values = days.map((d) => byDay.get(d) ?? 0);
  const max = Math.max(0, ...values);
  const active = values.filter((v) => v > 0).length;
  const sum = values.reduce((a, b) => a + b, 0);
  const today = todayKey();

  const level = (v: number) => {
    if (v <= 0 || max <= 0) return 0;
    const r = v / max;
    return r > 0.75 ? 4 : r > 0.5 ? 3 : r > 0.25 ? 2 : 1;
  };
  const LV = ["bg-bg-sunk border-line", "bg-accent/30 border-accent/40", "bg-accent/55 border-accent/60", "bg-accent/80 border-fg/40", "bg-accent border-fg/70"];

  return (
    <section className={cn(PANEL, "p-5 sm:p-6")} aria-labelledby="activity-title">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="activity-title" className="text-xl">
            {t("title")}
          </h2>
          <p className="mt-1.5 text-sm text-fg-muted">{t("summary", { n: active })}</p>
        </div>
        <p className="shrink-0 font-display text-2xl font-semibold leading-none">
          <CountUp value={sum} />
          <span className="ml-1 font-mono text-xs font-medium text-fg-faint">XP</span>
        </p>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((d, i) => {
          const v = values[i];
          const date = dateOfKey(d);
          const label = format.dateTime(date, { day: "numeric", month: "long" });
          return (
            <div key={d} className="flex flex-col items-center gap-1">
              {i < 7 && <span className="font-mono text-[10px] uppercase text-fg-faint">{format.dateTime(date, { weekday: "short" })}</span>}
              <div
                title={t("dayXp", { date: label, xp: v })}
                aria-label={t("dayXp", { date: label, xp: v })}
                className={cn(
                  "grid aspect-square w-full animate-pop place-items-center rounded-[5px] border font-mono text-[11px] font-semibold tabular-nums",
                  LV[level(v)],
                  level(v) >= 3 ? "text-[#2b1f00]" : "text-fg-faint",
                  d === today && "outline-2 outline-offset-2 outline-fg",
                )}
                style={{ animationDelay: `${i * 25}ms` }}
              >
                {date.getDate()}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-end gap-1.5 font-mono text-[11px] text-fg-faint">
        {t("less")}
        {LV.map((c) => (
          <span key={c} className={cn("size-3 rounded-[3px] border", c)} />
        ))}
        {t("more")}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- calibration */

function CalibrationSummary() {
  const t = useTranslations("profile.calibration");
  const tq = useTranslations("gaps.calibration");
  const calibration = useZina((s) => s.calibration);
  const st = useMemo(() => calibrationStats(calibration), [calibration]);
  const cells = [
    { key: "sureRight", tile: "border-primary/60 bg-primary-soft", ink: "text-primary" },
    { key: "sureWrong", tile: "border-error bg-error-soft", ink: "text-error" },
    { key: "unsureRight", tile: "border-info bg-info-soft", ink: "text-info" },
    { key: "unsureWrong", tile: "border-accent bg-accent-soft", ink: "text-[#7a5600] dark:text-accent" },
  ] as const;

  return (
    <section className={cn(PANEL, "flex flex-col p-5 sm:p-6")} aria-labelledby="calib-title">
      <h2 id="calib-title" className="text-xl">
        {t("title")}
      </h2>
      <p className="mt-1.5 text-sm text-fg-muted">{t("caption")}</p>
      {st.total === 0 ? (
        <p className="mt-5 rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {cells.map(({ key, tile, ink }, i) => (
              <div key={key} className={cn("animate-pop rounded-lg border-[1.5px] px-3 py-2.5", tile)} style={{ animationDelay: `${i * 80}ms` }}>
                <p className={cn("text-xs font-bold leading-tight", ink)}>{tq(`q.${key}.title`)}</p>
                <CountUp value={st[key]} className="mt-1.5 block font-display text-2xl font-semibold leading-none" />
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm font-semibold">{tq("score", { pct: st.match })}</p>
          <p className="mt-1 text-sm text-fg-muted">{tq(`verdict.${st.verdict}`, { n: 5 })}</p>
        </>
      )}
      <div className="flex-1" />
      <Link href="/app/gaps" className={buttonVariants({ variant: "secondary", className: "mt-6 self-start" })}>
        {t("link")} <ArrowRight />
      </Link>
    </section>
  );
}

/* ------------------------------------------------------------- XP history */

function XpHistory() {
  const t = useTranslations("profile.history");
  const tg = useTranslations("game");
  const tt = useTranslations("types");
  const format = useFormatter();
  const xpEvents = useZina((s) => s.xpEvents);
  const list = useMemo(() => xpEvents.slice(-30).reverse(), [xpEvents]);
  const now = new Date();

  const sub = (label?: string) => {
    if (!label) return null;
    if (tt.has(`names.${label}`)) return tt(`names.${label}`);
    if (/^[a-z0-9_]+$/.test(label)) return null; // internal keys are never shown raw
    return label;
  };

  return (
    <section className={cn(PANEL, "p-5 sm:p-6")} aria-labelledby="history-title">
      <h2 id="history-title" className="text-xl">
        {t("title")}
      </h2>
      <p className="mt-1.5 text-sm text-fg-muted">{t("caption")}</p>
      {list.length === 0 ? (
        <p className="mt-5 rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-4 max-h-[480px] divide-y divide-line overflow-y-auto border-t-[1.5px] border-line-strong pr-1 scrollbar-thin">
          {list.map((e, i) => {
            const kind = tg.has(`xpKinds.${e.kind}`) ? tg(`xpKinds.${e.kind}`) : e.kind;
            const detail = sub(e.label);
            return (
              <li
                key={e.id}
                className={cn("flex items-center gap-4 py-3", i < 8 && "animate-fade-up")}
                style={i < 8 ? { animationDelay: `${i * 40}ms` } : undefined}
              >
                <span className="w-14 shrink-0 rounded-md border-[1.5px] border-fg bg-accent py-0.5 text-center font-display text-sm font-semibold tabular-nums text-[#2b1f00]">
                  +{e.amount}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{kind}</p>
                  {detail && <p className="truncate text-xs text-fg-muted">{detail}</p>}
                </div>
                <span className={cn(MONO, "shrink-0 normal-case tracking-normal text-fg-faint")}>{format.relativeTime(new Date(e.at), now)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
