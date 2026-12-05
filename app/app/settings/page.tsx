"use client";

import { AccountCard } from "@/components/auth/account-card";

import {
  AlertTriangle,
  Check,
  Cpu,
  Download,
  GraduationCap,
  HardDrive,
  Lock,
  Monitor,
  Moon,
  Presentation,
  RefreshCw,
  Sun,
  Trash2,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/config";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChoiceGroup } from "@/components/site/choice";
import { ImportProgress } from "@/components/site/import-progress";
import { LocaleChoice } from "@/components/site/locale-choice";
import { exportProgress } from "@/components/site/progress-io";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import { applyTheme } from "@/lib/locale-client";
import { useZina } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

function Section({ title, sub, children, id }: { title: string; sub?: string; children: React.ReactNode; id: string }) {
  return (
    <Card className="p-5 sm:p-7">
      <section aria-labelledby={id}>
        <h2 id={id} className="text-lg font-bold tracking-tight">
          {title}
        </h2>
        {sub && <p className="mt-1 text-sm text-fg-muted">{sub}</p>}
        <div className="mt-5">{children}</div>
      </section>
    </Card>
  );
}

interface Health {
  provider: string;
  ai_configured: boolean;
  storage: boolean;
  sealing: boolean;
}

function StatusRow({ icon, label, value, ok }: { icon: React.ReactNode; label: string; value: string; ok: boolean }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bg-soft text-fg-muted [&_svg]:size-5">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-fg-muted">{label}</span>
        <span className="block font-semibold">{value}</span>
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
          ok ? "bg-primary-soft text-primary" : "bg-error-soft text-error",
        )}
      >
        {ok ? <Check className="size-3.5" aria-hidden /> : <AlertTriangle className="size-3.5" aria-hidden />}
      </span>
    </li>
  );
}

function AiStatus() {
  const t = useTranslations("settings.ai");
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const r = await fetch("/api/health", { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      setHealth((await r.json()) as Health);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Skeleton className="h-40" />;
  if (error || !health)
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-error-soft p-4 text-sm">
        <AlertTriangle className="size-4 text-error" aria-hidden />
        <span className="flex-1">{t("error")}</span>
        <Button size="sm" variant="outline" onClick={() => void load()}>
          <RefreshCw aria-hidden /> {t("retry")}
        </Button>
      </div>
    );
  const providerName = ["google", "anthropic", "gateway", "none"].includes(health.provider) ? t(`providers.${health.provider}`) : health.provider;
  return (
    <ul className="divide-y divide-line">
      <StatusRow
        icon={<Cpu />}
        label={t("provider")}
        value={`${providerName} · ${health.ai_configured ? t("configured") : t("notConfigured")}`}
        ok={health.ai_configured}
      />
      <StatusRow icon={<HardDrive />} label={t("storage")} value={health.storage ? t("storageOn") : t("storageOff")} ok={health.storage} />
      <StatusRow icon={<Lock />} label={t("sealing")} value={health.sealing ? t("sealingOn") : t("sealingOff")} ok={health.sealing} />
    </ul>
  );
}

function NameField() {
  const t = useTranslations("settings.profile");
  const stored = useZina((s) => s.profile.name);
  const [name, setName] = useState(stored);
  const [saved, setSaved] = useState(false);
  useEffect(() => setName(stored), [stored]);
  const dirty = name.trim() !== stored.trim();
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        useZina.getState().setProfile({ name: name.trim().slice(0, 40) });
        setSaved(true);
        setTimeout(() => setSaved(false), 1800);
      }}
    >
      <div className="flex-1">
        <Label htmlFor="settings-name" className="sr-only">
          {t("name")}
        </Label>
        <Input id="settings-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} />
      </div>
      <Button type="submit" variant={dirty ? "primary" : "secondary"} disabled={!dirty && !saved}>
        {saved ? (
          <>
            <Check aria-hidden /> {t("saved")}
          </>
        ) : (
          t("save")
        )}
      </Button>
    </form>
  );
}

