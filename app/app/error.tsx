"use client";

import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errors");
  return (
    <EmptyState
      icon={<RefreshCw />}
      title={t("generic.title")}
      body={t("generic.body")}
      action={<Button onClick={reset}>{t("retry")}</Button>}
    />
  );
}
