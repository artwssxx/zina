"use client";

import { ArrowRight, UserPlus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthAside, GuestNote, OrDivider, Panel } from "@/components/site/auth-shell";
import { ImportProgress } from "@/components/site/import-progress";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { FloorGlyph } from "@/components/stairs";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { useHydrated, useZina } from "@/lib/store";
import { supabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const LINK = "font-semibold text-primary underline decoration-2 underline-offset-4 hover:decoration-accent";

export default function LoginPage() {
  const t = useTranslations("auth");
  const hydrated = useHydrated();
  const profile = useZina((s) => s.profile);
  const courseCount = useZina((s) => s.courseOrder.length);
  const hasProfile = hydrated && (profile.onboarded || profile.name.trim().length > 0 || courseCount > 0);
  const accounts = supabaseConfigured();

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <SiteNav />
      <main className="flex-1">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pb-28 lg:pt-16">
          <AuthAside
            className="lg:col-span-5"
            title={t("login.title")}
            sub={accounts ? t("site.loginSubAccounts") : t("login.sub")}
            note={t("site.asideLogin")}
          />

          <div className="space-y-6 lg:col-span-7">
            {/* 1. account (when accounts are configured) */}
            {accounts && (
              <Panel strong aria-labelledby="account-title">
                <h2 id="account-title" className="text-2xl font-bold tracking-[-0.03em]">
                  {t("account.loginTitle")}
                </h2>
                <p className="mb-6 mt-1.5 text-fg-muted">{t("account.loginSub")}</p>
                <AuthForm mode="login" />
                <p className="mt-5 text-sm text-fg-muted">
                  {t("account.noAccount")}{" "}
                  <Link href="/signup" className={LINK}>
                    {t("account.signupSubmit")}
                  </Link>
                </p>
              </Panel>
            )}

            {/* 2. guest: what is saved in this browser */}
            {accounts ? <OrDivider label={t("account.orGuest")} /> : <GuestNote title={t("guest.title")} body={t("guest.body")} />}

            <Panel aria-labelledby="local-title">
              <h2 id="local-title">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-fg-muted">{t("login.thisBrowser")}</span>
              </h2>
              {accounts && <p className="mt-1 text-sm text-fg-faint">{t("account.guestNote")}</p>}
              {!hydrated ? (
                <Skeleton className="mt-5 h-16" />
              ) : hasProfile ? (
                <div className="mt-5">
                  <div className="flex items-center gap-3">
                    <FloorGlyph floor={profile.floor} className="size-11 rounded-lg" />
                    <div className="min-w-0">
                      <p className="truncate font-display text-xl font-semibold tracking-[-0.02em]">{profile.name.trim() || t("login.noName")}</p>
                      <p className="font-mono text-xs text-fg-muted">{t("login.stats", { courses: courseCount, xp: profile.xp })}</p>
                    </div>
                  </div>
                  <Link href="/app" className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full")}>
                    {t("login.continueAs", { name: profile.name.trim() || t("login.noName") })} <ArrowRight aria-hidden />
                  </Link>
                </div>
              ) : (
                <div className="mt-4">
                  <p className="text-fg-muted">{t("login.empty")}</p>
                  <Link href="/signup" className={cn(buttonVariants({ variant: accounts ? "secondary" : "primary", size: "lg" }), "mt-5 w-full")}>
                    <UserPlus aria-hidden /> {t("login.createProfile")}
                  </Link>
                </div>
              )}
            </Panel>

            {/* 3. restore from an exported file */}
            <Panel aria-labelledby="restore-title">
              <h2 id="restore-title" className="text-xl font-bold tracking-[-0.02em]">
                {t("login.restoreTitle")}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{t("login.restoreBody")}</p>
              <ImportProgress className="mt-5" redirectTo="/app" />
            </Panel>

            {hasProfile && (
              <p className="text-sm text-fg-muted">
                {t("login.notYou")}{" "}
                <Link href="/signup" className={LINK}>
                  {t("login.editProfile")}
                </Link>
              </p>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
