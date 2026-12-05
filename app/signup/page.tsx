"use client";

import { ArrowRight, GraduationCap, Info, Presentation } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChoiceGroup } from "@/components/site/choice";
import { LocaleChoice } from "@/components/site/locale-choice";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import type { Locale } from "@/i18n/config";
import { useHydrated, useZina } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { AuthForm } from "@/components/auth/auth-form";
import { supabaseConfigured } from "@/lib/supabase";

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
      <main className="relative flex-1">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-grid [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-2xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
          <h1 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t("signup.title")}</h1>
          <p className="mt-3 text-lg text-fg-muted text-pretty">{t("signup.sub")}</p>

          <div className="mt-6 flex gap-3 rounded-2xl border border-info/25 bg-info-soft p-4">
            <Info className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
            <div className="text-sm">
              <p className="font-semibold text-fg">{t("guest.title")}</p>
              <p className="mt-0.5 text-fg-muted">{t("guest.body")}</p>
            </div>
          </div>

          {supabaseConfigured() && (
            <section className="mt-8 rounded-2xl border border-primary/30 bg-card p-5 shadow-soft sm:p-8">
              <h2 className="text-lg font-bold">{t("account.signupTitle")}</h2>
              <p className="mb-5 mt-1 text-sm text-fg-muted">{t("account.signupSub")}</p>
              <AuthForm mode="signup" name={name.trim() || undefined} />
            </section>
          )}
          {supabaseConfigured() && <p className="mt-8 text-center text-sm font-semibold text-fg-faint">{t("account.orGuest")}</p>}

          {!hydrated ? (
            <div className="mt-8 space-y-4">
              <Skeleton className="h-11" />
              <Skeleton className="h-32" />
              <Skeleton className="h-24" />
            </div>
          ) : (
            <form onSubmit={submit} className="mt-8 space-y-8 rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-8" noValidate>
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
                <legend className="mb-2 text-sm font-semibold">{t("signup.role")}</legend>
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
                <legend className="mb-2 text-sm font-semibold">{t("signup.language")}</legend>
                <LocaleChoice label={t("signup.language")} />
                <p className="mt-2 text-sm text-fg-faint">{t("signup.languageHint")}</p>
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-sm font-semibold">{t("signup.goal")}</legend>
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
                  <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
                    {t("signup.toLogin")}
                  </Link>
                </p>
                <Button type="submit" size="lg" loading={busy}>
                  {t("signup.submit")} <ArrowRight aria-hidden />
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
