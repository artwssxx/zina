"use client";

import { Menu, X } from "lucide-react";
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
  { href: "/#methods", key: "methods" },
  { href: "/pricing", key: "pricing" },
  { href: "/app/library", key: "library" },
] as const;

export function SiteNav() {
  const t = useTranslations("landing.nav");
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-bg/80 backdrop-blur-md supports-[backdrop-filter]:bg-bg/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" aria-label={t("home")} className="mr-4 rounded-xl">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label={t("main")}>
          {LINKS.map((l) => (
            <Link
              key={l.key}
              href={l.href}
              className={cn(
                "rounded-xl px-3 py-2 text-[15px] font-semibold transition-colors",
                path === l.href ? "text-fg" : "text-fg-muted hover:bg-bg-soft hover:text-fg",
              )}
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="flex-1" />
        <LangSwitch compact className="hidden sm:inline-flex" />
        <ThemeToggle />
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "ghost", size: "md" }), "hidden md:inline-flex", path === "/login" && "text-fg")}
        >
          {t("login")}
        </Link>
        <Link href="/app/new" className={cn(buttonVariants({ variant: "primary", size: "md" }), "hidden sm:inline-flex")}>
          {t("start")}
        </Link>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-xl text-fg hover:bg-bg-soft md:hidden"
          aria-expanded={open}
          aria-controls="site-mobile-menu"
          aria-label={open ? t("closeMenu") : t("menu")}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <div id="site-mobile-menu" className="border-t border-line bg-bg px-4 pb-5 pt-3 animate-fade-up md:hidden">
          <nav className="flex flex-col" aria-label={t("main")}>
            {[...LINKS, { href: "/login", key: "login" as const }].map((l) => (
              <Link
                key={l.key}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex h-12 items-center rounded-xl px-3 text-base font-semibold text-fg hover:bg-bg-soft"
              >
                {t(l.key)}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex items-center justify-between gap-3">
            <LangSwitch />
            <Link href="/app/new" className={cn(buttonVariants({ size: "md" }), "flex-1 sm:hidden")}>
              {t("start")}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
