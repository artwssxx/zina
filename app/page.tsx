import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/brand/logo";
import { Reveal } from "@/components/motion";
import { HeroScene } from "@/components/site/hero-scene";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { SiteStyles, StairGlyph } from "@/components/site/site-styles";
import { StuckMapDemo } from "@/components/site/stuck-map-demo";
import { SubjectTicker } from "@/components/site/subject-ticker";
import { CalibrationDemo, HintDemo, IdeaMeterDemo, SteelmanDemo } from "@/components/site/think-demo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MORE_METHODS = [
  "firstGuess",
  "newbie",
  "socratic",
  "reverse",
  "evidence",
  "muddiest",
  "honestExit",
  "findError",
  "twoLevels",
  "conceptMap",
  "debate",
  "promptLab",
  "review",
] as const;

/** XP for a solved task by hints used (lib/game.ts → XP.solvedSelf / solved1 / solved2 / solved3). */
const XP_STAIRS = [
  { key: "self", xp: 30 },
  { key: "h1", xp: 20 },
  { key: "h2", xp: 15 },
  { key: "h3", xp: 10 },
] as const;

const H2 = "text-[clamp(2rem,4.6vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.035em] text-balance";

/** Mono section index: an ink block with the number, then a label. */
function Kicker({ n, children, className }: { n: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-fg-muted", className)}>
      <span className="grid h-6 min-w-8 place-items-center rounded-md bg-fg px-1.5 tracking-normal text-bg">{n}</span>
      {children}
    </p>
  );
}

function Specimen({
  n,
  title,
  body,
  className,
  delay,
  children,
  footer,
}: {
  n: number;
  title: string;
  body: string;
  className?: string;
  delay?: number;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Reveal as="article" className={className} delay={delay}>
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-sm font-semibold text-primary">{String(n).padStart(2, "0")}</span>
        <h3 className="font-display text-2xl font-semibold leading-tight tracking-[-0.02em]">{title}</h3>
      </div>
      <p className="mt-2 max-w-lg leading-relaxed text-fg-muted text-pretty">{body}</p>
      <div className="mt-5">{children}</div>
      {footer}
    </Reveal>
  );
}

