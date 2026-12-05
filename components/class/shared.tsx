"use client";

import { AlertTriangle, Check, Copy, Link2, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KNOWN = [
  "storage_unavailable",
  "class_not_found",
  "bad_code",
  "forbidden",
  "too_large",
  "too_many_courses",
  "rate_limited",
  "network",
  "not_found",
  "leaderboard_off",
];

export function classErrorKey(code: string | null | undefined): string {
  return code && KNOWN.includes(code) ? code : "generic";
}

export function ClassError({ code, onRetry, className }: { code: string; onRetry?: () => void; className?: string }) {
  const t = useTranslations("class");
  const k = classErrorKey(code);
  return (
    <div role="alert" className={cn("flex flex-wrap items-start gap-3 rounded-xl border-[1.5px] border-error bg-error-soft p-3.5 text-sm", className)}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-error" aria-hidden />
      <p className="min-w-0 flex-1">
        <span className="block font-semibold text-fg">{t(`errors.${k}.title`)}</span>
        <span className="text-fg-muted">{t(`errors.${k}.body`)}</span>
      </p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw aria-hidden /> {t("retry")}
        </Button>
      )}
    </div>
  );
}

/** Big join code with copy buttons (code and invite link). */
export function JoinCode({ code }: { code: string }) {
  const t = useTranslations("class.teacher");
  const [copied, setCopied] = useState<null | "code" | "link">(null);
  const copy = async (what: "code" | "link") => {
    const text = what === "code" ? code : `${location.origin}/app/class?join=${code}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* clipboard may be blocked; the code is visible anyway */
    }
  };
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <p
        className="animate-pop select-all rounded-xl border-[1.5px] border-fg bg-accent py-3 pl-5 pr-3 text-center font-mono text-4xl font-bold tracking-[0.3em] text-[#2b1f00] shadow-[4px_4px_0_0_var(--step)] sm:text-5xl"
        aria-label={t("codeAria", { code: code.split("").join(" ") })}
      >
        {code}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void copy("code")}>
          {copied === "code" ? <Check aria-hidden /> : <Copy aria-hidden />} {copied === "code" ? t("copied") : t("copyCode")}
        </Button>
        <Button variant="ghost" onClick={() => void copy("link")}>
          {copied === "link" ? <Check aria-hidden /> : <Link2 aria-hidden />} {copied === "link" ? t("copied") : t("copyLink")}
        </Button>
      </div>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  desc,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center gap-4 rounded-xl text-left disabled:opacity-60"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {desc && <span className="mt-0.5 block text-sm text-fg-muted">{desc}</span>}
      </span>
      <span
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-lg border-[1.5px] transition-colors duration-200",
          checked ? "border-fg bg-primary" : "border-line-strong bg-bg-sunk",
        )}
        aria-hidden
      >
        <span
          className={cn(
            "absolute top-[2.5px] size-5 rounded-[5px] border-[1.5px] border-fg bg-card transition-[left] duration-200 ease-[cubic-bezier(.2,.8,.2,1)]",
            checked ? "left-[22.5px]" : "left-[2.5px]",
          )}
        />
      </span>
    </button>
  );
}
