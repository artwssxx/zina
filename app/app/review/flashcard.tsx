"use client";

import { ArrowRight, Check, CircleDashed, EyeOff, Languages, RotateCcw, Sparkles, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/misc";
import { Label, Textarea } from "@/components/ui/input";
import { Markdown } from "@/components/markdown";
import { BoxStairs, SubjectIcon, useDayLabel } from "@/components/progress/visuals";
import { coveredPoints, wordPairs, type ReviewItem } from "@/components/progress/compute";
import { useZina } from "@/lib/store";
import { isDue, onReview, XP } from "@/lib/game";
import { cn } from "@/lib/utils";

export type Grade = "yes" | "partly" | "no";

export interface CardResult {
  conceptId: string;
  grade: Grade;
  counted: boolean;
  fromBox: number;
  toBox: number;
  dueAt?: string;
}

/** Flip-in keyframes local to the review screen (globals.css is shared and off-limits). */
const FLIP_CSS = `@keyframes zina-flip-in{from{transform:perspective(1000px) rotateY(-80deg);opacity:.2}to{transform:none;opacity:1}}.zina-flip{animation:zina-flip-in 420ms cubic-bezier(.2,.9,.3,1.1) both;transform-origin:center}`;

export function Flashcard({
  item,
  isLast,
  onNext,
}: {
  item: ReviewItem;
  isLast: boolean;
  onNext: (r: CardResult) => void;
}) {
  const t = useTranslations("review");
  const dayLabel = useDayLabel();
  const attempts = useZina((s) => s.attempts);
  const liveMastery = useZina((s) => s.mastery[item.concept.id]);
  const { course, concept } = item;

  const [recall, setRecall] = useState("");
  const [flipped, setFlipped] = useState(false);
  const [result, setResult] = useState<CardResult | null>(null);
  const [openWords, setOpenWords] = useState<Set<number>>(() => new Set());

  const box = result ? result.fromBox : (liveMastery?.leitner_box ?? 1);
  const covered = useMemo(() => (flipped ? coveredPoints(concept, recall) : new Set<string>()), [flipped, concept, recall]);
  const pairs = useMemo(
    () => (course.subject === "language" ? wordPairs(concept, attempts).slice(0, 12) : []),
    [course.subject, concept, attempts],
  );

  const flip = () => setFlipped(true);

  const grade = (g: Grade) => {
    const m = useZina.getState().mastery[concept.id];
    const fromBox = m?.leitner_box ?? 1;
    // Only scheduled (due) concepts move boxes and earn XP; practice never touches the schedule.
    const counted = !!m && isDue(m.due_at);
    if (counted) onReview(concept.id, course.id, g === "yes");
    const after = useZina.getState().mastery[concept.id];
    setResult({
      conceptId: concept.id,
      grade: g,
      counted,
      fromBox,
      toBox: counted ? (after?.leitner_box ?? fromBox) : fromBox,
      dueAt: counted ? after?.due_at : m?.due_at,
    });
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <style>{FLIP_CSS}</style>
      <article
        key={flipped ? "back" : "front"}
        className={cn("overflow-hidden rounded-2xl border border-line bg-card shadow-lift", flipped ? "zina-flip" : "animate-fade-up")}
      >
        <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-6">
          <SubjectIcon subject={course.subject} size="sm" />
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-fg-muted">{course.title}</p>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-fg-muted" title={t("boxHint")}>
            <BoxStairs box={box} />
            {t("box", { n: box })}
          </span>
        </header>

        {!flipped ? (
          <div className="p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wide text-primary">{t("front.kicker")}</p>
            <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">{concept.title}</h2>
            <p className="mt-2 text-fg-muted">{t("front.question", { title: concept.title })}</p>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-dashed border-line-strong bg-bg-soft p-3.5">
              <EyeOff className="size-5 shrink-0 text-fg-faint" />
              <div className="flex-1 space-y-1.5" aria-hidden>
                {Array.from({ length: Math.min(3, Math.max(1, concept.key_points.length)) }).map((_, i) => (
                  <div key={i} className="h-2.5 rounded-full bg-line" style={{ width: `${90 - i * 18}%` }} />
                ))}
              </div>
              <span className="shrink-0 text-xs font-semibold text-fg-muted">
                {t("front.hidden", { n: concept.key_points.length || 1 })}
              </span>
            </div>

            <Label htmlFor="recall" className="mt-6">
              {t("front.label")}
            </Label>
            <Textarea
              id="recall"
              autoFocus
              value={recall}
              onChange={(e) => setRecall(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && recall.trim().length >= 3) flip();
              }}
              placeholder={t("front.placeholder")}
              className="min-h-28"
            />
            <p className="mt-2 text-xs leading-relaxed text-fg-faint">{t("front.why")}</p>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button onClick={flip} disabled={recall.trim().length < 3} className="sm:flex-1">
                <RotateCcw /> {t("front.flip")}
              </Button>
              <Button variant="ghost" onClick={flip}>
                {t("front.blank")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-7">
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight">{concept.title}</h2>

            {recall.trim() ? (
              <figure className="mt-4 rounded-xl border-l-3 border-primary bg-bg-soft p-3.5">
                <figcaption className="text-xs font-bold uppercase tracking-wide text-fg-faint">{t("back.yourRecall")}</figcaption>
                <p className="mt-1 whitespace-pre-wrap text-[15px]">{recall}</p>
              </figure>
            ) : (
              <p className="mt-4 rounded-xl bg-bg-soft p-3.5 text-sm text-fg-muted">{t("back.noRecall")}</p>
            )}

            <p className="mt-6 text-xs font-bold uppercase tracking-wide text-fg-faint">{t("back.keyPoints")}</p>
            {concept.key_points.length ? (
              <ul className="mt-2 space-y-2">
                {concept.key_points.map((kp, i) => {
                  const hit = covered.has(kp.id);
                  return (
                    <li
                      key={kp.id}
                      className={cn(
                        "flex animate-fade-up items-start gap-3 rounded-xl border p-3",
                        hit ? "border-accent/50 bg-accent-soft" : "border-line",
                      )}
                      style={{ animationDelay: `${120 + i * 70}ms` }}
                    >
                      <span
                        className={cn(
                          "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                          hit ? "bg-accent text-[#3d2c00]" : "bg-primary-soft text-primary",
                        )}
                      >
                        {hit ? <Check className="size-3.5" /> : i + 1}
                      </span>
                      <Markdown className="min-w-0 flex-1 text-[15px] [&_p]:m-0">{kp.text}</Markdown>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Markdown className="mt-2 text-[15px]">{concept.explanation}</Markdown>
            )}
            {covered.size > 0 && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-fg-faint">
                <Sparkles className="size-3.5 text-[#9a5b00] dark:text-accent" />
                {t("back.matchNote", { n: covered.size, total: concept.key_points.length })}
              </p>
            )}

            {pairs.length > 0 && (
              <section className="mt-6">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-fg-faint">
                  <Languages className="size-3.5" /> {t("back.words")}
                </p>
                <p className="mt-0.5 text-xs text-fg-faint">{t("back.wordsHint")}</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {pairs.map((p, i) => {
                    const open = openWords.has(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setOpenWords((s) => {
                            const n = new Set(s);
                            if (n.has(i)) n.delete(i);
                            else n.add(i);
                            return n;
                          })
                        }
                        aria-pressed={open}
                        className={cn(
                          "min-h-16 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                          open ? "border-primary/40 bg-primary-soft" : "border-line bg-bg-soft hover:bg-bg-sunk",
                        )}
                      >
                        <span className="block font-semibold">{p.left}</span>
                        <span className={cn("mt-0.5 block", open ? "text-primary" : "text-fg-faint")}>
                          {open ? p.right : "• • •"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {!result ? (
              <section className="mt-7 rounded-xl bg-bg-soft p-4 sm:p-5">
                <p className="font-bold">{t("grade.title")}</p>
                <p className="mt-0.5 text-sm text-fg-muted">{t("grade.honest")}</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <Button onClick={() => grade("yes")}>
                    <Check /> {t("grade.yes")}
                  </Button>
                  <Button variant="secondary" className="bg-card" onClick={() => grade("partly")}>
                    <CircleDashed /> {t("grade.partly")}
                  </Button>
                  <Button variant="outline" onClick={() => grade("no")}>
                    <X /> {t("grade.no")}
                  </Button>
                </div>
                {liveMastery && isDue(liveMastery.due_at) && <p className="mt-3 text-xs leading-relaxed text-fg-faint">{t("grade.effect")}</p>}
              </section>
            ) : (
              <section className="mt-7 animate-pop rounded-xl border border-line bg-bg-soft p-4 sm:p-5" aria-live="polite">
                <div className="flex items-center gap-4">
                  <BoxStairs box={result.toBox} size={30} className="animate-step-in" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">
                      {!result.counted
                        ? t("result.practice")
                        : result.grade === "yes"
                          ? t("result.up", { from: result.fromBox, to: result.toBox })
                          : t("result.reset")}
                    </p>
                    <p className="mt-0.5 text-sm text-fg-muted">
                      {!result.counted
                        ? t("result.practiceNote")
                        : result.dueAt
                          ? t("result.next", { when: dayLabel(result.dueAt) })
                          : null}
                    </p>
                  </div>
                  {result.counted && result.grade === "yes" && (
                    <Chip tone="accent" className="shrink-0 tabular-nums">
                      +{XP.review} XP
                    </Chip>
                  )}
                </div>
                <Button className="mt-4 w-full sm:w-auto" onClick={() => onNext(result)}>
                  {isLast ? t("finish") : t("next")} <ArrowRight />
                </Button>
              </section>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
