"use client";

import { ArrowRight, BookOpen, Info, Library, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchLibrary, takeLibraryCourse, type LibrarySummary } from "@/components/library/library-client";
import { MONO, PageHead, SubjectIcon } from "@/components/progress/visuals";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { locales, localeShort, type Locale } from "@/i18n/config";
import { errorCode } from "@/lib/class-client";
import { useZina } from "@/lib/store";
import { SUBJECTS, type Subject } from "@/lib/types";
import { cn } from "@/lib/utils";

type Load =
  | { status: "loading" }
  | { status: "error"; code: string }
  | { status: "ready"; courses: LibrarySummary[]; storage: boolean };

const KNOWN_ERRORS = ["network", "rate_limited", "storage_unavailable", "not_found"];

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 items-center gap-1.5 rounded-lg border-[1.5px] px-4 text-sm font-semibold transition-colors",
        on ? "border-fg bg-fg text-bg" : "border-line-strong bg-card text-fg-muted hover:border-fg hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

/** The course as a tiny staircase: one rising step per concept (up to 10). */
function MiniStairs({ n }: { n: number }) {
  const k = Math.max(1, Math.min(10, n));
  return (
    <span className="flex h-6 shrink-0 items-end gap-[2px] border-b-[1.5px] border-fg" aria-hidden>
      {Array.from({ length: k }, (_, i) => (
        <span key={i} className="w-[5px] rounded-t-[1.5px] bg-accent" style={{ height: `${25 + (75 * (i + 1)) / k}%` }} />
      ))}
    </span>
  );
}

