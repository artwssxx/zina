"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { LangSwitch } from "@/components/lang-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#how", key: "how" },
  { href: "/#methods", key: "methods" },
  { href: "/#class", key: "teachers" },
  { href: "/pricing", key: "pricing" },
] as const;

const MOBILE_LINKS = [...LINKS, { href: "/app/library", key: "library" }, { href: "/login", key: "login" }] as const;

/** Public header: paper background, an ink hairline underneath, sticky. Links collapse into a menu below lg. */
export function SiteNav() {
  const t = useTranslations("landing.nav");
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-fg bg-bg">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1.5 px-4 sm:gap-2 sm:px-6 lg:px-8">
        <Link href="/" aria-label={t("home")} className="mr-2 rounded-lg lg:mr-6">
          <Logo />
        </Link>
        <nav className="hidden items-center lg:flex" aria-label={t("main")}>
          {LINKS.map((l) => {
            const active = path === l.href;
            return (
              <Link
                key={l.key}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative px-3 py-2 text-[15px] font-semibold transition-colors",
                  "after:absolute after:inset-x-3 after:bottom-1 after:h-[3px] after:origin-left after:bg-accent after:transition-transform after:duration-200 after:ease-[cubic-bezier(.2,.8,.2,1)]",
                  active ? "text-fg after:scale-x-100" : "text-fg-muted after:scale-x-0 hover:text-fg hover:after:scale-x-100",
                )}
              >
                {t(l.key)}
              </Link>
            );
          })}
        </nav>
        <div className="flex-1" />
        <LangSwitch compact className="hidden sm:inline-flex" />
        <ThemeToggle />
        <Link
          href="/login"
          className={cn(
            "hidden h-11 items-center rounded-xl px-3 text-[15px] font-semibold transition-colors lg:inline-flex",
            path === "/login" ? "text-fg" : "text-fg-muted hover:text-fg",
          )}
        >
          {t("login")}
        </Link>
        <Link href="/app/new" className={cn(buttonVariants({ size: "md" }), "ml-1 hidden sm:inline-flex")}>
          {t("start")} <ArrowRight aria-hidden />
        </Link>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-xl text-fg hover:bg-fg/[0.06] lg:hidden"
          aria-expanded={open}
          aria-controls="site-mobile-menu"
          aria-label={open ? t("closeMenu") : t("menu")}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div id="site-mobile-menu" className="border-t border-fg bg-bg animate-fade-up lg:hidden">
          <nav className="mx-auto max-w-7xl px-4 sm:px-6" aria-label={t("main")}>
            <ul className="divide-y divide-line">
              {MOBILE_LINKS.map((l, i) => (
                <li key={l.key}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="group flex h-14 items-center gap-4 font-display text-lg font-semibold tracking-tight"
                  >
                    <span className="w-6 font-mono text-xs font-medium text-fg-faint">{String(i + 1).padStart(2, "0")}</span>
                    <span className="transition-colors group-hover:text-primary">{t(l.key)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-3 border-t border-line py-4">
              <LangSwitch />
              <Link href="/app/new" onClick={() => setOpen(false)} className={cn(buttonVariants({ size: "md" }), "flex-1")}>
                {t("start")} <ArrowRight aria-hidden />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
