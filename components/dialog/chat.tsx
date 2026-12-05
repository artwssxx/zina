"use client";

import { CornerDownLeft, Feather, SendHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { AiErrorNote } from "@/components/ui/misc";
import { VoiceButton } from "@/components/voice/voice-button";
import { cn } from "@/lib/utils";
import { appendSpeech } from "@/lib/voice";

export interface ChatItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** question = Socratic question bubble; conclusion = learner's final conclusion */
  variant?: "default" | "question" | "conclusion";
}

export function ZinaAvatar({ className }: { className?: string }) {
  return (
    <span
      className={cn("grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-card shadow-soft", className)}
      aria-hidden
    >
      <LogoMark className="size-6" />
    </span>
  );
}

function AssistantBubble({ item }: { item: ChatItem }) {
  const t = useTranslations("dialog.chat");
  if (item.variant === "question") {
    return (
      <div className="flex animate-fade-up items-start gap-3">
        <ZinaAvatar className="mt-1 hidden sm:grid" />
        <div className="relative w-full max-w-2xl rounded-2xl rounded-tl-md border border-line bg-card px-5 py-4 pl-14 shadow-soft">
          <span
            aria-hidden
            className="absolute left-4 top-4 grid size-8 place-items-center rounded-full bg-primary text-lg font-extrabold leading-none text-primary-fg"
          >
            ?
          </span>
          <span className="sr-only">{t("zina")}: </span>
          <p className="whitespace-pre-wrap text-lg font-semibold leading-snug text-fg md:text-xl">{item.content}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex animate-fade-up items-start gap-3">
      <ZinaAvatar className="mt-0.5" />
      <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-line bg-card px-4 py-3 shadow-soft md:max-w-[75%]">
        <span className="sr-only">{t("zina")}: </span>
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg">{item.content}</p>
      </div>
    </div>
  );
}

function UserBubble({ item }: { item: ChatItem }) {
  const t = useTranslations("dialog.chat");
  if (item.variant === "conclusion") {
    return (
      <div className="flex animate-fade-up justify-end">
        <div className="max-w-[90%] rounded-2xl rounded-tr-md border-2 border-accent bg-accent-soft px-4 py-3 md:max-w-[75%]">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#7a5600] dark:text-accent">
            <Feather className="size-3.5" /> {t("conclusion")}
          </p>
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg">{item.content}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex animate-fade-up justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-primary-soft px-4 py-3 md:max-w-[75%]">
        <span className="sr-only">{t("you")}: </span>
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg">{item.content}</p>
      </div>
    </div>
  );
}

export function TypingIndicator({ label }: { label?: string }) {
  const t = useTranslations("dialog.chat");
  return (
    <div className="flex animate-fade-up items-center gap-3" role="status" aria-live="polite">
      <ZinaAvatar />
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-line bg-card px-4 py-3.5 shadow-soft">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-2 animate-bounce rounded-full bg-primary/70"
            style={{ animationDelay: `${i * 140}ms`, animationDuration: "1s" }}
          />
        ))}
        <span className="sr-only">{label ?? t("typing")}</span>
      </div>
      {label && <span className="text-sm text-fg-muted">{label}</span>}
    </div>
  );
}

function scrollToEnd() {
  if (typeof window === "undefined") return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  requestAnimationFrame(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  });
}

/** Message list with typing indicator, honest error note and auto-scroll to the newest message. */
export function ChatThread({
  items,
  typing,
  typingLabel,
  error,
  onRetry,
  className,
  autoScroll = true,
}: {
  items: ChatItem[];
  typing?: boolean;
  typingLabel?: string;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
  autoScroll?: boolean;
}) {
  const first = useRef(true);
  const count = items.length;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (autoScroll) scrollToEnd();
  }, [count, typing, error, autoScroll]);

  return (
    <div className={cn("flex flex-col gap-4", className)} aria-live="polite">
      {items.map((m) =>
        m.role === "assistant" ? <AssistantBubble key={m.id} item={m} /> : <UserBubble key={m.id} item={m} />,
      )}
      {typing && <TypingIndicator label={typingLabel} />}
      {error && <AiErrorNote code={error} onRetry={onRetry} />}
    </div>
  );
}

/**
 * Sticky composer: stays above the mobile bottom nav (64px + safe area), Enter sends, Shift+Enter = new line.
 */
export function Composer({
  value,
  onChange,
  onSend,
  disabled,
  placeholder,
  mode = "default",
  title,
  hint,
  sendLabel,
  extra,
  maxLength = 3000,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
  placeholder?: string;
  mode?: "default" | "conclusion";
  title?: React.ReactNode;
  hint?: React.ReactNode;
  sendLabel?: string;
  /** extra controls rendered under the textarea (left side) */
  extra?: React.ReactNode;
  maxLength?: number;
  autoFocus?: boolean;
}) {
  const t = useTranslations("dialog.chat");
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = !disabled && value.trim().length > 0;
  // latest text for voice input (several phrases can arrive before the next render)
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  useEffect(() => {
    if (autoFocus && !disabled && window.matchMedia?.("(min-width: 768px)").matches) ref.current?.focus();
  }, [autoFocus, disabled, mode]);

  const send = () => {
    if (!canSend) return;
    onSend();
  };

  const conclusion = mode === "conclusion";

  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 mt-2 bg-bg/90 px-4 pb-3 pt-3 backdrop-blur md:bottom-0 md:mx-0 md:px-0 md:pb-5">
      <div
        className={cn(
          "rounded-2xl border bg-card p-2 shadow-lift transition-colors",
          conclusion ? "border-2 border-accent" : "border-line-strong focus-within:border-primary",
        )}
      >
        {title && (
          <div
            className={cn(
              "flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2 pb-1 pt-1 text-sm font-bold",
              conclusion ? "text-[#7a5600] dark:text-accent" : "text-fg",
            )}
          >
            {title}
          </div>
        )}
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor="dialog-composer">
            {placeholder}
          </label>
          <textarea
            id="dialog-composer"
            ref={ref}
            rows={1}
            value={value}
            maxLength={maxLength}
            disabled={disabled}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            className="max-h-[200px] min-h-11 flex-1 resize-none bg-transparent px-2.5 py-2.5 text-[15px] leading-relaxed text-fg placeholder:text-fg-faint focus:outline-none disabled:opacity-60"
          />
          <VoiceButton
            variant="icon"
            disabled={disabled}
            onText={(chunk) => {
              const next = appendSpeech(valueRef.current, chunk).slice(0, maxLength);
              valueRef.current = next;
              onChange(next);
            }}
          />
          <Button
            size={sendLabel ? "md" : "icon"}
            variant={conclusion ? "accent" : "primary"}
            onClick={send}
            disabled={!canSend}
            aria-label={sendLabel ?? t("send")}
            className="shrink-0"
          >
            <SendHorizontal />
            {sendLabel && <span className="hidden sm:inline">{sendLabel}</span>}
          </Button>
        </div>
        <div className={cn("flex-wrap items-center justify-between gap-2 px-2 pb-0.5 pt-1", extra || hint ? "flex" : "hidden md:flex")}>
          <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">{extra}</div>
          {hint ?? (
            <span className="hidden items-center gap-1 text-xs text-fg-faint md:inline-flex">
              <CornerDownLeft className="size-3" /> {t("hint")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
