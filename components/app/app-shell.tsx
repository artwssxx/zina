"use client";

import {
  BookOpenCheck, CalendarCheck, Cloud, CloudOff, Flame, Library, Map, Plus, Repeat, Settings, Sun, User, Users, Info, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { LangSwitch } from "@/components/lang-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { FloorGlyph } from "@/components/stairs";
import { Progress, Skeleton } from "@/components/ui/misc";
import { Celebrations } from "./celebrations";
import { useHydrated, useZina } from "@/lib/store";
import { ensureQuests, floorProgress, XP_PER_FLOOR } from "@/lib/game";
import { startCloudSync, useAuth } from "@/lib/cloud-sync";
import { SUBJECT_META } from "@/lib/subjects";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app", key: "today", icon: Sun },
  { href: "/app/new", key: "new", icon: Plus },
  { href: "/app/gaps", key: "gaps", icon: Map },
  { href: "/app/review", key: "review", icon: Repeat },
  { href: "/app/library", key: "library", icon: Library },
  { href: "/app/class", key: "class", icon: Users },
  { href: "/app/profile", key: "profile", icon: User },
  { href: "/app/settings", key: "settings", icon: Settings },
] as const;

const MOBILE_NAV = ["today", "new", "gaps", "review", "profile"] as const;

function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path.startsWith(href);
}

function XpBar() {
  const t = useTranslations("common");
  const profile = useZina((s) => s.profile);
  const filled = Math.floor(floorProgress(profile.xp) * 10);
  return (
    <div>
      <div className="flex items-center gap-3">
        <FloorGlyph floor={profile.floor} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm font-bold">{t("floor", { n: profile.floor })}</p>
          <p className="font-mono text-[11px] tabular-nums text-fg-muted">
            {profile.xp % XP_PER_FLOOR}/{XP_PER_FLOOR} XP
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-end gap-[3px]" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn("flex-1 rounded-[2px] transition-colors duration-500", i < filled ? "bg-accent" : "bg-fg/10")}
            style={{ height: 4 + i * 1.2 }}
          />
        ))}
      </div>
      <Progress value={floorProgress(profile.xp)} tone="accent" className="sr-only" />
    </div>
  );
}

function Streak() {
  const t = useTranslations("common");
  const streak = useZina((s) => s.profile.streak);
  return (
    <span
      className={cn("inline-flex h-9 items-center gap-1 rounded-lg border-[1.5px] px-2.5 font-mono text-sm font-bold tabular-nums", streak ? "border-fg bg-accent text-accent-fg dark:text-[#2b1f00]" : "border-line-strong text-fg-faint")}
      title={t("streakTitle", { n: streak })}
    >
      <Flame className="size-4" /> {streak}
    </span>
  );
}

