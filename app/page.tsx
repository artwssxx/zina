import {
  ArrowLeftRight,
  ArrowRight,
  Activity,
  Baby,
  CloudFog,
  DoorOpen,
  FileUp,
  Footprints,
  Gauge,
  Highlighter,
  Languages,
  Lightbulb,
  MessagesSquare,
  MountainSnow,
  Repeat,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Swords,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { HeroStairs, STAIR_SUBJECTS, SubjectIcon, subjectStyle } from "@/components/site/hero-stairs";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { ThinkDemo } from "@/components/site/think-demo";
import { buttonVariants } from "@/components/ui/button";
import type { Subject } from "@/lib/types";
import { cn } from "@/lib/utils";

const METHODS: { key: string; icon: LucideIcon; wide?: boolean }[] = [
  { key: "bet", icon: Gauge, wide: true },
  { key: "firstGuess", icon: Lightbulb },
  { key: "ideaMeter", icon: Activity },
  { key: "newbie", icon: Baby },
  { key: "socratic", icon: MessagesSquare },
  { key: "honestExit", icon: DoorOpen },
  { key: "hintStairs", icon: Footprints, wide: true },
  { key: "steelman", icon: ShieldCheck },
  { key: "reverse", icon: ArrowLeftRight },
  { key: "findError", icon: ScanSearch },
];

const MORE: { key: string; icon: LucideIcon }[] = [
  { key: "evidence", icon: Highlighter },
  { key: "muddiest", icon: CloudFog },
  { key: "debate", icon: Swords },
  { key: "review", icon: Repeat },
];

const HINT_KINDS = [
  "socratic",
  "focus",
  "decompose",
  "analogy",
  "counterexample",
  "contrast",
  "perspective",
  "misconception_mirror",
  "scaffold",
  "source_pointer",
  "similar_example",
] as const;

function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-primary", className)}>
      <span className="h-px w-6 bg-primary/60" aria-hidden />
      {children}
    </p>
  );
}

function SectionHead({ eyebrow, title, sub, id }: { eyebrow: string; title: string; sub?: string; id?: string }) {
  return (
    <div className="max-w-2xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {sub && <p className="mt-4 text-lg leading-relaxed text-fg-muted text-pretty">{sub}</p>}
    </div>
  );
}

