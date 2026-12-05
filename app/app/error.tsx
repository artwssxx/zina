"use client";

import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { BrokenStairs } from "@/components/progress/visuals";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errors");
  return (
    <div role="alert" className="mx-auto max-w-lg animate-fade-up py-12 text-center">
      <BrokenStairs />
      <h1 className="mt-8 text-3xl text-balance">{t("generic.title")}</h1>
      <p className="mt-3 text-fg-muted">{t("generic.body")}</p>
      <Button size="lg" className="mt-8" onClick={reset}>
        <RefreshCw /> {t("retry")}
      </Button>
    </div>
  );
}