export default async function Landing() {
  const t = await getTranslations("landing");
  const facts = t.raw("hero.facts") as string[];
  const files = t.raw("how.steps.upload.files") as string[];
  const hintKinds = t.raw("methods.hints.kindList") as string[];
  const classPoints = t.raw("class.points") as string[];

  return (
    <div className="min-h-dvh bg-bg">
      <SiteStyles />
      <SiteNav />

      <main>
        {/* ------------------------------------------------------------------ hero */}
        <section aria-labelledby="hero-title">
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-16">
            <h1 id="hero-title" className="text-[clamp(2.1rem,7.6vw,6rem)] font-bold leading-[0.98] tracking-[-0.045em]">
              <span className="zs-a block animate-rise">{t("hero.line1")}</span>
              <span className="zs-a block pl-[0.8em] animate-rise [animation-delay:120ms] sm:pl-[1.4em]">
                {t.rich("hero.line2", { em: (c) => <span className="step-underline">{c}</span> })}
              </span>
            </h1>

            <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-10">
              <div className="zs-a flex flex-col animate-fade-up [animation-delay:260ms] lg:col-span-4">
                <p className="max-w-md text-lg leading-relaxed text-fg-muted text-pretty sm:text-xl">{t("hero.sub")}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/app/new" className={cn(buttonVariants({ size: "lg" }), "px-7")}>
                    {t("hero.cta")} <ArrowRight aria-hidden />
                  </Link>
                  <Link href="#how" className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "px-6")}>
                    {t("hero.secondary")}
                  </Link>
                </div>
                <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-fg/20 pt-5 font-mono text-xs text-fg-muted lg:mt-auto">
                  {facts.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <StairGlyph className="h-2.5 w-3 shrink-0 text-primary" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <HeroScene className="lg:col-span-8" />
            </div>
          </div>
        </section>

        <SubjectTicker />

        {/* ---------------------------------------------------------- how it works */}
        <section id="how" aria-labelledby="how-title" className="scroll-mt-20">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <Reveal className="lg:col-span-7">
                <Kicker n="01">{t("how.label")}</Kicker>
                <h2 id="how-title" className={cn(H2, "mt-5")}>
                  {t("how.title")}
                </h2>
              </Reveal>
              <Reveal className="lg:col-span-5" delay={100}>
                <p className="text-lg leading-relaxed text-fg-muted text-pretty">{t("how.sub")}</p>
              </Reveal>
            </div>

            <ol className="mt-14 grid gap-5 md:grid-cols-3 md:items-end md:gap-4 lg:mt-20 lg:gap-5">
              {(["upload", "build", "climb"] as const).map((k, i) => (
                <Reveal as="li" key={k} delay={i * 140}>
                  <article className="step-card is-interactive flex flex-col rounded-2xl bg-card p-6 sm:p-7">
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-fg-muted">
                      {t("how.step")} {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-4 font-display text-xl font-semibold leading-tight tracking-[-0.02em] sm:text-2xl">{t(`how.steps.${k}.title`)}</h3>
                    <p className="mt-3 leading-relaxed text-fg-muted text-pretty">{t(`how.steps.${k}.body`)}</p>

                    <div className="mt-6" aria-hidden>
                      {k === "upload" && (
                        <ul className="flex flex-wrap gap-2 font-mono text-[11px]">
                          {files.map((f, j) => (
                            <li
                              key={f}
                              className={cn(
                                "rounded-md px-2 py-1",
                                j < files.length - 1 ? "border-[1.5px] border-fg bg-bg-soft" : "border border-dashed border-line-strong text-fg-muted",
                              )}
                            >
                              {f}
                            </li>
                          ))}
                        </ul>
                      )}
                      {k === "build" && (
                        <div className="flex items-end gap-4">
                          <div className="flex items-end gap-1">
                            {[0, 1, 2, 3, 4, 5].map((j) => (
                              <span
                                key={j}
                                className={cn("w-4 rounded-t-[3px]", j < 3 ? "border-[1.5px] border-fg bg-primary" : "border border-dashed border-fg/40")}
                                style={{ height: 10 + j * 7 }}
                              />
                            ))}
                          </div>
                          <div className="space-y-1 font-mono text-[11px] leading-tight text-fg-muted">
                            <p>{t("how.steps.build.concepts")}</p>
                            <p>{t("how.steps.build.thinking")}</p>
                          </div>
                        </div>
                      )}
                      {k === "climb" && (
                        <div className="flex items-end gap-4">
                          <div className="flex items-end gap-1">
                            {[1, 2, 3].map((lv) => (
                              <span
                                key={lv}
                                className={cn("w-5 rounded-[3px]", lv === 1 ? "border-[1.5px] border-fg bg-accent" : "border border-line-strong bg-bg-sunk")}
                                style={{ height: 6 + lv * 8 }}
                              />
                            ))}
                          </div>
                          <p className="font-mono text-[11px] leading-tight text-fg-muted">{t("how.steps.climb.note")}</p>
                        </div>
                      )}
                    </div>

                    {/* the riser: taller with every step, so the three cards form a staircase */}
                    <div className={cn("hidden md:block", i === 1 && "md:h-20", i === 2 && "md:h-40")} />
                    <p
                      className={cn(
                        "mt-auto pt-8 font-mono text-6xl font-bold leading-none tracking-[-0.06em] sm:text-7xl",
                        i === 0 && "text-fg/25",
                        i === 1 && "text-fg/50",
                      )}
                      aria-hidden
                    >
                      {i === 2 ? <span className="step-underline">03</span> : String(i + 1).padStart(2, "0")}
                    </p>
                  </article>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* --------------------------------------------------------------- methods */}
        <section id="methods" aria-labelledby="methods-title" className="scroll-mt-20 border-y-[1.5px] border-fg bg-bg-soft">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <Reveal className="max-w-3xl">
              <Kicker n="02">{t("methods.label")}</Kicker>
              <h2 id="methods-title" className={cn(H2, "mt-5")}>
                {t("methods.title")}
              </h2>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-fg-muted text-pretty">{t("methods.sub")}</p>
            </Reveal>

            <div className="mt-14 grid gap-x-10 gap-y-16 lg:mt-20 lg:grid-cols-12">
              <Specimen n={1} title={t("methods.meter.title")} body={t("methods.meter.body")} className="lg:col-span-7">
                <IdeaMeterDemo />
              </Specimen>
              <Specimen
                n={2}
                title={t("methods.hints.title")}
                body={t("methods.hints.body")}
                className="lg:col-span-5 lg:mt-28"
                delay={120}
                footer={
                  <p className="mt-4 font-mono text-[11px] leading-relaxed text-fg-muted">
                    <span className="font-semibold text-fg">{t("methods.hints.allKinds")}</span> {hintKinds.join(" / ")}
                  </p>
                }
              >
                <HintDemo />
              </Specimen>
              <Specimen n={3} title={t("methods.bet.title")} body={t("methods.bet.body")} className="lg:col-span-5">
                <CalibrationDemo />
              </Specimen>
              <Specimen n={4} title={t("methods.steelman.title")} body={t("methods.steelman.body")} className="lg:col-span-7 lg:mt-20" delay={120}>
                <SteelmanDemo />
              </Specimen>
            </div>

            <Reveal className="mt-20 border-t-[1.5px] border-fg pt-10 lg:mt-28">
              <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-3">
                  <h3 className="font-display text-2xl font-semibold leading-tight tracking-[-0.02em]">{t("methods.more.title")}</h3>
                  <p className="mt-3 text-fg-muted">{t("methods.more.sub")}</p>
                </div>
                <dl className="grid gap-x-10 sm:grid-cols-2 lg:col-span-9">
                  {MORE_METHODS.map((k, i) => (
                    <div key={k} className="grid grid-cols-[2.25rem_1fr] border-b border-line py-4">
                      <span className="pt-1 font-mono text-xs text-fg-faint" aria-hidden>
                        {String(i + 5).padStart(2, "0")}
                      </span>
                      <div>
                        <dt className="font-display text-lg font-semibold leading-tight tracking-[-0.01em]">{t(`methods.more.items.${k}.name`)}</dt>
                        <dd className="mt-1 text-[15px] leading-relaxed text-fg-muted">{t(`methods.more.items.${k}.body`)}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </div>
            </Reveal>
          </div>
        </section>

        {/* -------------------------------------------------------------------- XP */}
        <section aria-labelledby="xp-title">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:items-end lg:gap-10 lg:px-8 lg:py-28">
            <Reveal className="lg:col-span-5">
              <Kicker n="03">{t("xp.label")}</Kicker>
              <h2 id="xp-title" className={cn(H2, "mt-5")}>
                {t("xp.title")}
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-fg-muted text-pretty">{t("xp.sub")}</p>
              <ul className="mt-8 space-y-2.5">
                {(
                  [
                    ["rubric", 10],
                    ["newbie", 25],
                    ["socratic", 15],
                  ] as const
                ).map(([k, xp]) => (
                  <li key={k} className="flex items-baseline gap-3">
                    <span className="w-12 shrink-0 font-display text-lg font-bold">+{xp}</span>
                    <span className="text-fg-muted">{t(`xp.extras.${k}`)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-8 border-l-[3px] border-accent pl-4 text-sm leading-relaxed text-fg-muted">{t("xp.facts")}</p>
            </Reveal>

            <Reveal className="lg:col-span-7" delay={120}>
              <figure>
                <ol aria-label={t("xp.chartLabel")} className="flex h-72 items-end gap-2 border-b-[1.5px] border-fg sm:h-80 sm:gap-3">
                  {XP_STAIRS.map((r, i) => (
                    <li key={r.key} className="flex h-full flex-1 flex-col justify-end">
                      <span className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-4xl">+{r.xp}</span>
                      <span className="sr-only">{t(`xp.rows.${r.key}`)}</span>
                      <span
                        aria-hidden
                        className={cn(
                          "zs-a mt-2 block origin-bottom rounded-t-lg border-[1.5px] border-b-0 border-fg [.is-in_&]:animate-step-in",
                          i === 0 ? "bg-accent" : "bg-card",
                        )}
                        style={{ height: `${(r.xp / 30) * 70}%`, animationDelay: `${250 + i * 120}ms` }}
                      />
                    </li>
                  ))}
                </ol>
                <div className="mt-3 flex gap-2 sm:gap-3" aria-hidden>
                  {XP_STAIRS.map((r) => (
                    <span key={r.key} className="flex-1 font-mono text-[11px] leading-tight text-fg-muted">
                      {t(`xp.rows.${r.key}`)}
                    </span>
                  ))}
                </div>
                <figcaption className="mt-6 flex items-center gap-3 text-sm text-fg-muted">
                  <span className="rounded-md border-[1.5px] border-fg bg-card px-2 py-0.5 font-mono text-xs font-bold text-fg">200 XP</span>
                  {t("xp.floor")}
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* -------------------------------------------------------------- languages */}
        <section aria-labelledby="lang-title" className="border-y-[1.5px] border-fg">
          <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
            <Reveal className="px-4 py-14 sm:px-6 lg:col-span-5 lg:border-r-[1.5px] lg:border-fg lg:px-8 lg:py-20">
              <Kicker n="04">{t("languages.label")}</Kicker>
              <h2 id="lang-title" className={cn(H2, "mt-5")}>
                {t("languages.title")}
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-fg-muted text-pretty">{t("languages.sub")}</p>
              <p className="mt-8 flex flex-wrap items-center gap-2 font-mono text-xs font-semibold">
                <span className="rounded-md border-[1.5px] border-fg bg-card px-2 py-1">{t("languages.ui")}: UZ</span>
                <span className="text-base text-fg-muted" aria-hidden>
                  ≠
                </span>
                <span className="rounded-md border-[1.5px] border-fg bg-accent px-2 py-1 text-[#2b1f00]">{t("languages.material")}: EN</span>
              </p>
            </Reveal>
            <ul className="grid border-t-[1.5px] border-fg sm:grid-cols-3 lg:col-span-7 lg:border-t-0">
              {(["ru", "uz", "en"] as const).map((l, i) => (
                <Reveal
                  as="li"
                  key={l}
                  delay={i * 110}
                  className="flex flex-col justify-between gap-10 border-b-[1.5px] border-fg px-4 py-10 last:border-b-0 sm:border-b-0 sm:border-r-[1.5px] sm:px-6 sm:last:border-r-0 lg:py-20"
                >
                  <span className="font-display text-6xl font-bold tracking-[-0.05em] lg:text-7xl">{l.toUpperCase()}</span>
                  <div>
                    <p className="font-semibold">{t(`languages.items.${l}.name`)}</p>
                    <p className="mt-2 leading-snug text-fg-muted" lang={l}>
                      {t(`languages.items.${l}.sample`)}
                    </p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* ----------------------------------------------------------------- class */}
        <section id="class" aria-labelledby="class-title" className="scroll-mt-20">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-28">
            <Reveal className="lg:col-span-5">
              <Kicker n="05">{t("class.label")}</Kicker>
              <h2 id="class-title" className={cn(H2, "mt-5")}>
                {t("class.title")}
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-fg-muted text-pretty">{t("class.sub")}</p>
              <ul className="mt-8 space-y-3">
                {classPoints.map((p) => (
                  <li key={p} className="flex gap-3">
                    <StairGlyph className="mt-1.5 h-3 w-4 shrink-0 text-primary" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <Link href="/app/class" className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "mt-10 px-6")}>
                {t("class.cta")} <ArrowRight aria-hidden />
              </Link>
            </Reveal>
            <Reveal className="lg:col-span-7 lg:pt-4" delay={120}>
              <StuckMapDemo />
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------- final CTA */}
        <section aria-labelledby="cta-title" className="tile-pattern border-t-[1.5px] border-fg bg-primary-soft">
          <div className="mx-auto grid max-w-7xl items-end gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
            <Reveal className="lg:col-span-8">
              <h2 id="cta-title" className="text-[clamp(2.2rem,5.6vw,4.75rem)] font-bold leading-[1] tracking-[-0.045em] text-balance">
                {t("cta.title")}
              </h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-fg-muted text-pretty">{t("cta.sub")}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/app/new" className={cn(buttonVariants({ size: "lg" }), "px-7")}>
                  {t("cta.button")} <ArrowRight aria-hidden />
                </Link>
                <Link href="/app/library" className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "px-6")}>
                  {t("cta.secondary")}
                </Link>
              </div>
            </Reveal>
            <Reveal className="hidden lg:col-span-4 lg:block" delay={150}>
              <div className="relative ml-auto flex h-64 w-full max-w-sm items-end" aria-hidden>
                {[28, 52, 76, 100].map((h, i) => (
                  <span
                    key={h}
                    className={cn(
                      "zs-a relative -ml-[1.5px] block flex-1 origin-bottom rounded-t-lg border-[1.5px] border-b-0 border-fg first:ml-0 [.is-in_&]:animate-step-in",
                      i === 3 ? "bg-accent" : "bg-card",
                    )}
                    style={{ height: `${h * 0.78}%`, animationDelay: `${300 + i * 120}ms` }}
                  >
                    <span className="absolute left-2 top-2 font-mono text-[10px] font-semibold text-fg/60">0{i + 1}</span>
                  </span>
                ))}
                <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-fg" />
                <span
                  className="zs-a absolute right-[12.5%] grid size-12 translate-x-1/2 place-items-center rounded-lg border-[1.5px] border-fg bg-card shadow-[3px_3px_0_0_var(--step)] [.is-in_&]:animate-pop"
                  style={{ bottom: "78%", animationDelay: "900ms" }}
                >
                  <LogoMark className="size-8" />
                </span>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