export default async function Landing() {
  const t = await getTranslations("landing");
  const ts = await getTranslations("common.subjects");
  const labels = Object.fromEntries(STAIR_SUBJECTS.map((s) => [s, ts(s)])) as Record<Subject, string>;

  return (
    <div className="min-h-dvh bg-bg">
      <SiteNav />

      <main>
        {/* ------------------------------------------------------------ hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-28 lg:pt-24">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-sm font-semibold text-fg-muted shadow-soft">
                <span className="size-2 rounded-full bg-accent" aria-hidden />
                {t("hero.eyebrow")}
              </span>
              <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-[4.1rem]">
                {t.rich("hero.title", {
                  em: (chunks) => (
                    <span className="relative whitespace-nowrap text-primary">
                      <span className="relative z-10">{chunks}</span>
                      <span className="absolute inset-x-0 bottom-[0.08em] z-0 h-[0.28em] rounded-sm bg-accent/70" aria-hidden />
                    </span>
                  ),
                })}
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-fg-muted text-pretty sm:text-xl">{t("hero.sub")}</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/app/new" className={cn(buttonVariants({ size: "lg" }), "px-7")}>
                  {t("hero.cta")} <ArrowRight aria-hidden />
                </Link>
                <Link href="#how" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "px-7")}>
                  {t("hero.secondary")}
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-fg-muted">
                {(["note1", "note2", "note3"] as const).map((k) => (
                  <li key={k} className="inline-flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                    {t(`hero.${k}`)}
                  </li>
                ))}
              </ul>
            </div>
            <HeroStairs
              labels={labels}
              topLabel={t("hero.stairsLabel")}
              hint={{ label: t("hero.hintLabel"), text: t("hero.hintText") }}
              bet={{ label: t("hero.betLabel"), options: [t("hero.bet1"), t("hero.bet2"), t("hero.bet3")] }}
            />
          </div>
        </section>

        {/* ---------------------------------------------------- universality */}
        <section className="border-y border-line bg-bg-soft" aria-labelledby="universal-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
            <SectionHead id="universal-title" eyebrow={t("universal.eyebrow")} title={t("universal.title")} sub={t("universal.sub")} />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {STAIR_SUBJECTS.map((s) => (
                <article
                  key={s}
                  style={subjectStyle(s)}
                  className="group flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft transition-shadow duration-200 hover:shadow-lift"
                >
                  <div className="flex items-center gap-3 lg:flex-col lg:items-start">
                    <SubjectIcon subject={s} className="size-11" />
                    <h3 className="font-bold leading-tight">{ts(s)}</h3>
                  </div>
                  <p className="mt-3 text-[15px] leading-relaxed text-fg-muted lg:text-sm">{t(`universal.items.${s}.task`)}</p>
                  <p className="mt-auto pt-4 text-xs font-bold uppercase tracking-wide text-[var(--ink)] dark:text-[color-mix(in_srgb,var(--ink)_45%,white)]">
                    {t(`universal.items.${s}.kind`)}
                  </p>
                </article>
              ))}
            </div>
            <p className="mt-6 text-sm text-fg-faint">{t("universal.note")}</p>
          </div>
        </section>

        {/* ---------------------------------------------------- how it works */}
        <section id="how" className="scroll-mt-20" aria-labelledby="how-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
            <SectionHead id="how-title" eyebrow={t("how.eyebrow")} title={t("how.title")} sub={t("how.sub")} />
            <ol className="mt-14 grid items-end gap-5 md:grid-cols-3">
              {(
                [
                  { key: "upload", icon: FileUp, lift: "md:mb-0" },
                  { key: "climb", icon: MountainSnow, lift: "md:mb-10" },
                  { key: "think", icon: Sparkles, lift: "md:mb-20" },
                ] as const
              ).map((s, i) => (
                <li key={s.key} className={cn("relative rounded-2xl border border-line bg-card p-6 shadow-soft sm:p-7", s.lift)}>
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
                      <s.icon className="size-6" aria-hidden />
                    </span>
                    <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-extrabold text-[#3d2c00]">{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-bold tracking-tight">{t(`how.steps.${s.key}.title`)}</h3>
                  <p className="mt-2 leading-relaxed text-fg-muted">{t(`how.steps.${s.key}.body`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------------ live demo */}
        <section className="border-y border-line bg-bg-soft" aria-labelledby="demo-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
            <SectionHead id="demo-title" eyebrow={t("demo.eyebrow")} title={t("demo.title")} sub={t("demo.sub")} />
            <div className="mt-12">
              <ThinkDemo />
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------- methods */}
        <section id="methods" className="scroll-mt-20" aria-labelledby="methods-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
            <SectionHead id="methods-title" eyebrow={t("methods.eyebrow")} title={t("methods.title")} sub={t("methods.sub")} />
            <div className="mt-12 grid grid-flow-row-dense gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {METHODS.map((m) => (
                <article
                  key={m.key}
                  className={cn(
                    "flex flex-col rounded-2xl border border-line bg-card p-6 shadow-soft transition-shadow duration-200 hover:shadow-lift",
                    m.wide && "sm:col-span-2",
                  )}
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
                    <m.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-bold tracking-tight">{t(`methods.items.${m.key}.title`)}</h3>
                  <p className="mt-2 leading-relaxed text-fg-muted">{t(`methods.items.${m.key}.body`)}</p>
                  {m.key === "bet" && (
                    <div className="mt-5 flex flex-wrap gap-2" aria-hidden>
                      {(["bet1", "bet2", "bet3"] as const).map((b, i) => (
                        <span
                          key={b}
                          className={cn(
                            "rounded-xl border px-3.5 py-2 text-sm font-semibold",
                            i === 2 ? "border-transparent bg-primary text-primary-fg" : "border-line bg-bg-soft text-fg-muted",
                          )}
                        >
                          {t(`hero.${b}`)}
                        </span>
                      ))}
                    </div>
                  )}
                  {m.key === "hintStairs" && (
                    <ul className="mt-5 flex flex-wrap gap-1.5">
                      {HINT_KINDS.map((k) => (
                        <li key={k} className="rounded-full border border-line bg-bg-soft px-2.5 py-1 text-xs font-semibold text-fg-muted">
                          {t(`methods.hintKinds.${k}`)}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
            <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-dashed border-line-strong p-5 sm:flex-row sm:items-center">
              <p className="shrink-0 text-sm font-bold text-fg">{t("methods.more")}</p>
              <ul className="flex flex-wrap gap-2">
                {MORE.map((m) => (
                  <li key={m.key} className="inline-flex items-center gap-1.5 rounded-full bg-bg-soft px-3 py-1.5 text-sm text-fg-muted">
                    <m.icon className="size-4 text-primary" aria-hidden />
                    {t(`methods.moreItems.${m.key}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ languages */}
        <section className="border-y border-line bg-bg-soft" aria-labelledby="lang-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:items-center">
              <div>
                <Eyebrow>
                  <Languages className="size-4" aria-hidden /> {t("languages.eyebrow")}
                </Eyebrow>
                <h2 id="lang-title" className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                  {t("languages.title")}
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-fg-muted text-pretty">{t("languages.sub")}</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-3">
                {(["ru", "uz", "en"] as const).map((l) => (
                  <li key={l} className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft">
                    <span className="w-fit rounded-lg bg-primary-soft px-2 py-0.5 text-xs font-extrabold text-primary">{l.toUpperCase()}</span>
                    <span className="mt-4 text-xl font-bold tracking-tight">{t(`languages.items.${l}.name`)}</span>
                    <span className="mt-2 text-sm leading-relaxed text-fg-muted">{t(`languages.items.${l}.sample`)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------- final CTA */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28" aria-labelledby="cta-title">
          <div className="relative overflow-hidden rounded-[28px] bg-primary px-6 py-14 text-primary-fg shadow-lift sm:px-12 sm:py-16">
            <svg className="pointer-events-none absolute -right-6 bottom-0 h-full w-auto opacity-15" viewBox="0 0 200 200" aria-hidden>
              <path d="M0 200 V160 H40 V120 H80 V80 H120 V40 H160 V0 H200 V200 Z" fill="currentColor" />
            </svg>
            <div className="relative max-w-2xl">
              <h2 id="cta-title" className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                {t("cta.title")}
              </h2>
              <p className="mt-4 text-lg leading-relaxed opacity-85 text-pretty">{t("cta.sub")}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/app/new" className={cn(buttonVariants({ variant: "accent", size: "lg" }), "px-7")}>
                  {t("cta.button")} <ArrowRight aria-hidden />
                </Link>
                <Link
                  href="/app/library"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "lg" }),
                    "border border-current/25 px-7 text-primary-fg hover:bg-white/10 hover:text-primary-fg",
                  )}
                >
                  {t("cta.secondary")}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
