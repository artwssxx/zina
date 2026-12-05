"use client";

import {
  ArrowRight, Award, Baby, Brain, Building2, CalendarDays, Check, Flame, Gauge, GraduationCap, History, Languages,
  Library, Lock, MessageCircleQuestion, MessageSquareText, Pencil, ScrollText, Search, Snowflake, Swords, Undo2,
  Users, WandSparkles, X, Zap, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Chip, Progress } from "@/components/ui/misc";
import { FloorGlyph } from "@/components/stairs";
import {
  calibrationStats, dateOfKey, freezesLeft, lastDays, rubricOf, xpByDay,
} from "@/components/progress/compute";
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
  prompt_engineer: { icon: WandSparkles },
  comeback: { icon: Undo2, progress: (c) => [c.weakClosed ?? 0, 1] },
  polyglot: { icon: Languages, progress: (c) => [c.localesUsed?.length ?? 0, 2] },
  erudite: { icon: Library, progress: (c) => [c.subjects?.length ?? 0, 3] },
  first_floor: { icon: Building2, progress: (_c, e) => [e.xp, XP_PER_FLOOR] },
  week_streak: { icon: Flame, progress: (_c, e) => [e.streak, 7] },
};

export default function ProfilePage() {
  const t = useTranslations("profile");
  return (
    <div className="space-y-8 animate-fade-up">
      <h1 className="sr-only">{t("title")}</h1>
      <IdentityCard />
      <StatsGrid />
      <Badges />
      <div className="grid gap-4 lg:grid-cols-2">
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
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary-soft text-2xl font-extrabold text-primary">
            {name ? name[0]!.toUpperCase() : <Users className="size-7" />}
          </span>
          <div className="min-w-0 flex-1">
            {editing ? (
              <form
                className="flex items-center gap-2"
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
              <button
                type="button"
                onClick={startEdit}
                className="group -ml-1 flex max-w-full items-center gap-2 rounded-lg px-1 text-left"
                aria-label={t("editName")}
              >
                <span className={cn("truncate text-2xl font-extrabold tracking-tight", !name && "text-fg-faint")}>
                  {name || t("namePlaceholder")}
                </span>
                <Pencil className="size-4 shrink-0 text-fg-faint transition-colors group-hover:text-primary" />
              </button>
            )}
            <p className="mt-1 flex items-center gap-1.5 text-sm text-fg-muted">
              <CalendarDays className="size-4" />
              {t("since", { date: format.dateTime(new Date(profile.created_at), { day: "numeric", month: "long", year: "numeric" }) })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:w-[420px] sm:gap-3">
          <div className="rounded-xl bg-bg-soft p-3">
            <FloorGlyph floor={floor} className="size-8" />
            <p className="mt-2 text-sm font-bold">{tc("floor", { n: floor })}</p>
            <Progress value={floorProgress(xp)} tone="accent" className="mt-1.5 h-1.5" />
            <p className="mt-1 text-[11px] tabular-nums text-fg-muted">
              {inFloor}/{XP_PER_FLOOR} XP
            </p>
          </div>
          <div className="rounded-xl bg-bg-soft p-3">
            <span className="grid size-8 place-items-center rounded-xl bg-accent text-[#3d2c00]">
              <Zap className="size-4" />
            </span>
            <p className="mt-2 text-xl font-extrabold leading-none tabular-nums">{xp}</p>
            <p className="mt-1 text-[11px] text-fg-muted">{t("totalXp")}</p>
          </div>
          <div className="rounded-xl bg-bg-soft p-3">
            <span
              className={cn(
                "grid size-8 place-items-center rounded-xl",
                streak ? "bg-accent-soft text-[#9a5b00] dark:text-accent" : "bg-bg-sunk text-fg-faint",
              )}
            >
              <Flame className="size-4" />
            </span>
            <p className="mt-2 text-xl font-extrabold leading-none tabular-nums">{streak}</p>
            <p className="mt-1 text-[11px] text-fg-muted">{t("streakDays", { n: streak })}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-info">
              <Snowflake className="size-3" /> {freezes}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------- stats */

function StatsGrid() {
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

  const tiles = [
    { key: "solved", icon: Check, value: String(s.solved), sub: null },
    { key: "noHints", icon: GraduationCap, value: s.selfPct === null ? "—" : `${s.selfPct}%`, sub: t("noHintsSub") },
    { key: "explanations", icon: MessageSquareText, value: String(s.explanations), sub: null },
    { key: "rubric", icon: Brain, value: s.rubricAvg === null ? "—" : s.rubricAvg.toFixed(1), sub: s.rubricAvg === null ? t("rubricNone") : t("rubricOf") },
  ] as const;

  return (
    <section aria-labelledby="stats-title">
      <h2 id="stats-title" className="text-lg font-bold">
        {t("title")}
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ key, icon: Icon, value, sub }) => (
          <div key={key} className="rounded-2xl border border-line bg-card p-4 shadow-soft">
            <div className="flex items-center gap-2 text-xs font-semibold text-fg-muted">
              <Icon className="size-4 text-primary" /> {t(key)}
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">
              {value}
              {sub && <span className="ml-1 text-sm font-semibold text-fg-faint">{sub}</span>}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- badges */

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
    <section aria-labelledby="badges-title">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="badges-title" className="text-lg font-bold">
            {t("title")}
          </h2>
          <p className="mt-0.5 text-sm text-fg-muted">{t("caption")}</p>
        </div>
        <Chip tone={count ? "accent" : "neutral"} className="shrink-0 px-3 py-1 text-sm tabular-nums">
          <Award /> {t("earned", { n: count, total: BADGES.length })}
        </Chip>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {sorted.map((b, i) => {
          const at = earned[b.key];
          const meta = BADGE_META[b.key] ?? { icon: Award };
          const Icon = meta.icon;
          const prog = !at && meta.progress ? meta.progress(counters, extra) : null;
          const name = tg.has(`badges.${b.key}.name`) ? tg(`badges.${b.key}.name`) : b.key;
          const desc = tg.has(`badges.${b.key}.desc`) ? tg(`badges.${b.key}.desc`) : "";
          return (
            <div
              key={b.key}
              className={cn(
                "flex animate-fade-up gap-3 rounded-2xl border p-4",
                at ? "border-accent/50 bg-accent-soft shadow-soft" : "border-line bg-bg-soft",
              )}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <span
                className={cn(
                  "relative grid size-12 shrink-0 place-items-center rounded-2xl",
                  at ? "bg-accent text-[#3d2c00] shadow-[inset_0_-3px_0_0_rgba(0,0,0,0.12)]" : "bg-bg-sunk text-fg-faint",
                )}
              >
                <Icon className="size-6" />
                {!at && (
                  <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border border-line bg-card text-fg-muted">
                    <Lock className="size-3" />
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("font-bold leading-snug", !at && "text-fg-muted")}>{name}</p>
                <p className="mt-0.5 text-xs leading-snug text-fg-muted">{desc}</p>
                {at ? (
                  <p className="mt-1.5 text-xs font-semibold text-[#7a5600] dark:text-accent">
                    {t("earnedAt", { date: format.dateTime(new Date(at), { day: "numeric", month: "long" }) })}
                  </p>
                ) : prog ? (
                  <div className="mt-2 flex items-center gap-2">
                    <Progress value={prog[1] ? Math.min(1, prog[0] / prog[1]) : 0} className="h-1.5" />
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-fg-muted">
                      {Math.min(prog[0], prog[1])}/{prog[1]}
                    </span>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-fg-faint">{t("locked")}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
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
  const LV = ["bg-bg-sunk", "bg-accent/30", "bg-accent/55", "bg-accent/80", "bg-accent"];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <CalendarDays className="size-5 text-primary" /> {t("title")}
        </CardTitle>
        <p className="text-sm text-fg-muted">
          {t("summary", { n: active })} · <span className="tabular-nums">{t("xp", { xp: sum })}</span>
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {days.map((d, i) => {
            const v = values[i];
            const date = dateOfKey(d);
            const label = format.dateTime(date, { day: "numeric", month: "long" });
            return (
              <div key={d} className="flex flex-col items-center gap-1">
                {i < 7 && (
                  <span className="text-[10px] font-semibold uppercase text-fg-faint">
                    {format.dateTime(date, { weekday: "short" })}
                  </span>
                )}
                <div
                  title={t("dayXp", { date: label, xp: v })}
                  aria-label={t("dayXp", { date: label, xp: v })}
                  className={cn(
                    "grid aspect-square w-full animate-pop place-items-center rounded-lg text-[11px] font-bold tabular-nums",
                    LV[level(v)],
                    level(v) >= 3 ? "text-[#3d2c00]" : "text-fg-faint",
                    d === today && "ring-2 ring-primary ring-offset-2 ring-offset-card",
                  )}
                  style={{ animationDelay: `${i * 25}ms` }}
                >
                  {date.getDate()}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-end gap-1.5 text-[11px] text-fg-faint">
          {t("less")}
          {LV.map((c) => (
            <span key={c} className={cn("size-3 rounded-[4px]", c)} />
          ))}
          {t("more")}
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------- calibration */

function CalibrationSummary() {
  const t = useTranslations("profile.calibration");
  const tq = useTranslations("gaps.calibration");
  const calibration = useZina((s) => s.calibration);
  const st = useMemo(() => calibrationStats(calibration), [calibration]);
  const cells = [
    { key: "sureRight", cls: "bg-primary-soft text-primary" },
    { key: "sureWrong", cls: "bg-error-soft text-error" },
    { key: "unsureRight", cls: "bg-info-soft text-info" },
    { key: "unsureWrong", cls: "bg-accent-soft text-[#7a5600] dark:text-accent" },
  ] as const;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Gauge className="size-5 text-primary" /> {t("title")}
        </CardTitle>
        <p className="text-sm text-fg-muted">{t("caption")}</p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {st.total === 0 ? (
          <p className="rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              {cells.map(({ key, cls }) => (
                <div key={key} className={cn("rounded-xl px-3 py-2.5", cls)}>
                  <p className="text-xs font-bold leading-tight">{tq(`q.${key}.title`)}</p>
                  <p className="mt-1 text-xl font-extrabold tabular-nums text-fg">{st[key]}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm font-semibold">{tq("score", { pct: st.match })}</p>
            <p className="mt-1 text-sm text-fg-muted">{tq(`verdict.${st.verdict}`, { n: 5 })}</p>
          </>
        )}
        <div className="flex-1" />
        <Link href="/app/gaps" className={buttonVariants({ variant: "outline", className: "mt-5 self-start" })}>
          {t("link")} <ArrowRight />
        </Link>
      </CardContent>
    </Card>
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <History className="size-5 text-primary" /> {t("title")}
        </CardTitle>
        <p className="text-sm text-fg-muted">{t("caption")}</p>
      </CardHeader>
      <CardContent>
        {list.length === 0 ? (
          <p className="rounded-xl bg-bg-soft p-4 text-sm text-fg-muted">{t("empty")}</p>
        ) : (
          <ul className="max-h-[480px] divide-y divide-line overflow-y-auto pr-1 scrollbar-thin">
            {list.map((e) => {
              const kind = tg.has(`xpKinds.${e.kind}`) ? tg(`xpKinds.${e.kind}`) : e.kind;
              const detail = sub(e.label);
              return (
                <li key={e.id} className="flex items-center gap-3 py-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-[#9a5b00] dark:text-accent">
                    <Zap className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{kind}</p>
                    <p className="truncate text-xs text-fg-muted">
                      {detail ? `${detail} · ` : ""}
                      {format.relativeTime(new Date(e.at), now)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-sm font-extrabold tabular-nums text-[#3d2c00]">
                    +{e.amount}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
