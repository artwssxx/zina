"use client";

import { ArrowRight, Info, UserPlus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { FloorGlyph } from "@/components/stairs";
import { ImportProgress } from "@/components/site/import-progress";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { useHydrated, useZina } from "@/lib/store";
import { cn } from "@/lib/utils";
import { AuthForm } from "@/components/auth/auth-form";
import { supabaseConfigured } from "@/lib/supabase";

export default function LoginPage() {
  const t = useTranslations("auth");
  const hydrated = useHydrated();
  const profile = useZina((s) => s.profile);
  const courseCount = useZina((s) => s.courseOrder.length);
  const hasProfile = hydrated && (profile.onboarded || profile.name.trim().length > 0 || courseCount > 0);

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <SiteNav />
      <main className="relative flex-1">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-grid [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
          <h1 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t("login.title")}</h1>
          <p className="mt-3 text-lg text-fg-muted text-pretty">{t("login.sub")}</p>

          <div className="mt-6 flex gap-3 rounded-2xl border border-info/25 bg-info-soft p-4">
            <Info className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
            <div className="text-sm">
              <p className="font-semibold text-fg">{t("guest.title")}</p>
              <p className="mt-0.5 text-fg-muted">{t("guest.body")}</p>
            </div>
          </div>

          {supabaseConfigured() && (
            <section className="mt-8 rounded-2xl border border-primary/30 bg-card p-5 shadow-soft sm:p-7">
              <h2 className="text-lg font-bold">{t("account.loginTitle")}</h2>
              <p className="mb-5 mt-1 text-sm text-fg-muted">{t("account.loginSub")}</p>
              <AuthForm mode="login" />
              <p className="mt-4 text-sm text-fg-muted">
                {t("account.noAccount")}{" "}
                <Link href="/signup" className="font-semibold text-primary underline-offset-4 hover:underline">{t("account.signupSubmit")}</Link>
              </p>
            </section>
          )}

          <section className="mt-8 rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-7" aria-labelledby="local-title">
            <h2 id="local-title" className="text-sm font-bold uppercase tracking-wide text-fg-faint">
              {t("login.thisBrowser")}
            </h2>
            {!hydrated ? (
              <Skeleton className="mt-4 h-16" />
            ) : hasProfile ? (
              <div className="mt-4">
                <div className="flex items-center gap-3">
                  <FloorGlyph floor={profile.floor} />
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold">{profile.name.trim() || t("login.noName")}</p>
                    <p className="text-sm text-fg-muted">{t("login.stats", { courses: courseCount, xp: profile.xp })}</p>
                  </div>
                </div>
                <Link href="/app" className={cn(buttonVariants({ size: "lg" }), "mt-5 w-full")}>
                  {t("login.continueAs", { name: profile.name.trim() || t("login.noName") })} <ArrowRight aria-hidden />
                </Link>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-fg-muted">{t("login.empty")}</p>
                <Link href="/signup" className={cn(buttonVariants({ size: "lg" }), "mt-5 w-full")}>
                  <UserPlus aria-hidden /> {t("login.createProfile")}
                </Link>
              </div>
            )}
          </section>

          <section className="mt-5 rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-7" aria-labelledby="restore-title">
            <h2 id="restore-title" className="text-lg font-bold">
              {t("login.restoreTitle")}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{t("login.restoreBody")}</p>
            <ImportProgress className="mt-4" redirectTo="/app" />
          </section>

          {hasProfile && (
            <p className="mt-6 text-center text-sm text-fg-muted">
              {t("login.notYou")}{" "}
              <Link href="/signup" className="font-semibold text-primary underline-offset-4 hover:underline">
                {t("login.editProfile")}
              </Link>
            </p>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
