import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Reveal } from "@/components/motion";
import { JoinBetaButton } from "@/components/site/join-beta";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { SiteStyles, StairGlyph } from "@/components/site/site-styles";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pricing");
  return { title: t("metaTitle") };
}

/** Free is available now; Pro and Schools are planned. Each plan is one step higher (see the glyph). */
const PLANS: { key: "free" | "pro" | "schools"; now?: boolean }[] = [{ key: "free", now: true }, { key: "pro" }, { key: "schools" }];

const FAQ = ["q1", "q2", "q3", "q4"] as const;

export default async function PricingPage() {
  const t = await getTranslations("pricing");

  return (
    <div className="min-h-dvh bg-bg">
      <SiteStyles />
      <SiteNav />
      <main>
        {/* ------------------------------------------------------------------ head */}
        <section aria-labelledby="pricing-title">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-12 lg:items-end lg:px-8 lg:pb-20 lg:pt-16">
            <div className="lg:col-span-8">
              <h1
                id="pricing-title"
                className="zs-a animate-rise text-[clamp(2.3rem,6.2vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.045em] text-balance"
              >
                {t.rich("title", { em: (c) => <span className="step-underline">{c}</span> })}
              </h1>
              <p className="zs-a mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-fg-muted text-pretty [animation-delay:150ms] sm:text-xl">
                {t("sub")}
              </p>
            </div>
            <div className="zs-a animate-fade-up [animation-delay:260ms] lg:col-span-4">
              <div className="rounded-2xl border-[1.5px] border-fg bg-accent p-6 text-[#2b1f00] shadow-[6px_6px_0_0_var(--step)] sm:p-7">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em]">{t("nowLabel")}</p>
                <p className="mt-3 font-display text-6xl font-bold leading-none tracking-[-0.05em] sm:text-7xl">{t("nowValue")}</p>
                <p className="mt-3 text-sm font-semibold">{t("nowNote")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------------------- plans */}
        <section aria-label={t("plansLabel")} className="border-y-[1.5px] border-fg bg-bg-soft">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <ol className="grid gap-6 lg:grid-cols-3 lg:gap-5">
              {PLANS.map((p, i) => {
                const features = t.raw(`plans.${p.key}.features`) as string[];
                return (
                  <Reveal as="li" key={p.key} delay={i * 120}>
                    <article
                      className={cn(
                        "flex h-full flex-col rounded-2xl border-[1.5px] border-fg bg-card p-6 sm:p-7",
                        p.now ? "shadow-[6px_6px_0_0_var(--step)]" : "shadow-[3px_3px_0_0_var(--step)]",
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-end gap-0.5" aria-hidden>
                          {[0, 1, 2].map((k) => (
                            <span
                              key={k}
                              className={cn("w-2.5 rounded-[2px]", k <= i ? (p.now ? "bg-accent ring-1 ring-fg" : "bg-fg") : "bg-line-strong/70")}
                              style={{ height: 6 + k * 5 }}
                            />
                          ))}
                        </span>
                        <span
                          className={cn(
                            "rounded-md px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider",
                            p.now ? "border-[1.5px] border-fg bg-accent text-[#2b1f00]" : "border border-dashed border-fg/45 text-fg-muted",
                          )}
                        >
                          {t(`plans.${p.key}.status`)}
                        </span>
                      </div>
                      <h2 className="mt-6 text-4xl font-bold tracking-[-0.04em]">{t(`plans.${p.key}.name`)}</h2>
                      <p className="mt-1.5 text-fg-muted">{t(`plans.${p.key}.for`)}</p>
                      <div className="mt-6 border-y border-line py-4">
                        <p className="font-display text-2xl font-semibold tracking-[-0.02em]">{t(`plans.${p.key}.price`)}</p>
                        <p className="mt-1 font-mono text-xs text-fg-muted">{t(`plans.${p.key}.priceNote`)}</p>
                      </div>
                      <ul className="mt-6 space-y-3">
                        {features.map((f) => (
                          <li key={f} className="flex gap-3 text-[15px] leading-snug">
                            <StairGlyph className={cn("mt-1 h-2.5 w-3.5 shrink-0", p.now ? "text-primary" : "text-fg-faint")} />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-auto pt-8">
                        <JoinBetaButton variant={p.now ? "primary" : "secondary"} />
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </ol>
            <div className="mt-12 grid gap-4 border-t border-fg/20 pt-6 text-sm leading-relaxed text-fg-muted lg:grid-cols-2 lg:gap-10">
              <p>{t("plansNote")}</p>
              <p>{t("noPayment")}</p>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------- FAQ */}
        <section aria-labelledby="faq-title">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
            <Reveal className="lg:col-span-4">
              <h2 id="faq-title" className="text-[clamp(2rem,4.4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.035em]">
                {t("faq.title")}
              </h2>
              <p className="mt-4 max-w-sm leading-relaxed text-fg-muted">{t("faq.sub")}</p>
            </Reveal>
            <Reveal className="border-t-[1.5px] border-fg lg:col-span-8" delay={100}>
              {FAQ.map((q, i) => (
                <details key={q} className="group border-b border-line [&_summary::-webkit-details-marker]:hidden" open={i === 0}>
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-4 font-display text-lg font-semibold leading-snug tracking-[-0.01em] sm:text-xl">
                    <span className="w-6 shrink-0 font-mono text-xs font-medium text-fg-faint">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex-1">{t(`faq.${q}.q`)}</span>
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-lg border-[1.5px] border-fg transition-colors duration-200 group-open:bg-fg group-open:text-bg"
                      aria-hidden
                    >
                      <span className="font-mono text-lg leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="pb-6 pl-10 pr-4 leading-relaxed text-fg-muted sm:pr-14">{t(`faq.${q}.a`)}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