function DangerZone() {
  const t = useTranslations("settings.data");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  return confirming ? (
    <div className="rounded-xl border border-error/40 bg-error-soft p-4 animate-fade-up" role="alertdialog" aria-labelledby="reset-q">
      <p id="reset-q" className="font-semibold">
        {t("resetConfirmTitle")}
      </p>
      <p className="mt-1 text-sm text-fg-muted">{t("resetConfirmBody")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="danger"
          onClick={() => {
            useZina.getState().resetAll();
            // keep the interface language the user is looking at (the cookie survives the reset)
            useZina.getState().setProfile({ ui_locale: locale });
            applyTheme("system");
            router.push("/");
          }}
        >
          <Trash2 aria-hidden /> {t("resetYes")}
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)}>
          {t("resetNo")}
        </Button>
      </div>
    </div>
  ) : (
    <Button variant="outline" className="text-error" onClick={() => setConfirming(true)}>
      <Trash2 aria-hidden /> {t("reset")}
    </Button>
  );
}

export default function SettingsPage() {
  const t = useTranslations("settings");
  const role = useZina((s) => s.profile.role);
  const goal = useZina((s) => s.profile.daily_goal);
  const theme = useZina((s) => s.profile.theme);
  const setProfile = useZina((s) => s.setProfile);
  const [exportEmpty, setExportEmpty] = useState(false);

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-fg-muted">{t("sub")}</p>

      <div className="mt-8 space-y-5">
        <AccountCard />
        <Section id="s-profile" title={t("profile.title")} sub={t("profile.sub")}>
          <p className="mb-2 text-sm font-semibold">{t("profile.name")}</p>
          <NameField />
          <p className="mb-2 mt-6 text-sm font-semibold">{t("profile.role")}</p>
          <ChoiceGroup<Profile["role"]>
            label={t("profile.role")}
            value={role}
            onChange={(v) => setProfile({ role: v })}
            className="sm:grid-cols-2"
            options={[
              { value: "learner", title: t("profile.learner"), desc: t("profile.learnerHint"), icon: <GraduationCap /> },
              { value: "teacher", title: t("profile.teacher"), desc: t("profile.teacherHint"), icon: <Presentation /> },
            ]}
          />
        </Section>

        <Section id="s-lang" title={t("language.title")} sub={t("language.sub")}>
          <LocaleChoice label={t("language.title")} />
        </Section>

        <Section id="s-goal" title={t("goal.title")} sub={t("goal.sub")}>
          <ChoiceGroup<Profile["daily_goal"]>
            label={t("goal.title")}
            value={goal}
            onChange={(v) => setProfile({ daily_goal: v })}
            className="sm:grid-cols-3"
            options={([1, 3, 5] as const).map((n) => ({ value: n, title: t(`goal.options.${n}`), desc: t("goal.perDay", { n }) }))}
          />
        </Section>

        <Section id="s-theme" title={t("theme.title")}>
          <ChoiceGroup<Profile["theme"]>
            label={t("theme.title")}
            value={theme}
            onChange={(v) => {
              applyTheme(v);
              setProfile({ theme: v });
            }}
            className="sm:grid-cols-3"
            options={[
              { value: "light", title: t("theme.light"), icon: <Sun /> },
              { value: "dark", title: t("theme.dark"), icon: <Moon /> },
              { value: "system", title: t("theme.system"), icon: <Monitor /> },
            ]}
          />
        </Section>

        <Section id="s-ai" title={t("ai.title")} sub={t("ai.sub")}>
          <AiStatus />
        </Section>

        <Section id="s-data" title={t("data.title")} sub={t("data.sub")}>
          <div className="space-y-6">
            <div>
              <p className="font-semibold">{t("data.exportTitle")}</p>
              <p className="mb-3 mt-0.5 text-sm text-fg-muted">{t("data.exportHint")}</p>
              <Button variant="outline" onClick={() => setExportEmpty(!exportProgress())}>
                <Download aria-hidden /> {t("data.export")}
              </Button>
              {exportEmpty && <p className="mt-2 text-sm text-fg-muted">{t("data.exportEmpty")}</p>}
            </div>
            <div className="border-t border-line pt-6">
              <p className="font-semibold">{t("data.importTitle")}</p>
              <p className="mb-3 mt-0.5 text-sm text-fg-muted">{t("data.importHint")}</p>
              <ImportProgress />
            </div>
            <div className="border-t border-line pt-6">
              <p className="font-semibold">{t("data.resetTitle")}</p>
              <p className="mb-3 mt-0.5 text-sm text-fg-muted">{t("data.resetHint")}</p>
              <DangerZone />
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}
