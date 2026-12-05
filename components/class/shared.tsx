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
    <div role="alert" className={cn("flex flex-wrap items-start gap-3 rounded-xl border border-error/30 bg-error-soft p-3.5 text-sm", className)}>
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
        className="select-all rounded-2xl border-2 border-dashed border-primary/40 bg-primary-soft px-5 py-3 text-center font-mono text-4xl font-bold tracking-[0.3em] text-primary sm:text-5xl"
        aria-label={t("codeAria", { code: code.split("").join(" ") })}
      >
        {code}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void copy("code")}>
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
          "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200",
          checked ? "bg-primary" : "bg-bg-sunk ring-1 ring-inset ring-line-strong",
        )}
        aria-hidden
      >
        <span
          className={cn(
            "absolute top-1 size-5 rounded-full bg-white shadow-soft transition-[left] duration-200",
            checked ? "left-6" : "left-1",
          )}
        />
      </span>
    </button>
  );
}
