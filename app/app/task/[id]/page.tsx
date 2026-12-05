"use client";

import { ArrowLeft, ArrowRight, Baby, BrainCircuit, CheckCircle2, CircleDot, ListChecks, MessageCircleQuestion, Search, ThumbsUp, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { AiErrorNote, Chip, EmptyState } from "@/components/ui/misc";
import { StepMeter } from "@/components/stairs";
import { TASK_MODULES } from "@/components/tasks/registry";
import { HintLadder } from "@/components/task/hint-ladder";
import { HonestExit } from "@/components/task/honest-exit";
import { ConfidenceBet } from "@/components/task/confidence-bet";
import { RubricBars } from "@/components/task/rubric-bars";
import { MaterialPanel } from "@/components/task/material-panel";
import { ExplainBack } from "@/components/methods/explain-back";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award, onTaskSolved, progressQuest, statusFor, XP } from "@/lib/game";
import { conceptSteps, findTask, useZina } from "@/lib/store";
import { syncAllClasses } from "@/lib/class-client";
import { isThinking, type CheckResult, type Confidence } from "@/lib/types";
import { cn } from "@/lib/utils";

function calibrationKey(conf: Confidence, correct: boolean) {
  if (conf === 3) return correct ? "sureRight" : "sureWrong";
  if (conf === 1) return correct ? "guessRight" : "guessWrong";
  return correct ? "midRight" : "midWrong";
}

