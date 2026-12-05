"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { localeNames, locales, localeShort, type Locale } from "@/i18n/config";
import { setUiLocale } from "@/lib/locale-client";
import { cn } from "@/lib/utils";
import { ChoiceGroup } from "./choice";

/** Interface language as three big options; switches immediately (cookie + profile) and refreshes server strings. */
export function LocaleChoice({ label, className }: { label: string; className?: string }) {
  const current = useLocale() as Locale;
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <ChoiceGroup<Locale>
      label={label}
      value={current}
      disabled={pending}
      className={cn("sm:grid-cols-3", className)}
      onChange={(l) => {
        if (l === current) return;
        setUiLocale(l);
        start(() => router.refresh());
      }}
      options={locales.map((l) => ({
        value: l,
        title: localeNames[l],
        icon: <span className="text-xs font-extrabold">{localeShort[l]}</span>,
      }))}
    />
  );
}
