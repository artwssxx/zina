"use client";

import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import { useZina } from "./store";

export function setUiLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  const s = useZina.getState();
  s.setProfile({ ui_locale: locale });
  if (!s.counters.localesUsed.includes(locale) && s.xpEvents.length > 0) {
    useZina.setState({ counters: { ...s.counters, localesUsed: [...s.counters.localesUsed, locale] } });
  }
}

export function applyTheme(theme: "light" | "dark" | "system") {
  try {
    localStorage.setItem("zina-theme", theme);
  } catch {}
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}
