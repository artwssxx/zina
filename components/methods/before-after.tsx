"use client";

import { ArrowRight, Footprints } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AiErrorNote } from "@/components/ui/misc";
import { api, ApiError, conceptCtx } from "@/lib/api";
import { useZina } from "@/lib/store";
import type { Concept } from "@/lib/types";

/** "I used to think… Now I think…" — the first guess next to the learner's latest own-words explanation. */
export function BeforeAfter({ concept }: { concept: Concept }) {
  const t = useTranslations("methods");
  const locale = useLocale();
  const notes = useZina((s) => s.notes[concept.id]);
  const setNotes = useZina((s) => s.setNotes);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ shift: string; still_open: string } | null>(null);
  if (!notes?.first_guess || notes.first_guess === "—" || !notes.explain_back) return null;
  async function reflect() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ shift: string; still_open: string }>("/api/judge", {
        kind: "reflection",
        firstGuess: notes!.first_guess,
        now: notes!.explain_back,
        concept: conceptCtx(concept),
        locale,
      });
      setRes(r);
      setNotes(concept.id, { reflection: r.shift });
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <p className="mb-3 font-bold">{t("beforeAfter.title")}</p>
      <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-xl border border-line bg-bg-soft p-3.5">
          <p className="mb-1 font-mono text-[11px] font-bold uppercase text-fg-faint">{t("beforeAfter.before")}</p>
          <p className="text-sm">{notes.first_guess}</p>
        </div>
        <ArrowRight className="mx-auto hidden size-5 self-center text-accent md:block" />
        <div className="rounded-xl border border-primary/30 bg-primary-soft p-3.5">
          <p className="mb-1 font-mono text-[11px] font-bold uppercase text-primary">{t("beforeAfter.after")}</p>
          <p className="text-sm">{notes.explain_back}</p>
        </div>
      </div>
      {res || notes.reflection ? (
        <div className="mt-3 rounded-xl bg-accent-soft/70 p-3.5 text-sm animate-fade-up">
          <p>{res?.shift ?? notes.reflection}</p>
          {res?.still_open && <p className="mt-1.5 font-semibold">{res.still_open}</p>}
        </div>
      ) : (
        <Button variant="secondary" size="sm" className="mt-3" onClick={reflect} loading={busy}>
          <Footprints /> {t("beforeAfter.reflect")}
        </Button>
      )}
      {err && <AiErrorNote className="mt-3" code={err} onRetry={reflect} />}
    </div>
  );
}
