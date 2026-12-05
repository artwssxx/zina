"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AiErrorNote } from "@/components/ui/misc";
import { api, ApiError } from "@/lib/api";
import { useZina } from "@/lib/store";
import { localeNames, type Locale } from "@/i18n/config";
import type { Concept, Course } from "@/lib/types";

/** Course content is generated in the UI language; when the UI language changes, offer "Translate course". */
export function TranslateBanner({ course }: { course: Course }) {
  const t = useTranslations("course");
  const locale = useLocale() as Locale;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(0);

  async function run() {
    setBusy(true);
    setErr(null);
    setDone(0);
    try {
      const out: Concept[] = [];
      for (const c of course.concepts) {
        const r = await api<{ concept: Concept }>("/api/translate", { concept: c, locale });
        out.push(r.concept);
        setDone((d) => d + 1);
      }
      const head = await api<{ title: string; summary: string }>("/api/translate", { head: { title: course.title, summary: course.summary }, locale });
      useZina.getState().updateCourse(course.id, (c) => ({ ...c, ...head, concepts: out, locale }));
    } catch (e) {
      setErr(e instanceof ApiError ? e.code : "generic");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 rounded-2xl border border-info/30 bg-info-soft p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Languages className="size-5 text-info" />
        <p className="flex-1 text-sm">
          {t("translateBody", { from: localeNames[course.locale], to: localeNames[locale] })}
        </p>
        <Button size="sm" onClick={run} loading={busy}>
          {busy ? t("translating", { done, total: course.concepts.length }) : t("translate")}
        </Button>
      </div>
      {err && <AiErrorNote className="mt-3" code={err} onRetry={run} />}
    </div>
  );
}
