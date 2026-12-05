"use client";

import { Activity, Check, DoorOpen, Footprints, RotateCcw, Timer } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chip, Progress } from "@/components/ui/misc";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Word-start stems in ru / uz / en. The real meter uses stems generated for each concept in the course language. */
const IDEAS: { key: "crossroads" | "inns" | "markup"; stems: string[] }[] = [
  {
    key: "crossroads",
    stems: [
      "перекрест", "перекрёст", "пересеч", "пересека", "рук", "посредн", "перепрод", "обмен", "узел", "узл", "развилк",
      "crossroad", "cross", "hand", "middlem", "resell", "resale", "exchang", "hub", "junction", "intersect",
      "chorraha", "kesish", "qo'l", "vositachi", "almash", "tugun", "qayta",
    ],
  },
  {
    key: "inns",
    stems: [
      "караван", "отдых", "постоял", "ночлег", "ночев", "напои", "вода", "воду", "новост", "гостин",
      "caravan", "rest", "inn", "inns", "water", "news", "lodg", "shelter",
      "karvon", "dam", "tunash", "tunab", "suv", "yangilik", "mehmonxona",
    ],
  },
  {
    key: "markup",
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

function IdeaMeterDemo() {
  const t = useTranslations("landing.demo");
  const [text, setText] = useState("");
  const covered = useMemo(() => {
    const ws = words(text);
    return new Set(IDEAS.filter((i) => ws.some((w) => i.stems.some((s) => w.startsWith(s)))).map((i) => i.key));
  }, [text]);
  const n = covered.size;
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
          <Activity className="size-5" aria-hidden />
        </span>
        <h3 className="flex-1 text-lg font-bold">{t("meter.title")}</h3>
        <Chip>{t("example")}</Chip>
      </div>
      <p className="mt-4 font-semibold">{t("task")}</p>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("meter.placeholder")}
        aria-label={t("meter.placeholder")}
        className="mt-3 min-h-28"
      />
      <div className="mt-4 flex items-center gap-3">
        <Progress value={n / IDEAS.length} tone="accent" className="h-2.5" />
        <span className="shrink-0 text-sm font-semibold tabular-nums text-fg-muted" aria-live="polite">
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
                "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors duration-300",
                on ? "border-accent/60 bg-accent-soft text-fg" : "border-line bg-bg-soft text-fg-faint",
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full transition-colors",
                  on ? "bg-accent text-[#3d2c00] animate-pop" : "border border-line-strong",
                )}
              >
                {on && <Check className="size-3.5" aria-hidden />}
              </span>
              <span className={cn(on ? "font-semibold" : "blur-[3px] select-none")} aria-hidden={!on}>
                {t(`meter.ideas.${i.key}`)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-fg-muted">{n === IDEAS.length ? t("meter.done") : t("meter.note")}</p>
    </div>
  );
}

const THINK_SECONDS = 8;
const HINT_KINDS = ["socratic", "contrast", "scaffold"] as const;

function HintDemo() {
  const t = useTranslations("landing.demo");
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(THINK_SECONDS);
  const [started, setStarted] = useState(false);
  const [level, setLevel] = useState(0);
  const [exit, setExit] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || started) return;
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
    <div ref={ref} className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
          <Footprints className="size-5" aria-hidden />
        </span>
        <h3 className="flex-1 text-lg font-bold">{t("hints.title")}</h3>
        <Chip>{t("example")}</Chip>
      </div>
      <p className="mt-4 font-semibold">{t("task")}</p>

      <div className="mt-4 flex items-end gap-4">
        <div className="flex items-end gap-1.5" aria-hidden>
          {[1, 2, 3].map((lv) => (
            <div
              key={lv}
              className={cn("w-7 rounded-md transition-all duration-500", lv <= level ? "bg-accent animate-step-in" : "border border-line bg-bg-sunk")}
              style={{ height: 10 + lv * 10 }}
            />
          ))}
        </div>
        <p className="pb-0.5 text-sm text-fg-muted">{t("hints.level", { n: level })}</p>
      </div>

      <ol className="mt-4 space-y-2.5" aria-live="polite">
        {HINT_KINDS.slice(0, level).map((k, i) => (
          <li key={k} className="rounded-xl border border-line bg-bg-soft p-3.5 animate-fade-up">
            <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
              {t("hints.step", { n: i + 1 })} · {t(`hints.kinds.${k}`)}
            </p>
            <p className="mt-1 text-sm leading-relaxed">{t(`hints.h${i + 1}`)}</p>
          </li>
        ))}
      </ol>

      {exit && (
        <div className="mt-3 rounded-xl border border-dashed border-line-strong p-4 animate-fade-up">
          <p className="text-[11px] font-bold uppercase tracking-wide text-fg-faint">{t("hints.exitLabel")}</p>
          <p className="mt-1 font-semibold">{t("hints.exitTask")}</p>
          <ol className="mt-3 space-y-2 text-sm">
            <li className="flex gap-2">
              <span className="font-bold text-primary">1.</span>
              <span>{t("hints.ex1")}</span>
            </li>
            <li className="flex gap-2 opacity-80">
              <span className="font-bold text-primary">2.</span>
              <span>{t("hints.ex2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-primary">3.</span>
              <span className="flex-1 rounded-lg border border-dashed border-line-strong px-2 py-1 text-fg-faint">{t("hints.yourTurn")}</span>
            </li>
          </ol>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        {level < 3 ? (
          <Button
            variant={level === 0 ? "primary" : "secondary"}
            disabled={left > 0}
            onClick={() => {
              setLevel((l) => Math.min(3, l + 1));
            }}
          >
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
          <Button variant="outline" onClick={() => setExit(true)}>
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
  );
}

export function ThinkDemo() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <IdeaMeterDemo />
      <HintDemo />
    </div>
  );
}
