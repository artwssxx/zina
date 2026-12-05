"use client";

import { Mic, MicOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { speechLang } from "@/lib/voice";
import { cn } from "@/lib/utils";
import { useVoiceInput } from "./use-voice";

/* Keyframes for the live "listening" bars and the recording ring (scoped names, injected once by React). */
const KEYFRAMES =
  "@keyframes zina-voice-bar{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}" +
  "@keyframes zina-voice-idle{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(.5)}}" +
  "@keyframes zina-voice-ring{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--primary) 50%,transparent)}" +
  "100%{box-shadow:0 0 0 10px color-mix(in srgb,var(--primary) 0%,transparent)}}";

function VoiceStyles() {
  return (
    <style href="zina-voice-keyframes" precedence="medium">
      {KEYFRAMES}
    </style>
  );
}

/** Live level indicator: four bars that dance faster while the browser hears speech. */
function Bars({ hearing, className }: { hearing: boolean; className?: string }) {
  return (
    <span className={cn("flex h-4 items-center gap-[3px]", className)} aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="block h-full w-[3px] rounded-full bg-current"
          style={{
            animation: hearing
              ? `zina-voice-bar ${460 + i * 70}ms ease-in-out ${i * 90}ms infinite`
              : `zina-voice-idle 1400ms ease-in-out ${i * 160}ms infinite`,
          }}
        />
      ))}
    </span>
  );
}

export interface VoiceButtonProps {
  /** receives every final recognized phrase — append it to your text */
  onText: (chunk: string) => void;
  /** live (not yet final) words, "" when there are none */
  onInterim?: (text: string) => void;
  /** inline: labelled button + status + ghost line under it; icon: 44px square with a speech bubble above */
  variant?: "inline" | "icon";
  label?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * «Объясни вслух»: a microphone toggle on the browser's own Web Speech API. Zina's servers receive no audio and
 * nothing is stored. Where the API is missing (Firefox, some Safari builds) it renders a disabled mic that explains why.
 */
export function VoiceButton({ onText, onInterim, variant = "inline", label, disabled, className }: VoiceButtonProps) {
  const t = useTranslations("voice");
  const locale = useLocale();
  const noteId = useId();
  const v = useVoiceInput({ lang: speechLang(locale), onText, onInterim, disabled });
  const on = v.status !== "idle";
  const unsupported = !v.supported;
  const off = unsupported || !!disabled;

  const statusText = v.status === "starting" ? t("starting") : v.hearing ? t("hearing") : t("listening");
  const notice = v.notice ? t(`notice.${v.notice}`) : null;
  const quietNotice = v.notice === "silence";

  const click = () => {
    if (unsupported) {
      if (v.notice === "unsupported") v.dismiss();
      else v.start(); // shows the "works in Chrome/Edge" note
      return;
    }
    if (disabled) return;
    v.toggle();
  };

  const common = {
    type: "button" as const,
    onClick: click,
    "aria-pressed": on,
    "aria-disabled": off || undefined,
    "aria-describedby": notice ? noteId : undefined,
    title: unsupported ? t("unsupported") : on ? t("stop") : t("start"),
  };

  // recording: emerald fill with a pulsing ring (the inline button is also pressed down onto its step)
  const recording = "border-step bg-primary text-primary-fg shadow-none animate-[zina-voice-ring_1.3s_ease-out_infinite]";

  if (variant === "icon") {
    return (
      <span className={cn("relative inline-flex shrink-0", className)}>
        <VoiceStyles />
        <button
          {...common}
          aria-label={on ? t("stop") : t("start")}
          className={cn(
            "grid size-11 place-items-center rounded-xl border-[1.5px] transition-[transform,box-shadow,background-color,color,border-color] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] [&_svg]:size-5",
            on
              ? recording
              : off
                ? "cursor-not-allowed border-line-strong bg-card text-fg-faint opacity-60"
                : "border-line-strong bg-card text-fg-muted hover:border-fg hover:text-fg active:translate-y-px",
          )}
        >
          {on ? <Bars hearing={v.hearing} /> : unsupported ? <MicOff /> : <Mic />}
        </button>
        {(on || notice) && (
          <span
            id={noteId}
            role="status"
            aria-live="polite"
            className={cn(
              "absolute bottom-full right-0 z-40 mb-2.5 w-max max-w-[min(18rem,calc(100vw-2.5rem))] animate-fade-up rounded-xl border-[1.5px] px-3 py-2 text-left text-sm leading-snug shadow-[3px_3px_0_0_var(--step)]",
              notice && !quietNotice ? "border-error bg-error-soft text-fg" : "border-fg bg-card text-fg",
            )}
          >
            {on ? (
              <>
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-primary">
                  <Bars hearing={v.hearing} className="h-3" /> {statusText}
                </span>
                {v.interim && <span className="mt-1 block italic text-fg-muted">{v.interim}…</span>}
              </>
            ) : (
              notice
            )}
            {/* speech-bubble tail */}
            <span
              aria-hidden
              className={cn(
                "absolute -bottom-[7px] right-4 size-3 rotate-45 border-b-[1.5px] border-r-[1.5px]",
                notice && !quietNotice && !on ? "border-error bg-error-soft" : "border-fg bg-card",
              )}
            />
          </span>
        )}
      </span>
    );
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <VoiceStyles />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <button
          {...common}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-xl border-[1.5px] px-4 text-[15px] font-semibold transition-[transform,box-shadow,background-color,color] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] [&_svg]:size-[1.1em]",
            on
              ? cn(recording, "translate-x-[3px] translate-y-[3px]")
              : off
                ? "cursor-not-allowed border-line-strong bg-card text-fg-faint opacity-60"
                : "border-fg/80 bg-card text-fg shadow-[3px_3px_0_0_var(--step)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_0_var(--step)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
          )}
        >
          {on ? <Bars hearing={v.hearing} /> : unsupported ? <MicOff /> : <Mic />}
          {on ? t("stopShort") : (label ?? t("speak"))}
        </button>
        {on ? (
          <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wide text-primary" role="status" aria-live="polite">
            <span className="size-2 rounded-full bg-primary animate-pulse" aria-hidden />
            {statusText}
          </span>
        ) : (
          !notice && !off && <span className="text-xs text-fg-faint">{t("hint")}</span>
        )}
      </div>
      {on && v.interim && (
        <p className="line-clamp-2 text-sm italic leading-snug text-fg-faint" aria-hidden>
          {v.interim}…
        </p>
      )}
      {notice && !on && (
        <p
          id={noteId}
          role="status"
          aria-live="polite"
          className={cn("animate-fade-up text-sm", quietNotice ? "text-fg-faint" : "rounded-lg bg-error-soft px-3 py-2 text-fg")}
        >
          {notice}
        </p>
      )}
    </div>
  );
}
