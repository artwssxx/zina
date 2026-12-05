"use client";

import { Lightbulb } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { useZina } from "@/lib/store";
import { award, XP } from "@/lib/game";
import type { Concept } from "@/lib/types";

/** Pre-test ("first guess"): guess BEFORE reading. Any guess is fine — it primes curiosity and makes later learning stick. */
export function FirstGuess({ concept, onDone }: { concept: Concept; onDone: () => void }) {
  const t = useTranslations("methods");
  const [text, setText] = useState("");
  const setNotes = useZina((s) => s.setNotes);
  return (
    <div className="rounded-xl border-[1.5px] border-fg bg-accent-soft p-5 shadow-[4px_4px_0_0_var(--step)] animate-rise">
      <div className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#7a5600] dark:text-accent">
        <Lightbulb className="size-4" /> {t("firstGuess.badge")}
      </div>
      <p className="text-lg font-bold leading-snug">{concept.hook_question}</p>
      <p className="mt-1 text-sm text-fg-muted">{t("firstGuess.body")}</p>
      <Textarea className="mt-3 bg-card" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("firstGuess.placeholder")} />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          disabled={text.trim().length < 3}
          onClick={() => {
            setNotes(concept.id, { first_guess: text.trim(), first_guess_at: new Date().toISOString() });
            award("first_guess", XP.firstGuess);
            onDone();
          }}
        >
          {t("firstGuess.save")}
        </Button>
        <Button variant="ghost" onClick={() => {
          setNotes(concept.id, { first_guess: "—", first_guess_at: new Date().toISOString() });
          onDone();
        }}>
          {t("firstGuess.skip")}
        </Button>
      </div>
    </div>
  );
}
