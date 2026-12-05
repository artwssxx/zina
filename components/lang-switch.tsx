"use client";

import { Globe } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { locales, localeShort, localeNames, type Locale } from "@/i18n/config";
import { setUiLocale } from "@/lib/locale-client";
import { cn } from "@/lib/utils";

export function LangSwitch({ className, compact = false }: { className?: string; compact?: boolean }) {
  const current = useLocale() as Locale;
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className={cn("inline-flex items-center gap-1 rounded-xl border border-line bg-bg-soft p-1", pending && "opacity-60", className)} role="radiogroup" aria-label="Language">
      {!compact && <Globe className="mx-1 size-4 text-fg-faint" aria-hidden />}
      {locales.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === current}
          title={localeNames[l]}
          onClick={() => {
            if (l === current) return;
            setUiLocale(l);
            start(() => router.refresh());
          }}
          className={cn(
            "h-8 min-w-9 rounded-lg px-2 text-xs font-bold transition-colors",
            l === current ? "bg-card text-fg shadow-soft" : "text-fg-muted hover:text-fg",
          )}
        >
          {localeShort[l]}
        </button>
      ))}
    </div>
  );
}
