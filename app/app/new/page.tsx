"use client";

import { ArrowRight, FileText, Landmark, MessageSquareText, ShieldCheck, Languages, Percent, Code2, Upload, X, Hammer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea, Label } from "@/components/ui/input";
import { AiErrorNote, Chip } from "@/components/ui/misc";
import { LangSwitch } from "@/components/lang-switch";
import { createCourse } from "@/lib/build-course";
import { ApiError } from "@/lib/api";
import { SAMPLES, sampleText, type SampleId } from "@/lib/samples";
import { SUBJECT_META } from "@/lib/subjects";
import { useZina } from "@/lib/store";
import { localeNames, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

const SAMPLE_ICON: Record<SampleId, typeof Landmark> = {
  silk_road: Landmark,
  prompting: MessageSquareText,
  sources: ShieldCheck,
  present_perfect: Languages,
  percent: Percent,
  python_loops: Code2,
};

const STAGES = ["read", "subject", "concepts", "tasks"] as const;

function BuildingStairs({ stage }: { stage: number }) {
  const t = useTranslations("newCourse");
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <div className="relative mb-8 flex h-32 items-end gap-2">
        {STAGES.map((s, i) => (
          <div
            key={s}
            className={cn(
              "w-14 rounded-md border-[1.5px] transition-all duration-700",
              i < stage ? "border-fg bg-accent" : i === stage ? "animate-pulse border-fg bg-primary" : "border-line-strong",
            )}
            style={{ height: 28 + i * 28 }}
          />
        ))}
      </div>
      <p className="text-lg font-bold">{t(`stages.${STAGES[Math.min(stage, STAGES.length - 1)]}`)}</p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{t("buildingNote")}</p>
    </div>
  );
}

