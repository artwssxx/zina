import { cn } from "@/lib/utils";

/** "Z" built from steps: top bar, a diagonal staircase (saffron), bottom bar. */
export function LogoMark({ className, mono = false }: { className?: string; mono?: boolean }) {
  const step = mono ? "currentColor" : "var(--accent)";
  const bar = mono ? "currentColor" : "var(--primary)";
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8", className)} aria-hidden>
      <rect x="4" y="5" width="32" height="7" rx="1.5" fill={bar} />
      <rect x="25" y="12" width="9" height="6" rx="1" fill={step} />
      <rect x="18" y="17" width="9" height="6" rx="1" fill={step} />
      <rect x="11" y="22" width="9" height="6" rx="1" fill={step} />
      <rect x="4" y="28" width="32" height="7" rx="1.5" fill={bar} />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-[22px] font-bold tracking-[-0.04em]">zina</span>
    </span>
  );
}
