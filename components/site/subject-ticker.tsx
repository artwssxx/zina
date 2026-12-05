import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { StairGlyph } from "./site-styles";

/**
 * Ink band with two marquees: subjects in big display type, thinking-task kinds in mono underneath (reverse
 * direction). Pauses on hover. Screen readers get each list once.
 */
export function SubjectTicker() {
  const t = useTranslations("landing.ticker");
  const subjects = t.raw("subjects") as string[];
  const kinds = t.raw("kinds") as string[];

  return (
    <section aria-labelledby="ticker-title" className="relative overflow-hidden border-y-[1.5px] border-fg bg-fg text-bg">
      <h2 id="ticker-title" className="sr-only">
        {t("label")}
      </h2>
      <ul className="sr-only">
        {subjects.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <ul className="sr-only">
        {kinds.map((k) => (
          <li key={k}>{k}</li>
        ))}
      </ul>

      <div aria-hidden className="py-6 sm:py-8">
        <div className="flex w-max animate-[marquee_70s_linear_infinite] hover:[animation-play-state:paused]">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {subjects.map((s) => (
                <Fragment key={s}>
                  <span className="whitespace-nowrap px-5 font-display text-4xl font-semibold tracking-[-0.03em] sm:px-8 sm:text-6xl">{s}</span>
                  <StairGlyph className="h-4 w-5 shrink-0 text-accent sm:h-6 sm:w-8" />
                </Fragment>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-4 flex w-max animate-[marquee_90s_linear_infinite_reverse] hover:[animation-play-state:paused] sm:mt-5">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {kinds.map((k) => (
                <Fragment key={k}>
                  <span className="whitespace-nowrap px-4 font-mono text-xs uppercase tracking-[0.16em] text-bg/70 sm:text-sm">{k}</span>
                  <span className="size-1.5 shrink-0 bg-accent" />
                </Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