function GuestBanner() {
  const t = useTranslations("common");
  const [hidden, setHidden] = useState(true);
  const authStatus = useAuth((s) => s.status);
  useEffect(() => setHidden(sessionStorage.getItem("zina-guest-ok") === "1"), []);
  if (hidden || authStatus === "signed_in" || authStatus === "loading") return null;
  return (
    <div className="flex items-center gap-2 border-b-[1.5px] border-fg/10 bg-info-soft px-4 py-2 text-xs text-fg md:text-sm">
      <Info className="size-4 shrink-0 text-info" />
      <span className="flex-1">{t("guestBanner")}</span>
      <button
        className="grid size-7 place-items-center rounded-lg hover:bg-card"
        aria-label={t("close")}
        onClick={() => {
          sessionStorage.setItem("zina-guest-ok", "1");
          setHidden(true);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

function CourseList() {
  const t = useTranslations("common");
  const path = usePathname();
  const order = useZina((s) => s.courseOrder);
  const all = useZina((s) => s.courses);
  const courses = useMemo(() => order.map((id) => all[id]).filter(Boolean), [order, all]);
  if (!courses.length) return null;
  return (
    <div className="mt-6">
      <p className="mb-2 px-3 font-mono text-[11px] font-bold uppercase text-fg-faint">{t("myCourses")}</p>
      <div className="space-y-0.5">
        {courses.slice(0, 8).map((c) => {
          const meta = SUBJECT_META[c.subject] ?? SUBJECT_META.other;
          const Icon = meta.icon;
          const active = path === `/app/course/${c.id}`;
          return (
            <Link
              key={c.id}
              href={`/app/course/${c.id}`}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                active ? "bg-fg/[0.07] font-semibold text-fg" : "text-fg-muted hover:bg-fg/[0.05] hover:text-fg",
              )}
            >
              <Icon className="size-4 shrink-0" style={{ color: meta.ink }} />
              <span className="truncate">{c.title}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("common");
  const path = usePathname();
  const hydrated = useHydrated();
  useEffect(() => {
    if (!hydrated) return;
    ensureQuests();
    startCloudSync();
  }, [hydrated]);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r-[1.5px] border-fg/10 bg-bg px-3 py-5 md:flex">
        <Link href="/" className="px-3">
          <Logo />
        </Link>
        <div className="mt-6 rounded-xl border-[1.5px] border-fg bg-card p-3 shadow-[3px_3px_0_0_var(--step)]">{hydrated ? <XpBar /> : <Skeleton className="h-14" />}</div>
        <nav className="mt-5 space-y-0.5 overflow-y-auto scrollbar-thin">
          {NAV.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "group relative flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-semibold transition-[background-color,color,transform] duration-150",
                isActive(path, href) ? "bg-fg text-bg" : "text-fg-muted hover:translate-x-0.5 hover:bg-fg/[0.06] hover:text-fg",
              )}
            >
              <Icon className={cn("size-5", isActive(path, href) && "text-accent")} />
              {t(`nav.${key}`)}
            </Link>
          ))}
          {hydrated && <CourseList />}
        </nav>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <LangSwitch compact />
          <ThemeToggle />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b-[1.5px] border-fg/10 bg-bg px-4 md:h-16 md:px-8">
          <Link href="/app" className="md:hidden">
            <Logo className="[&_span:last-child]:text-lg" />
          </Link>
          <div className="flex-1" />
          {hydrated && <CloudBadge />}
          {hydrated && <Streak />}
          {hydrated && (
            <span className="hidden h-9 items-center gap-1.5 rounded-lg border-[1.5px] border-line-strong px-2.5 font-mono text-sm font-bold tabular-nums md:inline-flex">
              <BookOpenCheck className="size-4 text-primary" />
              <TodayCount />
            </span>
          )}
          <div className="md:hidden">
            <LangSwitch compact className="[&_button]:min-w-8" />
          </div>
          <ThemeToggle className="md:hidden" />
        </header>
        <GuestBanner />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8">
          {hydrated ? (
            <div key={path} className="page-enter">
              {children}
            </div>
          ) : (
            <PageSkeleton />
          )}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t-[1.5px] border-fg bg-bg pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.filter((n) => (MOBILE_NAV as readonly string[]).includes(n.key)).map(({ href, key, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
              isActive(path, href) ? "text-fg after:absolute after:inset-x-5 after:top-0 after:h-[3px] after:rounded-b after:bg-accent" : "text-fg-muted",
            )}
          >
            <Icon className="size-5" />
            {t(`navShort.${key}`)}
          </Link>
        ))}
      </nav>
      <Celebrations />
    </div>
  );
}

function CloudBadge() {
  const t = useTranslations("common");
  const auth = useAuth();
  if (auth.status !== "signed_in") return null;
  return (
    <Link href="/app/settings" title={t(`cloud.${auth.sync}`)} className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-fg-muted hover:bg-bg-soft">
      {auth.sync === "error" ? <CloudOff className="size-4 text-error" /> : <Cloud className={cn("size-4", auth.sync === "syncing" ? "animate-pulse text-primary" : "text-primary")} />}
      <span className="hidden max-w-36 truncate lg:inline">{auth.email}</span>
    </Link>
  );
}

function TodayCount() {
  const t = useTranslations("common");
  const q = useZina((s) => s.quests);
  const goal = useZina((s) => s.profile.daily_goal);
  return <span title={t("dailyGoal")}>{Math.min(q.solvedToday, goal)}/{goal}</span>;
}

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-40" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}

export { CalendarCheck };