export default function TaskPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const t = useTranslations("task");
  const tt = useTranslations("types");
  const tc = useTranslations("common");
  const tm = useTranslations("methods");
  const th = useTranslations("hints");
  const locale = useLocale();
  const courses = useZina((s) => s.courses);
  const found = useMemo(() => findTask({ courses }, params.id), [courses, params.id]);
  const attempt = useZina((s) => s.attempts[params.id]);
  const update = useZina((s) => s.updateAttempt);
  const notesState = useZina((s) => s.notes);
  const attemptsState = useZina((s) => s.attempts);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [draft, setDraft] = useState<any>(undefined);
  const [confidence, setConfidence] = useState<Confidence | undefined>();
  const [evidence, setEvidence] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [xpGained, setXpGained] = useState(0);
  const [exitOpen, setExitOpen] = useState(false);
  const [pasted, setPasted] = useState(false);
  const [needsOwnWords, setNeedsOwnWords] = useState(false);
  const [draftKey, setDraftKey] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(attempt?.status !== "in_progress" ? attempt?.last_answer : undefined);
    setResult(attempt?.last_result ?? null);
    setConfidence(undefined);
    setEvidence([]);
    setXpGained(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  if (!found)
    return <EmptyState icon={<CircleDot />} title={tc("notFound")} body={tc("notFoundBody")} action={<Button onClick={() => router.push("/app")}>{tc("toToday")}</Button>} />;

  const { course, concept, task } = found;
  const mod = TASK_MODULES[task.type];
  const View = mod.View;
  const solved = !!attempt && attempt.status !== "in_progress";
  const thinking = isThinking(task.type);
  const steps = conceptSteps({ attempts: attemptsState, notes: notesState }, concept);

  // next task: next in concept, else first task of next concept
  const flat = course.concepts.flatMap((c) => c.tasks);
  const idx = flat.findIndex((x) => x.id === task.id);
  const next = flat[idx + 1];

  const priorAi = [
    ...(attempt?.hints_shown ?? []).map((h) => h.text),
    ...(attempt?.last_result?.one_question_to_go_deeper ? [attempt.last_result.one_question_to_go_deeper] : []),
  ];

  function finishSolved(res: CheckResult) {
    const a = useZina.getState().attempts[task.id]!;
    const status = statusFor(a.hints_used, a.walkthrough_used);
    const done = update(task, course.id, { status, score: res.score, rubric_scores: res.rubric_scores });
    const xp = onTaskSolved(course, concept, task, done);
    void Promise.resolve(syncAllClasses()).catch(() => {});
    setXpGained(xp + (res.rubric_scores ? Object.values(res.rubric_scores).filter((v) => v === 2).length * XP.rubricMax : 0));
  }

  async function check() {
    if (!confidence) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await api<CheckResult>("/api/check", {
        task,
        answer: draft,
        concept: conceptCtx(concept),
        material: course.source_text,
        locale,
        priorAi,
        evidence,
      });
      setResult(res);
      if (res.own_words_violation) {
        update(task, course.id, { last_answer: draft, last_result: res });
        return;
      }
      const prev = useZina.getState().attempts[task.id];
      update(task, course.id, {
        last_answer: draft,
        last_result: res,
        confidence,
        fails: res.correct ? prev?.fails ?? 0 : (prev?.fails ?? 0) + 1,
        last_misconception: res.misconception_id ?? prev?.last_misconception ?? null,
        rubric_scores: res.rubric_scores ?? prev?.rubric_scores,
      });
      useZina.getState().addCalibration({ task_id: task.id, concept_id: concept.id, confidence, correct: res.correct, at: new Date().toISOString() });
      const calibrated = (confidence === 3 && res.correct) || (confidence === 1 && !res.correct);
      if (calibrated) progressQuest("honest_bet");
      if (confidence === 1 && !res.correct) award("honest_bet", XP.honestBet);
      if (res.correct) {
        if (pasted && (prev?.fails ?? 0) === 0 && (prev?.hints_used ?? 0) === 0) setNeedsOwnWords(true);
        else finishSolved(res);
      }
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      setBusy(false);
    }
  }

  const complete = mod.isComplete(draft, task);
  const extra = (result?.extra ?? {}) as Record<string, number>;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Link href={`/app/course/${course.id}?concept=${concept.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-fg-muted hover:text-fg">
          <ArrowLeft className="size-4" /> {concept.title}
        </Link>
        <StepMeter steps={steps} size={20} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border-[1.5px] border-fg bg-card p-5 shadow-[6px_6px_0_0_var(--step)] md:p-7">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Chip tone={thinking ? "primary" : "neutral"}>
                {thinking ? <BrainCircuit /> : <ListChecks />} {tt(`names.${task.type}`)}
              </Chip>
              <span className="text-xs font-semibold text-fg-faint">{thinking ? tt("thinking") : tt("warmup")}</span>
              {solved && (
                <Chip tone="accent" className="ml-auto">
                  <CheckCircle2 /> {t(`status.${attempt!.status}`)}
                </Chip>
              )}
            </div>
            <Markdown className="text-[17px] font-semibold leading-relaxed">{task.prompt}</Markdown>
            <div
              key={draftKey}
              className="mt-5"
              onPasteCapture={(e) => {
                const txt = e.clipboardData.getData("text");
                if (txt.length > 120) setPasted(true);
              }}
            >
              <View
                task={task}
                value={draft}
                onChange={(v) => {
                  setDraft(v);
                  if (result && !result.correct) setResult(null);
                }}
                disabled={solved || busy}
                result={result ?? undefined}
                material={course.source_text}
                concept={conceptCtx(concept)}
                locale={locale as "ru" | "uz" | "en"}
              />
            </div>

            {!solved && !needsOwnWords && (
              <div className="mt-6 space-y-4 border-t border-line pt-5">
                <ConfidenceBet value={confidence} onChange={setConfidence} disabled={busy} />
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="lg" onClick={check} loading={busy} disabled={!complete || !confidence}>
                    {t("check")}
                  </Button>
                  {!confidence && complete && <span className="text-sm text-fg-muted">{t("betFirst")}</span>}
                  {mod.evidence && evidence.length > 0 && (
                    <span className="text-sm text-fg-muted">{t("evidenceN", { n: evidence.length })}</span>
                  )}
                </div>
              </div>
            )}
            {err && <AiErrorNote className="mt-4" code={err} onRetry={check} />}
          </section>

          {result && (
            <section ref={resultRef} className={cn("rounded-2xl border-[1.5px] p-5 animate-rise md:p-6", result.correct ? "border-fg bg-accent-soft shadow-[6px_6px_0_0_var(--step)]" : "border-line-strong bg-card")}>
              {result.own_words_violation ? (
                <div className="flex gap-3">
                  <TriangleAlert className="mt-0.5 size-5 shrink-0 text-[#9a5b00] dark:text-accent" />
                  <p>{th("ownWords", { p: extra.overlap ?? 60 })}</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-display text-2xl font-bold">{result.correct ? t("correctTitle") : t("almostTitle")}</p>
                    {result.correct && xpGained > 0 && (
                      <span className="animate-pop rounded-md border-[1.5px] border-fg bg-accent px-3 py-1 font-display text-sm font-bold text-[#2b1f00] shadow-[2px_2px_0_0_var(--step)]">+{xpGained} XP</span>
                    )}
                    {typeof result.total === "number" && (
                      <span className="ml-auto font-display text-3xl font-bold tabular-nums">{result.total}<span className="text-base text-fg-faint">/{result.max}</span></span>
                    )}
                  </div>
                  {!result.correct && <p className="mt-1 text-fg-muted">{t("almostBody")}</p>}
                  {typeof extra.in_place === "number" && !result.correct && <p className="mt-2 font-semibold">{t("inPlace", { n: extra.in_place, total: extra.total })}</p>}
                  {typeof extra.right === "number" && !result.correct && <p className="mt-2 font-semibold">{t("pairsRight", { n: extra.right, total: extra.total })}</p>}
                  {typeof extra.hits === "number" && !result.correct && task.type === "mcq" && task.payload.multiple && (
                    <p className="mt-2 font-semibold">{t("mcqHits", { n: extra.hits, need: extra.need })}</p>
                  )}
                  {result.rubric_scores && <RubricBars scores={result.rubric_scores} className="mt-4" />}
                  {result.strongest_part && (
                    <div className="mt-4 flex gap-2.5 rounded-xl bg-primary-soft px-4 py-3 text-sm">
                      <ThumbsUp className="mt-0.5 size-4 shrink-0 text-primary" />
                      <p><span className="font-bold">{t("strongest")}: </span>{result.strongest_part}</p>
                    </div>
                  )}
                  {result.where_to_look && !result.correct && (
                    <div className="mt-3 flex gap-2.5 rounded-xl bg-bg-soft px-4 py-3 text-sm">
                      <Search className="mt-0.5 size-4 shrink-0 text-fg-muted" />
                      <p><span className="font-bold">{t("whereToLook")}: </span>{result.where_to_look}</p>
                    </div>
                  )}
                  {result.one_question_to_go_deeper && (
                    <div className="mt-3 flex gap-2.5 rounded-xl border border-primary/25 px-4 py-3">
                      <MessageCircleQuestion className="mt-0.5 size-5 shrink-0 text-primary" />
                      <div>
                        <p className="font-mono text-[11px] font-bold uppercase text-primary">{t("goDeeper")}</p>
                        <p className="font-semibold">{result.one_question_to_go_deeper}</p>
                      </div>
                    </div>
                  )}
                  {attempt?.confidence && !result.own_words_violation && (
                    <p className="mt-4 text-sm text-fg-muted">
                      <span className="font-semibold text-fg">{tm("confidence.title")}: </span>
                      {t(`calibration.${calibrationKey(attempt.confidence, result.correct)}`)}
                    </p>
                  )}
                  {needsOwnWords && (
                    <div className="mt-5 rounded-xl border border-accent/50 p-4">
                      <p className="mb-2 font-bold">{t("pastedTitle")}</p>
                      <p className="mb-3 text-sm text-fg-muted">{t("pastedBody")}</p>
                      <ExplainBack
                        concept={concept}
                        material={course.source_text}
                        context={task.prompt}
                        compactMeter
                        onResult={(r) => {
                          if (r.ok) {
                            setNeedsOwnWords(false);
                            finishSolved(result);
                          }
                        }}
                      />
                    </div>
                  )}
                  {solved && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {next ? (
                        <Button onClick={() => router.push(`/app/task/${next.id}`)}>
                          {t("next")} <ArrowRight />
                        </Button>
                      ) : (
                        <Button onClick={() => router.push(`/app/course/${course.id}`)}>
                          {t("backToCourse")} <ArrowRight />
                        </Button>
                      )}
                      <Button variant="outline" onClick={() => router.push(`/app/dialog/newbie/${concept.id}`)}>
                        <Baby /> {t("explainNewbie")}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          <MaterialPanel
            text={course.source_text}
            evidenceMode={!!mod.evidence && !solved}
            selected={evidence}
            onToggle={(s) => setEvidence((ev) => (ev.includes(s) ? ev.filter((x) => x !== s) : [...ev, s].slice(-6)))}
            defaultOpen={!!mod.evidence && task.type !== "predict"}
          />
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <HintLadder course={course} concept={concept} task={task} attempt={attempt} solved={solved} onOpenExit={() => setExitOpen(true)} />
        </aside>
      </div>

      {exitOpen && (
        <HonestExit
          task={task}
          attempt={attempt}
          onClose={() => setExitOpen(false)}
          onReturn={() => {
            update(task, course.id, { walkthrough_used: true, last_answer: undefined });
            setDraft(undefined);
            setResult(null);
            setConfidence(undefined);
            setDraftKey((k) => k + 1);
            setExitOpen(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}
    </div>
  );
}
