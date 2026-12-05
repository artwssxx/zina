"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { applyTheme } from "@/lib/locale-client";
import { useZina } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("common");
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      type="button"
      aria-label={t("toggleTheme")}
      title={t("toggleTheme")}
      onClick={() => {
        const next = dark ? "light" : "dark";
        applyTheme(next);
        useZina.getState().setProfile({ theme: next });
        setDark(!dark);
      }}
      className={cn("grid size-10 place-items-center rounded-xl text-fg-muted hover:bg-bg-soft hover:text-fg", className)}
    >
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}
