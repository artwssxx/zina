import { Info } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/** Left column of /login and /signup: big headline, one line of context, a quiet staircase illustration. */
export function AuthAside({
  title,
  sub,
  note,
  children,
  className,
}: {
  title: string;
  sub: string;
  note: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <aside className={className}>
      <div className="lg:sticky lg:top-24">
        <h1 className="animate-rise text-[clamp(2.1rem,3.7vw,3.4rem)] font-bold leading-[1] tracking-[-0.045em] text-balance [overflow-wrap:break-word]">{title}</h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-fg-muted text-pretty">{sub}</p>
        {children}
        <div
          className="tile-pattern relative mt-10 hidden h-56 overflow-hidden rounded-2xl border-[1.5px] border-fg bg-primary-soft lg:block"
          aria-hidden
        >
          <p className="absolute left-5 top-5 max-w-[14rem] font-display text-xl font-semibold leading-tight tracking-[-0.02em]">{note}</p>
          <div className="absolute bottom-0 right-6 flex h-40 w-48 items-end">
            {[34, 62, 100].map((h, i) => (
              <span
                key={h}
                className={cn(
                  "relative -ml-[1.5px] block flex-1 rounded-t-md border-[1.5px] border-b-0 border-fg first:ml-0",
                  i === 2 ? "bg-accent" : "bg-card",
                )}
                style={{ height: `${h * 0.72}%` }}
              />
            ))}
            <span
              className="absolute right-[16.6%] grid size-10 translate-x-1/2 place-items-center rounded-md border-[1.5px] border-fg bg-card shadow-[2px_2px_0_0_var(--step)] animate-pop [animation-delay:400ms]"
              style={{ bottom: "72%" }}
            >
              <LogoMark className="size-7" />
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Card container for auth sections. `strong` = the main action (ink border + step shadow). */
export function Panel({
  strong,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { strong?: boolean }) {
  return (
    <section
      className={cn(
        "rounded-2xl border-[1.5px] bg-card p-5 sm:p-7",
        strong ? "border-fg shadow-[6px_6px_0_0_var(--step)]" : "border-line-strong",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

/** "or continue without an account" between the account form and the guest options. */
export function OrDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-4 py-2" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-fg/25" />
      <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted">{label}</span>
      <span className="h-px flex-1 bg-fg/25" />
    </div>
  );
}

/** Shown when accounts are not configured on the server: progress lives in this browser. */
export function GuestNote({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex gap-3 rounded-xl border-[1.5px] border-info/40 bg-info-soft p-4">
      <Info className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
      <div className="text-sm">
        <p className="font-semibold text-fg">{title}</p>
        <p className="mt-0.5 leading-relaxed text-fg-muted">{body}</p>
      </div>
    </div>
  );
}
