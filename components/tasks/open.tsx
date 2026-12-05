"use client";

import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import { splitSentences } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type A = { text: string };

function View({ value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const n = value?.text ? splitSentences(value.text).length : 0;
  return (
    <div>
      <Textarea
        value={value?.text ?? ""}
        disabled={disabled}
        rows={6}
        placeholder={t("open.placeholder")}
        onChange={(e) => onChange({ text: e.target.value })}
      />
      <p className="mt-1.5 text-xs text-fg-faint">{t("open.counter", { n })}</p>
    </div>
  );
}

const mod: TaskModule<A> = { View, isComplete: (v) => (v?.text?.trim().length ?? 0) > 40, evidence: true };
export default mod;