export default function NewCoursePage() {
  const t = useTranslations("newCourse");
  const tc = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [lang, setLang] = useState("auto");
  const [sampleId, setSampleId] = useState<SampleId | null>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [aiReady, setAiReady] = useState(true);
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((h: { ai_configured: boolean }) => setAiReady(!!h.ai_configured))
      .catch(() => {});
  }, []);

  const existingSample = (id: SampleId) =>
    Object.values(useZina.getState().courses).find((c) => c.sample_id === id && c.locale === locale);

  async function pickFile(f: File | undefined | null) {
    if (!f) return;
    setError(null);
    if (f.size > 10 * 1024 * 1024) return setError("file_too_large");
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (ext === "txt" || ext === "md") {
      setText(await f.text());
      setFile(null);
      setSampleId(null);
    } else if (ext === "pdf") {
      setFile(f);
      setSampleId(null);
    } else setError("bad_request");
  }

  async function build(opts?: { sample?: SampleId }) {
    setError(null);
    const sid = opts?.sample ?? sampleId ?? undefined;
    if (sid) {
      const ex = existingSample(sid);
      if (ex) return router.push(`/app/course/${ex.id}`);
    }
    let body: Parameters<typeof createCourse>[0];
    if (sid) {
      const s = SAMPLES.find((x) => x.id === sid)!;
      const st = sampleText(s, locale);
      body = { text: st.text, sourceLanguage: st.language, locale, sampleId: sid };
    } else if (file) {
      const buf = new Uint8Array(await file.arrayBuffer());
      let bin = "";
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      body = { fileBase64: btoa(bin), fileName: file.name, sourceLanguage: lang, locale };
    } else {
      if (text.trim().length < 80) return setError("material_too_short");
      body = { text, sourceLanguage: lang, locale };
    }
    setBusy(true);
    setStage(0);
    const timers = [setTimeout(() => setStage(1), 2500), setTimeout(() => setStage(2), 6000)];
    try {
      const id = await createCourse(body);
      setStage(3);
      router.push(`/app/course/${id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.code : "generic");
      setBusy(false);
    } finally {
      timers.forEach(clearTimeout);
    }
  }

  if (busy)
    return (
      <div className="mx-auto max-w-2xl">
        <BuildingStairs stage={stage} />
      </div>
    );

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8">
        <h1 className="text-[32px] font-bold leading-[1.05] md:text-5xl">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-fg-muted">{t("subtitle")}</p>
      </div>

      {!aiReady && <AiErrorNote className="mb-6" code="ai_key" />}

      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-bold">{t("samplesTitle")}</h2>
          <span className="text-xs text-fg-faint">{t("samplesNote")}</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLES.map((s, si) => {
            const meta = SUBJECT_META[s.subject];
            const Icon = SAMPLE_ICON[s.id];
            const has = !!existingSample(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => build({ sample: s.id })}
                style={{ ["--tint" as string]: meta.tint, ["--tint-dark" as string]: meta.darkTint, ["--ink" as string]: meta.ink, animationDelay: `${si * 60}ms` }}
                className="step-card group flex items-center gap-3 rounded-xl bg-card p-3.5 text-left animate-fade-up"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-lg border-[1.5px] border-fg bg-[var(--tint)] text-[var(--ink)] dark:bg-[var(--tint-dark)]">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-fg-muted">{tc(`subjects.${s.subject}`)}</span>
                  <span className="block truncate font-bold">{t(`samples.${s.id}`)}</span>
                </span>
                {has ? <Chip tone="primary">{t("open")}</Chip> : <ArrowRight className="size-4 text-fg-faint transition-transform group-hover:translate-x-0.5" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border-[1.5px] border-fg bg-card p-5 shadow-[6px_6px_0_0_var(--step)] md:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{t("ownTitle")}</h2>
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <span>{t("courseLanguage")}</span>
            <LangSwitch compact />
          </div>
        </div>

        {file ? (
          <div className="flex items-center gap-3 rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-4">
            <FileText className="size-8 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{file.name}</p>
              <p className="text-xs text-fg-muted">{(file.size / 1024).toFixed(0)} KB · PDF</p>
            </div>
            <Button variant="ghost" size="icon-sm" aria-label={tc("close")} onClick={() => setFile(null)}>
              <X />
            </Button>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              void pickFile(e.dataTransfer.files?.[0]);
            }}
            className={cn("relative rounded-2xl transition-shadow", drag && "ring-3 ring-primary/30")}
          >
            <Label htmlFor="material" className="sr-only">{t("pasteLabel")}</Label>
            <Textarea
              id="material"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setSampleId(null);
              }}
              rows={10}
              placeholder={t("placeholder")}
              className="min-h-60 bg-bg-soft"
            />
            <div className="pointer-events-none absolute bottom-3 right-4 text-xs tabular-nums text-fg-faint">
              {t("chars", { n: text.length })}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <Label htmlFor="srclang">{t("materialLanguage")}</Label>
            <select
              id="srclang"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="h-11 w-full rounded-xl border border-line-strong bg-card px-3 text-[15px] md:max-w-xs"
            >
              <option value="auto">{t("auto")}</option>
              <option value="Русский">Русский</option>
              <option value="O'zbekcha">O&apos;zbekcha</option>
              <option value="English">English</option>
              <option value="other">{t("otherLang")}</option>
            </select>
          </div>
          <input ref={fileRef} type="file" accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf" className="hidden" onChange={(e) => void pickFile(e.target.files?.[0])} />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload /> {t("upload")}
          </Button>
          <Button size="lg" onClick={() => build()} disabled={!file && text.trim().length < 1}>
            <Hammer /> {t("build")}
          </Button>
        </div>
        <p className="mt-3 text-xs text-fg-faint">{t("languageNote", { lang: localeNames[locale] })}</p>
        {error && <AiErrorNote className="mt-4" code={error} onRetry={error.startsWith("ai") || error === "network" || error === "timeout" ? () => build() : undefined} />}
      </section>
    </div>
  );
}
