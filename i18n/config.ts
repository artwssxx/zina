export const locales = ["ru", "uz", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ru";
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const NAMESPACES = [
  "common", "landing", "auth", "today", "newCourse", "course", "task", "types", "hints",
  "explain", "dialog", "gaps", "review", "profile", "library", "class", "settings",
  "pricing", "game", "methods", "errors", "peer", "voice",
] as const;
export const localeNames: Record<Locale, string> = { ru: "Русский", uz: "O'zbekcha", en: "English" };
export const localeShort: Record<Locale, string> = { ru: "RU", uz: "UZ", en: "EN" };
export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (locales as readonly string[]).includes(v);
}
