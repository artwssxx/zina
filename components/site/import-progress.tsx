"use client";

import { FileJson, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { applyProgress, parseProgressFile, type ImportError, type ParsedProgress } from "./progress-io";

/** File picker → validation → confirmation → replaces local progress. Strings live in settings.data.import. */
export function ImportProgress({ redirectTo, className }: { redirectTo?: string; className?: string }) {
  const t = useTranslations("settings.data.import");
  const input = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedProgress | null>(null);
  const [error, setError] = useState<ImportError | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File | undefined) => {
    setError(null);
    setParsed(null);
    if (!file) return;
    const r = await parseProgressFile(file);
    if (r.ok) setParsed(r.value);
    else setError(r.error);
    if (input.current) input.current.value = "";
  };

  const confirm = async () => {
    if (!parsed) return;
    setBusy(true);
    const r = await applyProgress(parsed);
    if (!r.ok) {
      setError(r.error);
      setBusy(false);
      return;
    }
    if (redirectTo) location.href = redirectTo;
    else location.reload();
  };

  return (
    <div className={className}>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      {!parsed && (
        <Button variant="outline" onClick={() => input.current?.click()}>
          <Upload aria-hidden /> {t("choose")}
        </Button>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-error-soft px-3.5 py-2.5 text-sm text-fg">
          {t(`errors.${error}`)}
        </p>
      )}
      {parsed && (
        <div className={cn("rounded-xl border border-line bg-bg-soft p-4 animate-fade-up")}>
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
              <FileJson className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-semibold">{t("found", { name: parsed.name || t("noName") })}</p>
              <p className="text-sm text-fg-muted">{t("summary", { courses: parsed.courses, xp: parsed.xp })}</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-fg-muted">{t("warning")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => void confirm()} loading={busy}>
              {t("confirm")}
            </Button>
            <Button variant="ghost" onClick={() => setParsed(null)} disabled={busy}>
              {t("cancel")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