export default function LibraryPage() {
  const t = useTranslations("library");
  const ts = useTranslations("common.subjects");
  const format = useFormatter();
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [lang, setLang] = useState<Locale | "all">("all");
  const [taking, setTaking] = useState<string | null>(null);
  const [takeError, setTakeError] = useState<{ id: string; code: string } | null>(null);
  const courses = useZina((s) => s.courses);

  const localByPublished = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of Object.values(courses)) if (c.published_id) m.set(c.published_id, c.id);
    return m;
  }, [courses]);

  const refresh = useCallback(async () => {
    setLoad({ status: "loading" });
    try {
      const r = await fetchLibrary();
      setLoad({ status: "ready", courses: r.courses, storage: r.storage });
    } catch (e) {
      setLoad({ status: "error", code: errorCode(e) });
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const all = load.status === "ready" ? load.courses : [];
  const subjectsPresent = useMemo(() => SUBJECTS.filter((s) => all.some((c) => c.subject === s)), [all]);
  const localesPresent = useMemo(() => locales.filter((l) => all.some((c) => c.locale === l)), [all]);
  const visible = all.filter((c) => (subject === "all" || c.subject === subject) && (lang === "all" || c.locale === lang));

  const take = async (id: string) => {
    setTaking(id);
    setTakeError(null);
    try {
      const localId = await takeLibraryCourse(id);
      router.push(`/app/course/${localId}`);
    } catch (e) {
      const code = errorCode(e);
      setTakeError({ id, code: KNOWN_ERRORS.includes(code) ? code : "generic" });
      setTaking(null);
    }
  };

  return (
    <div>
      <PageHead
        className="animate-fade-up"
        title={t("title")}
        sub={t("sub")}
        actions={
          <Button variant="outline" size="md" onClick={() => void refresh()} disabled={load.status === "loading"}>
            <RefreshCw aria-hidden className={cn(load.status === "loading" && "animate-spin")} /> {t("refresh")}
          </Button>
        }
      />

      {load.status === "ready" && all.length > 0 && (
        <div className="mt-8 animate-fade-up space-y-3" style={{ animationDelay: "60ms" }}>
          {subjectsPresent.length > 1 && (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("filters.subject")}>
              <FilterChip on={subject === "all"} onClick={() => setSubject("all")}>
                {t("filters.allSubjects")}
              </FilterChip>
              {subjectsPresent.map((s) => (
                <FilterChip key={s} on={subject === s} onClick={() => setSubject(s)}>
                  {ts(s)}
                </FilterChip>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("filters.language")}>
            <span className={cn(MONO, "mr-1 text-fg-faint")}>{t("filters.language")}</span>
            <FilterChip on={lang === "all"} onClick={() => setLang("all")}>
              {t("filters.allLanguages")}
            </FilterChip>
            {locales.map((l) => (
              <FilterChip key={l} on={lang === l} onClick={() => setLang(l)}>
                {t(`langs.${l}`)}
                {!localesPresent.includes(l) && <span className="sr-only">{t("filters.none")}</span>}
              </FilterChip>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8">
        {load.status === "loading" && (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-64 rounded-2xl" />
            ))}
          </div>
        )}

        {load.status === "error" && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border-[1.5px] border-error bg-error-soft p-4">
            <p className="flex-1 text-sm">
              <span className="block font-semibold">{t("errors.loadTitle")}</span>
              <span className="text-fg-muted">{t(`errors.${KNOWN_ERRORS.includes(load.code) ? load.code : "generic"}`)}</span>
            </p>
            <Button size="sm" variant="outline" onClick={() => void refresh()}>
              <RefreshCw aria-hidden /> {t("retry")}
            </Button>
          </div>
        )}

        {load.status === "ready" && !load.storage && (
          <div className="mb-6 flex gap-3 rounded-2xl border-[1.5px] border-info/60 bg-info-soft p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
            <p className="text-fg">{t("storageOff")}</p>
          </div>
        )}

        {load.status === "ready" && all.length === 0 && (
          <EmptyState
            icon={<Library />}
            title={t("empty.title")}
            body={t("empty.body")}
            action={
              <Link href="/app/new" className={buttonVariants({ size: "md" })}>
                {t("empty.action")}
              </Link>
            }
          />
        )}

        {load.status === "ready" && all.length > 0 && visible.length === 0 && (
          <EmptyState
            icon={<BookOpen />}
            title={t("noMatch.title")}
            body={t("noMatch.body")}
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSubject("all");
                  setLang("all");
                }}
              >
                {t("noMatch.reset")}
              </Button>
            }
          />
        )}

        {visible.length > 0 && (
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((c, i) => {
              const localId = localByPublished.get(c.id);
              const published = c.published_at ? new Date(c.published_at) : null;
              return (
                <li
                  key={c.id}
                  className="flex animate-fade-up flex-col rounded-2xl border-[1.5px] border-line-strong bg-card p-5 transition-colors hover:border-fg sm:p-6"
                  style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                >
                  <div className="flex items-center gap-2.5">
                    <SubjectIcon subject={c.subject} size="sm" />
                    <p className={cn(MONO, "min-w-0 flex-1 truncate text-fg-muted")}>{ts(c.subject)}</p>
                    <span
                      className="rounded-md border-[1.5px] border-line-strong px-1.5 py-px font-mono text-[11px] font-semibold text-fg-muted"
                      title={t(`langs.${c.locale as Locale}`)}
                    >
                      {localeShort[c.locale as Locale] ?? c.locale.toUpperCase()}
                    </span>
                  </div>
                  <h2 className="mt-4 line-clamp-2 text-lg leading-snug">{c.title}</h2>
                  <p className="mt-1.5 text-xs text-fg-faint">
                    {c.owner_name ? t("card.by", { name: c.owner_name }) : t("card.anonymous")}
                    {published && !Number.isNaN(published.getTime()) && <> · {format.dateTime(published, { day: "numeric", month: "short" })}</>}
                  </p>
                  {c.summary && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-fg-muted">{c.summary}</p>}
                  <div className="mt-5 flex items-end gap-3">
                    <MiniStairs n={c.concepts} />
                    <p className={cn(MONO, "pb-px text-fg-muted")}>
                      {t("card.concepts", { n: c.concepts })} · {t("card.tasks", { n: c.tasks })}
                    </p>
                  </div>
                  <div className="mt-auto pt-6">
                    {takeError?.id === c.id && (
                      <p role="alert" className="mb-3 rounded-xl border-[1.5px] border-error bg-error-soft px-3 py-2 text-sm">
                        {t(`errors.${takeError.code}`)}
                      </p>
                    )}
                    {localId ? (
                      <Link href={`/app/course/${localId}`} className={cn(buttonVariants({ variant: "secondary", size: "md" }), "w-full")}>
                        {t("card.open")} <ArrowRight aria-hidden />
                      </Link>
                    ) : (
                      <Button className="w-full" onClick={() => void take(c.id)} loading={taking === c.id} disabled={!!taking}>
                        {t("card.take")}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {load.status === "ready" && all.length > 0 && (
        <p className="mt-10 border-t-[1.5px] border-dashed border-line-strong pt-5 text-sm text-fg-muted">{t("howToPublish")}</p>
      )}
    </div>
  );
}
