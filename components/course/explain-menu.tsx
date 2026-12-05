"use client";

import { Baby, Shuffle, BookOpenText, ListOrdered, TriangleAlert, GraduationCap, Network, MapPin, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { AiErrorNote, Skeleton } from "@/components/ui/misc";
import { ExplainBack } from "@/components/methods/explain-back";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { award, progressQuest, XP } from "@/lib/game";
import { useZina } from "@/lib/store";
import { EXPLAIN_MODES, type Concept, type Course, type ExplainMode } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<ExplainMode, typeof Baby> = {
  newbie: Baby,
  analogy: Shuffle,
  story: BookOpenText,
  steps: ListOrdered,
  mistake: TriangleAlert,
  exam: GraduationCap,
  diagram: Network,
  local: MapPin,
};

export function ExplainMenu({ course, concept, defaultOpen = false }: { course: Course; concept: Concept; defaultOpen?: boolean }) {
  const t = useTranslations("explain");
  const locale = useLocale();
  const cache = useZina((s) => s.explainCache);
  const [mode, setMode] = useState<ExplainMode | null>(defaultOpen ? null : null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [doneFor, setDoneFor] = useState<Record<string, boolean>>({});
  const key = mode ? `${concept.id}:${mode}:${locale}` : "";
  const data = mode ? cache[key] : undefined;

  async function load(m: ExplainMode) {
    setMode(m);
    setErr(null);
    const k = `${concept.id}:${m}:${locale}`;
    if (useZina.getState().explainCache[k]) return;
    setBusy(true);
    try {
      const r = await api<{ content: string; check_question: string }>("/api/explain", {
        concept: conceptCtx(concept),
        mode: m,
        material: course.source_text,
        locale,
      });
      useZina.getState().cacheExplain(k, r);
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="mb-3 font-bold">{t("title")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {EXPLAIN_MODES.map((m) => {
          const Icon = ICONS[m];
          return (
            <button
              key={m}
              type="button"
              onClick={() => load(m)}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors",
                mode === m ? "border-primary bg-primary-soft text-primary" : "border-line bg-card hover:bg-bg-soft",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="leading-tight">{t(`modes.${m}`)}</span>
            </button>
          );
        })}
      </div>
      {mode && (
        <div className="mt-4 rounded-2xl border border-line bg-card p-4 shadow-soft animate-fade-up md:p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-fg-faint">{t(`modes.${mode}`)}</span>
            <Button variant="ghost" size="icon-sm" aria-label="close" onClick={() => setMode(null)}>
              <X />
            </Button>
          </div>
          {busy && (
            <div className="space-y-2">
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-10/12" />
              <Skeleton className="h-4 w-8/12" />
              <Skeleton className="h-24" />
            </div>
          )}
          {err && <AiErrorNote code={err} onRetry={() => load(mode)} />}
          {data && (
            <>
              <Markdown>{data.content}</Markdown>
              <div className="mt-5 border-t border-line pt-4">
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-primary">{t("nowYou")}</p>
                <p className="mb-3 font-semibold">{data.check_question}</p>
                {doneFor[key] ? (
                  <p className="text-sm font-semibold text-primary">{t("accepted")}</p>
                ) : (
                  <ExplainBack
                    concept={concept}
                    material={course.source_text}
                    context={data.check_question}
                    priorAi={[data.content]}
                    compactMeter
                    placeholder={t("oneSentence")}
                    onResult={(r, text) => {
                      if (r.ok) {
                        setDoneFor((d) => ({ ...d, [key]: true }));
                        award("explanation_ok", XP.explanationOk);
                        progressQuest("own_words");
                        useZina.getState().setNotes(concept.id, { explain_back: text });
                      }
                    }}
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
