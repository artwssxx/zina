"use client";

import { Compass, SearchX } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { DebateMode } from "@/components/dialog/debate";
import { NewbieMode } from "@/components/dialog/newbie";
import { PromptLabMode } from "@/components/dialog/prompt-lab";
import { isDialogKind } from "@/components/dialog/session";
import { DialogHeader } from "@/components/dialog/shared";
import { SocraticMode } from "@/components/dialog/socratic";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { findConcept, useZina } from "@/lib/store";
import type { Locale } from "@/lib/types";

function decode(v: string | string[] | undefined): string {
  const s = Array.isArray(v) ? v[0] : (v ?? "");
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export default function DialogPage() {
  const t = useTranslations("dialog");
  const locale = useLocale() as Locale;
  const params = useParams<{ kind: string; conceptId: string }>();
  const kindRaw = decode(params?.kind);
  const conceptId = decode(params?.conceptId);
  const courses = useZina((s) => s.courses);
  const found = useMemo(() => findConcept({ courses }, conceptId), [courses, conceptId]);

  if (!found) {
    return (
      <EmptyState
        className="mx-auto mt-6 max-w-xl"
        icon={<SearchX />}
        title={t("notFound.title")}
        body={t("notFound.body")}
        action={
          <Link href="/app" className={buttonVariants({ variant: "primary" })}>
            {t("notFound.action")}
          </Link>
        }
      />
    );
  }

  const { course, concept } = found;
  const kind = isDialogKind(kindRaw) ? kindRaw : null;
  const props = { course, concept, locale };

  return (
    <div className="space-y-8 md:space-y-10">
      <DialogHeader course={course} concept={concept} kind={kind} />
      {kind === null && (
        <EmptyState icon={<Compass />} title={t("badKind.title")} body={t("badKind.body")} />
      )}
      {kind === "newbie" && <NewbieMode key={`newbie-${concept.id}`} {...props} />}
      {kind === "socratic" && <SocraticMode key={`socratic-${concept.id}`} {...props} />}
      {kind === "debate" && <DebateMode key={`debate-${concept.id}`} {...props} />}
      {kind === "prompt_lab" && <PromptLabMode key={`lab-${concept.id}`} {...props} />}
    </div>
  );
}
