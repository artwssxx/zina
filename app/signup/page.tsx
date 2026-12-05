"use client";

import { ArrowRight, GraduationCap, Presentation } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthAside, GuestNote, OrDivider, Panel } from "@/components/site/auth-shell";
import { ChoiceGroup } from "@/components/site/choice";
import { LocaleChoice } from "@/components/site/locale-choice";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import type { Locale } from "@/i18n/config";
import { useHydrated, useZina } from "@/lib/store";
import { supabaseConfigured } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

const LEGEND = "mb-2.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted";

export default function SignupPage() {
  const t = useTranslations("auth");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const hydrated = useHydrated();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Profile["role"]>("learner");
  const [goal, setGoal] = useState<Profile["daily_goal"]>(3);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const accounts = supabaseConfigured();

  useEffect(() => {
    if (!hydrated) return;
    const p = useZina.getState().profile;
    setName(p.name);
    setRole(p.role);
    setGoal(p.daily_goal);
  }, [hydrated]);

  const nameOk = name.trim().length > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!nameOk) return;
    setBusy(true);
    useZina.getState().setProfile({ name: name.trim().slice(0, 40), role, daily_goal: goal, ui_locale: locale, onboarded: true });
    router.push("/app");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <SiteNav />
      <main className="flex-1">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pb-28 lg:pt-16">
          <AuthAside
            className="lg:col-span-5"
            title={t("signup.title")}
            sub={accounts ? t("site.signupSubAccounts") : t("signup.sub")}
            note={t("site.asideSignup")}
          >
            <div className="mt-8 border-t border-fg/20 pt-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted">{t("site.nextTitle")}</p>
              <ol className="mt-3 space-y-2.5">
                {(["next1", "next2", "next3"] as const).map((k, i) => (
                  <li key={k} className="flex gap-3">
                    <span className="w-6 shrink-0 pt-0.5 font-mono text-xs font-semibold text-primary">{String(i + 1).padStart(2, "0")}</span>
                    <span className="leading-snug">{t(`site.${k}`)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </AuthAside>

          <div className="space-y-6 lg:col-span-7">
            {/* 1. account (when accounts are configured) */}
            {accounts && (
              <Panel strong aria-labelledby="account-title">
                <h2 id="account-title" className="text-2xl font-bold tracking-[-0.03em]">
                  {t("account.signupTitle")}
                </h2>
                <p className="mb-6 mt-1.5 text-fg-muted">{t("account.signupSub")}</p>
                <AuthForm mode="signup" name={name.trim() || undefined} />
              </Panel>
            )}

            {/* 2. or a guest profile in this browser */}
            {accounts ? <OrDivider label={t("account.orGuest")} /> : <GuestNote title={t("guest.title")} body={t("guest.body")} />}

            {!hydrated ? (
              <div className="space-y-4">
                <Skeleton className="h-11" />
                <Skeleton className="h-32" />
                <Skeleton className="h-24" />
              </div>
            ) : (
              <Panel>
                <form onSubmit={submit} className="space-y-8" noValidate aria-labelledby="guest-title">
                  <div>
                    <h2 id="guest-title" className="text-xl font-bold tracking-[-0.02em]">
                      {t("site.guestFormTitle")}
                    </h2>
                    <p className="mt-1 text-sm text-fg-muted">{accounts ? t("signup.sub") : t("account.guestNote")}</p>
                  </div>

                  <div>
                    <Label htmlFor="name">{t("signup.name")}</Label>
                    <Input
                      id="name"
                      value={name}
                      maxLength={40}
                      autoComplete="given-name"
                      placeholder={t("signup.namePlaceholder")}
                      onChange={(e) => setName(e.target.value)}
                      aria-invalid={touched && !nameOk}
                      aria-describedby="name-hint"
                    />
                    <p id="name-hint" className={touched && !nameOk ? "mt-1.5 text-sm text-error" : "mt-1.5 text-sm text-fg-faint"}>
                      {touched && !nameOk ? t("signup.nameRequired") : t("signup.nameHint")}
                    </p>
                  </div>

                  <fieldset>
                    <legend className={LEGEND}>{t("signup.role")}</legend>
                    <ChoiceGroup<Profile["role"]>
                      label={t("signup.role")}
                      value={role}
                      onChange={setRole}
                      className="sm:grid-cols-2"
                      options={[
                        { value: "learner", title: t("roles.learner"), desc: t("roles.learnerHint"), icon: <GraduationCap /> },
                        { value: "teacher", title: t("roles.teacher"), desc: t("roles.teacherHint"), icon: <Presentation /> },
                      ]}
                    />
                  </fieldset>

                  <fieldset>
                    <legend className={LEGEND}>{t("signup.language")}</legend>
                    <LocaleChoice label={t("signup.language")} />
                    <p className="mt-2 text-sm text-fg-faint">{t("signup.languageHint")}</p>
                  </fieldset>

                  <fieldset>
                    <legend className={LEGEND}>{t("signup.goal")}</legend>
                    <ChoiceGroup<Profile["daily_goal"]>
                      label={t("signup.goal")}
                      value={goal}
                      onChange={setGoal}
                      className="sm:grid-cols-3"
                      options={([1, 3, 5] as const).map((n) => ({
                        value: n,
                        title: t(`goals.${n}.title`),
                        desc: t("goals.perDay", { n }),
                      }))}
                    />
                  </fieldset>

                  <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-fg-muted">
                      {t("signup.already")}{" "}
                      <Link href="/login" className="font-semibold text-primary underline decoration-2 underline-offset-4 hover:decoration-accent">
                        {t("signup.toLogin")}
                      </Link>
                    </p>
                    <Button type="submit" size="lg" loading={busy}>
                      {t("signup.submit")} <ArrowRight aria-hidden />
                    </Button>
                  </div>
                </form>
              </Panel>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
