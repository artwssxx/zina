"use client";

import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/input";
import type { TaskModule, TaskViewProps } from "./types";

type A = { text: string };

/** Temporary generic view for types whose dedicated component isn't ready yet. */
function View({ value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  return <Textarea rows={6} disabled={disabled} value={value?.text ?? ""} placeholder={t("open.placeholder")} onChange={(e) => onChange({ text: e.target.value })} />;
}

const mod: TaskModule<A> = { View, isComplete: (v) => (v?.text?.trim().length ?? 0) > 20 };
export default mod;
