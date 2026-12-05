"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import type { TaskModule, TaskViewProps } from "./types";

type A = { text: string };

function View({ value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  return (
    <Input
      autoFocus
      value={value?.text ?? ""}
      disabled={disabled}
      placeholder={t("short.placeholder")}
      onChange={(e) => onChange({ text: e.target.value })}
      className="h-12 text-base"
    />
  );
}

const mod: TaskModule<A> = { View, isComplete: (v) => !!v?.text?.trim() };
export default mod;
