"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function Chip({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "primary" | "accent" | "error" | "info" }) {
  const tones = {
    neutral: "bg-bg-soft text-fg-muted border-line-strong/60",
    primary: "bg-primary-soft text-primary border-transparent",
    accent: "bg-accent-soft text-[#7a5600] dark:text-accent border-transparent",
    error: "bg-error-soft text-error border-transparent",
    info: "bg-info-soft text-info border-transparent",
  };
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold [&_svg]:size-3.5", tones[tone], className)}
      {...props}
    />
  );
}

export function Progress({ value, className, tone = "primary" }: { value: number; className?: string; tone?: "primary" | "accent" }) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-bg-sunk", className)} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", tone === "primary" ? "bg-primary" : "bg-accent")}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-bg-sunk", className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span className={cn("inline-block size-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary", className)} aria-hidden />
  );
}

/** Honest AI error: never fake a response. */
export function AiErrorNote({ code, onRetry, className }: { code?: string; onRetry?: () => void; className?: string }) {
  const t = useTranslations("errors");
  const known = ["ai_unavailable", "ai_quota", "ai_key", "ai_billing", "ai_invalid", "rate_limited", "network", "timeout", "bad_request", "material_too_short", "file_too_large"];
  const k = code && known.includes(code) ? code : "generic";
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-xl border border-error/30 bg-error-soft p-3.5 text-sm", className)}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-error" />
      <div className="flex-1">
        <p className="font-semibold text-fg">{t(`${k}.title`)}</p>
        <p className="text-fg-muted">{t(`${k}.body`)}</p>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw /> {t("retry")}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("tile-pattern flex flex-col items-center justify-center rounded-2xl border-[1.5px] border-dashed border-line-strong px-6 py-12 text-center", className)}>
      {icon && <div className="mb-4 grid size-14 place-items-center rounded-xl border-[1.5px] border-fg bg-accent text-accent-fg shadow-[3px_3px_0_0_var(--step)] [&_svg]:size-7">{icon}</div>}
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-md text-fg-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode }[];
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("inline-flex rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-1", className)} role="radiogroup">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-lg px-3 font-semibold transition-colors",
            size === "sm" ? "h-8 text-xs" : "h-9 text-sm",
            o.value === value ? "bg-fg text-bg" : "text-fg-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
