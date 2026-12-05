import Link from "next/link";
import { useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";

/** Works in server and client trees (no hooks besides next-intl's useTranslations). */
export function SiteFooter() {
  const t = useTranslations("landing.footer");
  const cols = [
    {
      title: t("product"),
      links: [
        { href: "/app/new", label: t("links.start") },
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
    <footer className="border-t border-line bg-bg-soft">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl font-bold tracking-tight">
            <LogoMark />
            <span className="text-xl">Zina</span>
          </Link>
          <p className="mt-4 max-w-sm text-fg-muted">{t("tagline")}</p>
          <div className="mt-6 flex flex-col gap-2 text-sm">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-card px-3 py-1 font-semibold text-fg">
              <span className="grid size-5 place-items-center rounded-full bg-[#C5192D] text-[10px] font-extrabold text-white" aria-hidden>
                4
              </span>
              {t("sdg")}
            </span>
            <span className="text-fg-muted">{t("hackathon")}</span>
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-xs font-bold uppercase tracking-wider text-fg-faint">{c.title}</p>
            <ul className="mt-4 space-y-1">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center rounded-lg text-[15px] text-fg-muted transition-colors hover:text-fg">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-fg-faint sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>{t("rights", { year: "2026" })}</span>
          <span>{t("guest")}</span>
        </div>
      </div>
    </footer>
  );
}
