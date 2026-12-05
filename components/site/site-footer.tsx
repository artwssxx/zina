import Link from "next/link";
import { useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";

/** Ink footer with a giant wordmark. Works in server and client trees (only next-intl's useTranslations). */
export function SiteFooter() {
  const t = useTranslations("landing.footer");
  const cols = [
    {
      title: t("product"),
      links: [
        { href: "/app/new", label: t("links.start") },
        { href: "/#how", label: t("links.how") },
        { href: "/app/library", label: t("links.library") },
        { href: "/app/class", label: t("links.class") },
        { href: "/pricing", label: t("links.pricing") },
      ],
    },
    {
      title: t("account"),
      links: [
        { href: "/signup", label: t("links.signup") },
        { href: "/login", label: t("links.login") },
        { href: "/app/settings", label: t("links.settings") },
      ],
    },
  ];

  return (
    <footer className="overflow-hidden bg-fg text-bg">
      <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="max-w-xl font-display text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-balance sm:text-4xl">
              {t("tagline")}
            </p>
            <p className="mt-4 max-w-md leading-relaxed text-bg/70">{t("body")}</p>
            <ul className="mt-8 flex flex-wrap gap-3">
              <li className="inline-flex items-center gap-3 rounded-lg border border-bg/25 py-2 pl-2 pr-4">
                <span className="grid size-10 place-items-center rounded-md bg-accent font-display text-xl font-bold text-[#2b1f00]" aria-hidden>
                  4
                </span>
                <span className="text-sm leading-tight">
                  <span className="block font-mono text-xs uppercase tracking-wider text-bg/60">{t("sdg")}</span>
                  <span className="font-semibold">{t("sdgText")}</span>
                </span>
              </li>
              <li className="inline-flex items-center gap-3 rounded-lg border border-bg/25 py-2 pl-2 pr-4">
                <span className="grid size-10 place-items-center rounded-md border border-bg/40 font-mono text-[11px] font-bold" aria-hidden>
                  TRIZ
                </span>
                <span className="text-sm leading-tight">
                  <span className="block font-mono text-xs uppercase tracking-wider text-bg/60">{t("hackathon")}</span>
                  <span className="font-semibold">{t("hackathonText")}</span>
                </span>
              </li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-8 lg:col-span-5">
            {cols.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-bg/55">{c.title}</p>
                <ul className="mt-4 space-y-0.5">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="inline-flex min-h-10 items-center rounded-md text-[15px] text-bg/80 underline-offset-4 transition-colors hover:text-bg hover:underline hover:decoration-accent hover:decoration-2"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col-reverse gap-6 border-t border-bg/20 pt-6 sm:mt-20 sm:flex-row sm:items-end sm:justify-between">
          <p aria-hidden className="select-none font-display text-[clamp(4.5rem,20vw,17rem)] font-bold leading-[0.78] tracking-[-0.06em]">
            zina
          </p>
          <div className="flex items-center gap-3 sm:mb-2 sm:flex-col sm:items-end sm:text-right">
            <LogoMark className="size-10 sm:size-16" />
            <p className="max-w-[14rem] font-mono text-xs text-bg/60">{t("gloss")}</p>
          </div>
        </div>
      </div>
      <div className="mt-8 border-t border-bg/20">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 font-mono text-xs text-bg/55 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>{t("rights", { year: "2026" })}</span>
          <span>{t("guest")}</span>
        </div>
      </div>
    </footer>
  );
}
