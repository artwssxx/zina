"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

/** Small accessible dialog: Esc / backdrop closes, focus moves inside and returns on close. */
export function Modal({
  open,
  onClose,
  title,
  children,
  closeLabel,
  className,
  icon,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  closeLabel: string;
  className?: string;
  icon?: React.ReactNode;
}) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      const root = ref.current;
      const el =
        root?.querySelector<HTMLElement>("[data-autofocus]") ??
        root?.querySelector<HTMLElement>("input, textarea, select, a[href], button:not([data-close])");
      el?.focus();
    }, 10);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/45 animate-fade-up" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className={cn(
          "relative w-full max-w-md rounded-t-2xl border-[1.5px] border-fg bg-card p-6 animate-fade-up sm:rounded-2xl sm:p-7 sm:shadow-[6px_6px_0_0_var(--step)]",
          className,
        )}
      >
        <button
          type="button"
          data-close
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute right-3 top-3 grid size-11 place-items-center rounded-xl text-fg-muted hover:bg-fg/[0.06] hover:text-fg"
        >
          <X className="size-5" />
        </button>
        {icon && <div className="mb-4 grid size-12 place-items-center rounded-lg border-[1.5px] border-fg bg-accent text-[#2b1f00] [&_svg]:size-6">{icon}</div>}
        <h2 id={id} className="pr-10 text-2xl font-bold leading-tight tracking-[-0.03em]">
          {title}
        </h2>
        <div className="mt-3 text-fg-muted">{children}</div>
      </div>
    </div>
  );
}
