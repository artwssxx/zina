import { Check, Clock3, GraduationCap, School, Sparkles, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { JoinBetaButton } from "@/components/site/join-beta";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pricing");
  return { title: t("metaTitle") };
}

const PLANS: { key: "free" | "pro" | "schools"; icon: LucideIcon; featured?: boolean }[] = [
  { key: "free", icon: GraduationCap },
  { key: "pro", icon: Sparkles, featured: true },
  { key: "schools", icon: School },
];

export default async function PricingPage() {
  const t = await getTranslations("pricing");
  return (
    <div className="min-h-dvh bg-bg">
      <SiteNav />
      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_70%)]" aria-hidden />
          <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-14 text-center sm:px-6 sm:pt-20">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3.5 py-1.5 text-sm font-bold text-[#7a5600] dark:text-accent">
              <Clock3 className="size-4" aria-hidden /> {t("badge")}
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{t("title")}</h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-fg-muted text-pretty">{t("sub")}</p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6" aria-label={t("plansLabel")}>
          <div className="grid gap-5 lg:grid-cols-3">
            {PLANS.map((p) => {
              const features = t.raw(`plans.${p.key}.features`) as string[];
              return (
                <article
                  key={p.key}
                  className={cn(
                    "relative flex flex-col rounded-2xl border bg-card p-6 shadow-soft sm:p-8",
                    p.featured ? "border-primary/50 shadow-lift ring-1 ring-primary/20" : "border-line",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
                      <p.icon className="size-5" aria-hidden />
                    </span>
                    <span className="rounded-full border border-line bg-bg-soft px-2.5 py-1 text-xs font-bold text-fg-muted">{t(`plans.${p.key}.status`)}</span>
                  </div>
                  <h2 className="mt-6 text-2xl font-bold tracking-tight">{t(`plans.${p.key}.name`)}</h2>
                  <p className="mt-1 text-sm font-semibold text-fg-faint">{t(`plans.${p.key}.for`)}</p>
                  <p className="mt-5 text-3xl font-extrabold tracking-tight">{t(`plans.${p.key}.price`)}</p>
                  <p className="mt-1 text-sm text-fg-muted">{t(`plans.${p.key}.priceNote`)}</p>
                  <p className="mt-5 leading-relaxed text-fg-muted">{t(`plans.${p.key}.desc`)}</p>
                  <ul className="mt-6 space-y-3 border-t border-line pt-6">
                    {features.map((f) => (
                      <li key={f} className="flex gap-3 text-[15px]">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                          <Check className="size-3.5" aria-hidden />
                        </span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-8">
                    <JoinBetaButton variant={p.featured ? "primary" : "outline"} />
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-6 text-center text-sm text-fg-faint">{t("noPayment")}</p>
        </section>

        <section className="border-t border-line bg-bg-soft" aria-labelledby="faq-title">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
            <h2 id="faq-title" className="text-3xl font-bold tracking-tight">
              {t("faq.title")}
            </h2>
            <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-card">
              {(["q1", "q2", "q3", "q4"] as const).map((q) => (
                <details key={q} className="group p-5 sm:p-6 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {t(`faq.${q}.q`)}
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-bg-soft text-fg-muted transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-fg-muted">{t(`faq.${q}.a`)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
