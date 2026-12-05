"use client";

import { CloudFog } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { useZina } from "@/lib/store";

/** Exit ticket: "What is still the muddiest?" — goes to the gap map and the teacher's stuck map. */
export function Muddiest({ conceptId }: { conceptId: string }) {
  const t = useTranslations("methods");
  const saved = useZina((s) => s.notes[conceptId]?.muddiest);
  const setNotes = useZina((s) => s.setNotes);
  const [text, setText] = useState(saved ?? "");
  const [ok, setOk] = useState(false);
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-bg-sunk text-fg-muted"><CloudFog className="size-5" /></span>
        <div>
          <p className="font-bold">{t("muddiest.title")}</p>
          <p className="text-sm text-fg-muted">{t("muddiest.body")}</p>
        </div>
      </div>
      <Textarea rows={2} value={text} onChange={(e) => { setText(e.target.value); setOk(false); }} placeholder={t("muddiest.placeholder")} />
      <div className="mt-2 flex items-center gap-3">
        <Button variant="secondary" size="sm" disabled={!text.trim()} onClick={() => { setNotes(conceptId, { muddiest: text.trim() }); setOk(true); }}>
          {t("muddiest.save")}
        </Button>
        {ok && <span className="text-sm text-primary">{t("muddiest.saved")}</span>}
      </div>
    </div>
  );
}
