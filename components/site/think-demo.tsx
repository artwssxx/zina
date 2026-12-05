"use client";

import { Check, DoorOpen, Lock, RotateCcw, Timer } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/*
 * Four live fragments of Zina for the landing page. Everything runs locally in the browser: no AI calls, nothing
 * is stored or sent. Strings live in landing.methods.*.
 */

function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border-[1.5px] border-fg bg-card p-4 shadow-[4px_4px_0_0_var(--step)] sm:p-5", className)}>{children}</div>
  );
}

function Mono({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("font-mono text-[11px] font-semibold uppercase tracking-wider text-fg-muted", className)}>{children}</p>;
}

function TaskHead() {
  const t = useTranslations("landing.methods");
  return (
    <div>
      <Mono>{t("taskLabel")}</Mono>
      <p className="mt-1.5 font-semibold leading-snug">{t("task")}</p>
    </div>
  );
}

/** Selectable chip used as a radio (≥ 44px tall). */
function RadioChip({
  checked,
  onClick,
  children,
  className,
}: {
  checked: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-2 rounded-lg border-[1.5px] px-2 text-sm font-semibold transition-[background-color,border-color,box-shadow,transform] duration-150 disabled:cursor-default",
        checked
          ? "border-fg bg-primary text-primary-fg shadow-[2px_2px_0_0_var(--step)]"
          : "border-line-strong bg-card text-fg-muted enabled:hover:border-fg/70 enabled:hover:text-fg disabled:opacity-60",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ 01 live idea meter */

/** Word-start stems in ru / uz / en. The real meter uses stems generated for each concept in the course language. */
const IDEAS: { key: "crossroads" | "inns" | "markup"; stems: string[]; redact: number[] }[] = [
  {
    key: "crossroads",
    redact: [34, 18, 26, 14],
    stems: [
      "перекрест", "перекрёст", "пересеч", "пересека", "рук", "посредн", "перепрод", "обмен", "узел", "узл", "развилк",
      "crossroad", "cross", "hand", "middlem", "resell", "resale", "exchang", "hub", "junction", "intersect",
      "chorraha", "kesish", "qo'l", "vositachi", "almash", "tugun", "qayta",
    ],
  },
  {
    key: "inns",
    redact: [26, 30, 20],
    stems: [
      "караван", "отдых", "постоял", "ночлег", "ночев", "напои", "вода", "воду", "новост", "гостин",
      "caravan", "rest", "inn", "inns", "water", "news", "lodg", "shelter",
      "karvon", "dam", "tunash", "tunab", "suv", "yangilik", "mehmonxona",
    ],
  },
  {
    key: "markup",
    redact: [22, 34, 16, 24],
    stems: [
      "цен", "прибыл", "дорож", "налог", "пошлин", "наценк", "доход", "заработ",
      "price", "profit", "tax", "fee", "duties", "duty", "markup", "margin", "income", "earn",
      "narx", "foyda", "soliq", "boj", "daromad", "qimmat", "ustama",
    ],
  },
];

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[ʻʼ’‘`]/g, "'")
    .split(/[^\p{L}']+/u)
    .filter(Boolean);
}

export function IdeaMeterDemo() {
  const t = useTranslations("landing.methods");
  const [text, setText] = useState("");
  const covered = useMemo(() => {
    const ws = words(text);
    return new Set(IDEAS.filter((i) => ws.some((w) => i.stems.some((s) => w.startsWith(s)))).map((i) => i.key));
  }, [text]);
  const n = covered.size;

  return (
    <Frame>
      <TaskHead />
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("meter.placeholder")}
        aria-label={t("meter.placeholder")}
        className="mt-3 min-h-28"
      />
      <div className="mt-4 flex items-center gap-3">
        <div className="flex items-end gap-1" aria-hidden>
          {IDEAS.map((_, i) => (
            <span key={i} className="relative w-6 rounded-[3px] border border-line-strong bg-bg-sunk" style={{ height: 10 + i * 7 }}>
              {i < n && <span className="absolute -inset-px origin-bottom rounded-[3px] border-[1.5px] border-fg bg-accent animate-step-in" />}
            </span>
          ))}
        </div>
        <span className="font-mono text-xs font-semibold text-fg-muted" aria-live="polite">
          {t("meter.count", { n, total: IDEAS.length })}
        </span>
      </div>
      <ul className="mt-4 space-y-2">
        {IDEAS.map((i) => {
          const on = covered.has(i.key);
          return (
            <li
              key={i.key}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-300",
                on ? "border-fg bg-accent-soft" : "border-dashed border-line-strong bg-bg-soft",
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-md",
                  on ? "border-[1.5px] border-fg bg-accent text-[#2b1f00] animate-pop" : "text-fg-faint",
                )}
              >
                {on ? <Check className="size-3.5" aria-hidden /> : <Lock className="size-3.5" aria-hidden />}
              </span>
              {on ? (
                <span className="font-semibold leading-snug animate-fade-up">{t(`meter.ideas.${i.key}`)}</span>
              ) : (
                <>
                  <span className="sr-only">{t("meter.hidden")}</span>
                  <span aria-hidden className="flex flex-1 flex-wrap gap-1.5">
                    {i.redact.map((w, k) => (
                      <span key={k} className="h-2.5 rounded-sm bg-fg/15" style={{ width: `${w}%` }} />
                    ))}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm leading-relaxed text-fg-muted">{n === IDEAS.length ? t("meter.done") : t("meter.note")}</p>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 02 hint ladder + think timer */

const THINK_SECONDS = 8;
const HINT_KINDS = ["socratic", "contrast", "scaffold"] as const;

export function HintDemo() {
  const t = useTranslations("landing.methods");
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(THINK_SECONDS);
  const [started, setStarted] = useState(false);
  const [level, setLevel] = useState(0);
  const [exit, setExit] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || started) return;
    if (!("IntersectionObserver" in window)) {
      setStarted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setStarted(true);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started || left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [started, left]);

  const reset = () => {
    setLevel(0);
    setExit(false);
    setLeft(THINK_SECONDS);
  };

  return (
    <Frame>
      <div ref={ref}>
        <TaskHead />

        <div className="mt-4 flex items-center gap-4">
          <div className="flex items-end gap-1.5" aria-hidden>
            {[1, 2, 3].map((lv) => (
              <span key={lv} className="relative w-6 rounded-[3px] border border-line-strong bg-bg-sunk" style={{ height: 6 + lv * 8 }}>
                {lv <= level && <span className="absolute -inset-px origin-bottom rounded-[3px] border-[1.5px] border-fg bg-accent animate-step-in" />}
              </span>
            ))}
          </div>
          <p className="text-sm text-fg-muted">{t("hints.level", { n: level })}</p>
        </div>

        {level === 0 && (
          <div className="mt-4" aria-hidden>
            <div className="flex items-center justify-between">
              <Mono className="text-[10px]">{t("hints.timer")}</Mono>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-fg-muted">00:0{left}</span>
            </div>
            <div className="mt-1.5 flex gap-1">
              {Array.from({ length: THINK_SECONDS }, (_, i) => (
                <span key={i} className={cn("h-2 flex-1 rounded-[2px] transition-colors duration-500", i < left ? "bg-primary" : "bg-bg-sunk")} />
              ))}
            </div>
          </div>
        )}

        <ol className="mt-4 space-y-2.5 empty:hidden" aria-live="polite">
          {HINT_KINDS.slice(0, level).map((k, i) => (
            <li key={k} className="rounded-lg border border-line-strong bg-bg-soft p-3 animate-fade-up">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-primary">
                {t("hints.step", { n: i + 1 })} · {t(`hints.kinds.${k}`)}
              </p>
              <p className="mt-1 text-sm leading-relaxed">{t(`hints.h${i + 1}`)}</p>
            </li>
          ))}
        </ol>

        {exit && (
          <div className="mt-3 rounded-lg border-[1.5px] border-dashed border-fg/50 p-3.5 animate-fade-up">
            <Mono className="text-[10.5px]">{t("hints.exitLabel")}</Mono>
            <p className="mt-1 font-semibold leading-snug">{t("hints.exitTask")}</p>
            <ol className="mt-3 space-y-2 text-sm">
              <li className="flex gap-2">
                <span className="font-mono font-bold text-primary">1</span>
                <span>{t("hints.ex1")}</span>
              </li>
              <li className="flex gap-2">
                <span className="font-mono font-bold text-primary">2</span>
                <span>{t("hints.ex2")}</span>
              </li>
              <li className="flex gap-2">
                <span className="font-mono font-bold text-primary">3</span>
                <span className="flex-1 rounded-md border border-dashed border-line-strong px-2 py-1 text-fg-muted">{t("hints.yourTurn")}</span>
              </li>
            </ol>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {level < 3 ? (
            <Button variant={level === 0 ? "primary" : "secondary"} disabled={left > 0} onClick={() => setLevel((l) => Math.min(3, l + 1))}>
              {left > 0 ? (
                <>
                  <Timer aria-hidden /> {t("hints.thinkFirst", { s: left })}
                </>
              ) : level === 0 ? (
                t("hints.get")
              ) : (
                t("hints.next")
              )}
            </Button>
          ) : !exit ? (
            <Button variant="secondary" onClick={() => setExit(true)}>
              <DoorOpen aria-hidden /> {t("hints.exit")}
            </Button>
          ) : null}
          {(level > 0 || exit) && (
            <Button variant="ghost" onClick={reset}>
              <RotateCcw aria-hidden /> {t("hints.reset")}
            </Button>
          )}
        </div>
        {level === 3 && !exit && <p className="mt-3 text-sm text-fg-muted">{t("hints.last")}</p>}
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 03 confidence bet + calibration map */

type Quad = "sureRight" | "sureWrong" | "unsureRight" | "unsureWrong";
const QUESTIONS: { key: "q1" | "q2" | "q3"; truth: boolean }[] = [
  { key: "q1", truth: false },
  { key: "q2", truth: false },
  { key: "q3", truth: true },
];
const QUAD_STYLE: Record<Quad, { box: string; ink: string }> = {
  sureRight: { box: "border-primary/35 bg-primary-soft", ink: "text-primary" },
  sureWrong: { box: "border-error/50 bg-error-soft", ink: "text-error" },
  unsureRight: { box: "border-info/35 bg-info-soft", ink: "text-info" },
  unsureWrong: { box: "border-accent/60 bg-accent-soft", ink: "text-[#7a5600] dark:text-accent" },
};

function quadOf(sure: boolean, right: boolean): Quad {
  return sure ? (right ? "sureRight" : "sureWrong") : right ? "unsureRight" : "unsureWrong";
}

export function CalibrationDemo() {
  const t = useTranslations("landing.methods.bet");
  const [qi, setQi] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [bet, setBet] = useState<1 | 2 | 3 | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<{ q: number; quad: Quad }[]>([]);
  const q = QUESTIONS[qi];
  const right = answer === q.truth;
  const last = qi === QUESTIONS.length - 1;

  const check = () => {
    if (answer === null || bet === null) return;
    setChecked(true);
    setResults((r) => [...r, { q: qi, quad: quadOf(bet === 3, answer === q.truth) }]);
  };
  const next = () => {
    if (last) {
      setQi(0);
      setResults([]);
    } else setQi(qi + 1);
    setAnswer(null);
    setBet(null);
    setChecked(false);
  };

  const quad = (k: Quad) => {
    const dots = results.filter((r) => r.quad === k);
    return (
      <div key={k} className={cn("flex min-h-[4.25rem] flex-col rounded-lg border p-2", QUAD_STYLE[k].box)}>
        <span className={cn("text-[11px] font-bold leading-tight", QUAD_STYLE[k].ink)}>{t(`map.${k}`)}</span>
        <span className="mt-auto flex flex-wrap gap-1 pt-1.5">
          {dots.map((d) => (
            <span
              key={d.q}
              className="zs-a grid size-4 place-items-center rounded-full border-[1.5px] border-fg bg-accent font-mono text-[8px] font-bold text-[#2b1f00]"
              style={{ animation: "zs-land 420ms cubic-bezier(.2,.9,.3,1.4) both" }}
            >
              {d.q + 1}
            </span>
          ))}
        </span>
      </div>
    );
  };

  return (
    <Frame>
      <Mono>{t("counter", { n: qi + 1, total: QUESTIONS.length })}</Mono>
      <p className="mt-1.5 font-semibold leading-snug">{t(`questions.${q.key}.text`)}</p>

      <fieldset className="mt-4" disabled={checked}>
        <legend className="mb-2 font-mono text-[11px] uppercase tracking-wider text-fg-muted">{t("answerLabel")}</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("answerLabel")}>
          {[true, false].map((v) => (
            <RadioChip key={String(v)} checked={answer === v} onClick={() => setAnswer(v)}>
              {v ? t("true") : t("false")}
            </RadioChip>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-3" disabled={checked}>
        <legend className="mb-2 font-mono text-[11px] uppercase tracking-wider text-fg-muted">{t("betLabel")}</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("betLabel")}>
          {([1, 2, 3] as const).map((c) => (
            <RadioChip key={c} checked={bet === c} onClick={() => setBet(c)} className="px-1 text-[13px]">
              <span className="flex items-end gap-0.5" aria-hidden>
                {[1, 2, 3].map((k) => (
                  <span key={k} className={cn("w-1 rounded-[1px]", k <= c ? "bg-current" : "bg-current opacity-25")} style={{ height: 3 + k * 3 }} />
                ))}
              </span>
              <span className="truncate">{t(`levels.${c}`)}</span>
            </RadioChip>
          ))}
        </div>
      </fieldset>

      {!checked ? (
        <Button className="mt-4 w-full" disabled={answer === null || bet === null} onClick={check}>
          {t("check")}
        </Button>
      ) : (
        <div
          className={cn("mt-4 rounded-lg border-[1.5px] p-3 animate-fade-up", right ? "border-primary/40 bg-primary-soft" : "border-error/45 bg-error-soft")}
          aria-live="polite"
        >
          <p className="text-sm leading-relaxed">
            <span className="font-bold">{right ? t("right") : t("wrong")}</span> {t("deeper")} <span className="font-semibold">{t(`questions.${q.key}.deeper`)}</span>
          </p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={next}>
            {last ? (
              <>
                <RotateCcw aria-hidden /> {t("again")}
              </>
            ) : (
              t("next")
            )}
          </Button>
        </div>
      )}

      <div className="mt-5 border-t border-line pt-4">
        <Mono className="text-[10.5px]">{t("map.title")}</Mono>
        <div className="mt-2 grid grid-cols-[auto_1fr_1fr] gap-1.5">
          <span />
          <span className="text-center font-mono text-[10px] uppercase tracking-wider text-fg-faint">{t("map.right")}</span>
          <span className="text-center font-mono text-[10px] uppercase tracking-wider text-fg-faint">{t("map.wrong")}</span>
          <span className="rotate-180 self-center font-mono text-[10px] uppercase tracking-wider text-fg-faint [writing-mode:vertical-rl]">{t("map.sure")}</span>
          {quad("sureRight")}
          {quad("sureWrong")}
          <span className="rotate-180 self-center font-mono text-[10px] uppercase tracking-wider text-fg-faint [writing-mode:vertical-rl]">{t("map.unsure")}</span>
          {quad("unsureRight")}
          {quad("unsureWrong")}
        </div>
        {results.length === 0 && <p className="mt-2 text-xs text-fg-faint">{t("map.empty")}</p>}
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 04 steelman meter */

const RESTATEMENTS: { key: "a" | "b" | "c"; score: number }[] = [
  { key: "a", score: 46 },
  { key: "b", score: 92 },
  { key: "c", score: 8 },
];

export function SteelmanDemo() {
  const t = useTranslations("landing.methods.steelman");
  const [pick, setPick] = useState<"a" | "b" | "c" | null>(null);
  const opt = RESTATEMENTS.find((o) => o.key === pick);
  const score = opt?.score ?? 0;
  const filled = Math.round(score / 10);
  const tone = score >= 80 ? "bg-accent" : score >= 40 ? "bg-primary" : "bg-error";
  const signed = score >= 80;

  return (
    <Frame>
      <div className="rounded-lg border-[1.5px] border-dashed border-fg/45 bg-bg-soft p-3.5">
        <Mono className="text-[10.5px]">{t("claimLabel")}</Mono>
        <p className="mt-1 font-display text-lg font-semibold leading-snug tracking-[-0.01em]">{t("claim")}</p>
      </div>

      <p className="mt-4 text-sm font-semibold">{t("pick")}</p>
      <div role="radiogroup" aria-label={t("pick")} className="mt-2 space-y-2">
        {RESTATEMENTS.map((o, i) => {
          const on = pick === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPick(o.key)}
              className={cn(
                "flex w-full items-start gap-3 rounded-lg border-[1.5px] p-3 text-left text-sm leading-snug transition-[background-color,border-color,box-shadow] duration-150",
                on ? "border-fg bg-primary-soft shadow-[2px_2px_0_0_var(--step)]" : "border-line-strong bg-card hover:border-fg/70",
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-md font-mono text-xs font-bold",
                  on ? "bg-fg text-bg" : "border border-line-strong text-fg-muted",
                )}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="pt-0.5">{t(`options.${o.key}.text`)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto] items-end gap-4 border-t border-line pt-4">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <Mono className="text-[10.5px]">{t("signature")}</Mono>
            <span className="font-mono text-xs font-semibold tabular-nums text-fg-muted" aria-live="polite">
              {pick ? `${score}/100` : t("choose")}
            </span>
          </div>
          <div className="mt-2 flex h-11 items-end gap-1" aria-hidden>
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className={cn("flex-1 rounded-[2px] transition-colors duration-300", i < filled ? tone : "bg-bg-sunk")}
                style={{ height: `${22 + i * 8.5}%`, transitionDelay: `${i * 35}ms` }}
              />
            ))}
          </div>
        </div>
        <div className="flex w-24 flex-col items-center sm:w-28" aria-hidden>
          <svg viewBox="0 0 110 40" className="h-10 w-full text-fg">
            {signed && (
              <path
                key={pick}
                d="M4 30 C 12 6, 20 38, 30 20 S 44 6, 50 26 S 64 34, 72 14 S 88 30, 106 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                pathLength={1}
                className="zs-a"
                style={{ strokeDasharray: 1, strokeDashoffset: 0, animation: "zs-draw 900ms cubic-bezier(.4,0,.2,1) 250ms both" }}
              />
            )}
          </svg>
          <span className="mt-0.5 h-px w-full bg-fg/50" />
          <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-fg-faint">{signed ? t("signed") : t("signHere")}</span>
        </div>
      </div>
      {opt && (
        <p key={opt.key} className="mt-3 text-sm leading-relaxed animate-fade-up">
          {t(`options.${opt.key}.feedback`)}
        </p>
      )}
    </Frame>
  );
}
