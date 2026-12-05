"use client";

import { ArrowRight, CheckCircle2, LogIn, RefreshCw, ShieldCheck } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MONO, PANEL, SubjectIcon } from "@/components/progress/visuals";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import {
  classApi,
  copyCourseLocally,
  errorCode,
  findLocalCopy,
  isValidCode,
  normalizeCodeInput,
  patchClassLink,
  removeClassLink,
  syncClass,
  upsertClassLink,
  type JoinResponse,
} from "@/lib/class-client";
import { useZina, type ClassLink } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ClassLeaderboard } from "./leaderboard";
import { ClassError, Switch } from "./shared";

function JoinForm({ initialCode, compact }: { initialCode?: string; compact?: boolean }) {
  const t = useTranslations("class.student");
  const profileName = useZina((s) => s.profile.name);
  const [code, setCode] = useState(normalizeCodeInput(initialCode ?? ""));
  const [name, setName] = useState(profileName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(!compact || !!initialCode);
  const needName = !profileName.trim();

  useEffect(() => {
    if (initialCode) {
      setCode(normalizeCodeInput(initialCode));
      setOpen(true);
    }
  }, [initialCode]);

  // after the first class is joined the form collapses into a "join another class" button
  const wasCompact = useRef(compact);
  useEffect(() => {
    if (compact && !wasCompact.current) setOpen(false);
    wasCompact.current = compact;
  }, [compact]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidCode(code)) {
      setError("bad_code");
      return;
    }
    if (needName && !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const info = await classApi.join(code);
      if (needName) useZina.getState().setProfile({ name: name.trim().slice(0, 40) });
      const existing = useZina.getState().classes.find((c) => c.code === info.meta.code && c.role === "student");
      const link: ClassLink = existing ?? {
        code: info.meta.code,
        name: info.meta.name,
        role: "student",
        leaderboardOptIn: false,
        joinedAt: new Date().toISOString(),
      };
      upsertClassLink({ ...link, name: info.meta.name });
      setCode("");
      if (compact) setOpen(false);
    } catch (err) {
      setError(errorCode(err));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <LogIn aria-hidden /> {t("joinAnother")}
      </Button>
    );
  }

  return (
    <section
      className={cn(
        "rounded-2xl bg-card p-5 sm:p-7",
        compact ? "border-[1.5px] border-line-strong" : "border-[1.5px] border-fg shadow-[6px_6px_0_0_var(--step)]",
      )}
    >
      <h2 className="text-2xl">{t("joinTitle")}</h2>
      <p className="mt-1.5 text-fg-muted">{t("joinSub")}</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="join-code">{t("code")}</Label>
          <Input
            id="join-code"
            value={code}
            onChange={(e) => setCode(normalizeCodeInput(e.target.value))}
            placeholder="ABC234"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            className="h-14 max-w-xs font-mono text-2xl font-bold uppercase tracking-[0.3em]"
            aria-describedby="join-code-hint"
          />
          <p id="join-code-hint" className="mt-1.5 text-sm text-fg-faint">
            {t("codeHint")}
          </p>
        </div>
        {needName && (
          <div>
            <Label htmlFor="join-name">{t("yourName")}</Label>
            <Input id="join-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={t("yourNamePlaceholder")} className="max-w-sm" />
            <p className="mt-1.5 text-sm text-fg-faint">{t("nameHint")}</p>
          </div>
        )}
        {error && <ClassError code={error} />}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={busy} disabled={code.length !== 6 || (needName && !name.trim())}>
            <LogIn aria-hidden /> {t("join")}
          </Button>
          {compact && (
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

function StudentClassCard({ link }: { link: ClassLink }) {
  const t = useTranslations("class.student");
  const format = useFormatter();
  const router = useRouter();
  const memberId = useZina((s) => s.profile.id);
  const courses = useZina((s) => s.courses);
  const [info, setInfo] = useState<JoinResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [boardVersion, setBoardVersion] = useState(0);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const started = useRef(false);

  const sync = useCallback(
    async (l: ClassLink) => {
      setSyncing(true);
      setError(null);
      try {
        const data = await syncClass(l);
        setInfo(data);
        setSyncedAt(new Date());
        setBoardVersion((v) => v + 1);
        if (data.meta.name !== l.name) patchClassLink(l.code, "student", { name: data.meta.name });
      } catch (e) {
        setError(errorCode(e));
      } finally {
        setSyncing(false);
      }
    },
    [],
  );

  // auto-sync once per visit
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void sync(link);
  }, [link, sync]);

  const start = async (courseId: string) => {
    setStarting(courseId);
    setStartError(null);
    try {
      const course = await classApi.course(link.code, courseId);
      const id = copyCourseLocally(course, "class");
      router.push(`/app/course/${id}`);
    } catch (e) {
      setStartError(errorCode(e));
      setStarting(null);
    }
  };

  const setOptIn = (v: boolean) => {
    patchClassLink(link.code, "student", { leaderboardOptIn: v });
    void sync({ ...link, leaderboardOptIn: v });
  };

  return (
    <section className={cn(PANEL, "p-5 sm:p-7")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-2xl">{info?.meta.name ?? link.name}</h2>
          {info?.meta.teacher_name && <p className="mt-1 text-sm text-fg-muted">{t("teacherIs", { name: info.meta.teacher_name })}</p>}
        </div>
        <span className="rounded-md border-[1.5px] border-fg bg-accent px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-[#2b1f00]">
          {link.code}
        </span>
      </div>

      {error && <ClassError code={error} onRetry={() => void sync(link)} className="mt-5" />}

      <div className="mt-6">
        <p className={cn(MONO, "text-fg-faint")}>{t("coursesTitle")}</p>
        {!info && !error ? (
          <Skeleton className="mt-3 h-16" />
        ) : info && info.courses.length === 0 ? (
          <p className="mt-2 text-sm text-fg-muted">{t("noCourses")}</p>
        ) : info ? (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border-[1.5px] border-line-strong">
            {info.courses.map((c) => {
              const local = findLocalCopy(courses, c);
              return (
                <li key={c.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <SubjectIcon subject={c.subject} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{c.title}</p>
                      <p className="font-mono text-[11px] text-fg-muted">{t("courseMeta", { concepts: c.concepts, tasks: c.tasks })}</p>
                    </div>
                  </div>
                  {local ? (
                    <Button variant="secondary" onClick={() => router.push(`/app/course/${local}`)}>
                      {t("continue")} <ArrowRight aria-hidden />
                    </Button>
                  ) : (
                    <Button onClick={() => void start(c.id)} loading={starting === c.id} disabled={!!starting}>
                      {t("start")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
        {startError && <ClassError code={startError} className="mt-3" />}
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-xl border-[1.5px] border-dashed border-line-strong bg-bg-soft p-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-2 text-sm">
          {syncedAt && !syncing ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          ) : (
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-fg-faint" aria-hidden />
          )}
          <p className="text-fg-muted" aria-live="polite">
            {syncing
              ? t("syncing")
              : syncedAt
                ? t("syncedAt", { time: format.dateTime(syncedAt, { hour: "2-digit", minute: "2-digit" }) })
                : t("syncNote")}
            <span className="mt-0.5 block text-xs text-fg-faint">{t("privacy")}</span>
          </p>
        </div>
        <Button variant="secondary" onClick={() => void sync(link)} disabled={syncing}>
          <RefreshCw aria-hidden className={cn(syncing && "animate-spin")} /> {t("sync")}
        </Button>
      </div>

      {info?.meta.leaderboard_enabled && (
        <div className="mt-6 space-y-4 border-t-[1.5px] border-line-strong pt-6">
          <Switch checked={link.leaderboardOptIn} onChange={setOptIn} disabled={syncing} label={t("optIn")} desc={t("optInDesc")} />
          <ClassLeaderboard code={link.code} memberId={memberId} optedIn={link.leaderboardOptIn} version={boardVersion} />
        </div>
      )}

      <div className="mt-6 border-t border-line pt-4">
        {confirmLeave ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="flex-1">{t("leaveConfirm")}</span>
            <Button variant="danger" size="sm" onClick={() => removeClassLink(link.code, "student")}>
              {t("leaveYes")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmLeave(false)}>
              {t("cancel")}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" className="text-fg-faint" onClick={() => setConfirmLeave(true)}>
            {t("leave")}
          </Button>
        )}
      </div>
    </section>
  );
}

export function StudentPanel({ initialCode }: { initialCode?: string }) {
  const classes = useZina((s) => s.classes);
  const mine = useMemo(() => classes.filter((c) => c.role === "student"), [classes]);
  return (
    <div className="space-y-5">
      {mine.map((l) => (
        <StudentClassCard key={l.code} link={l} />
      ))}
      <JoinForm initialCode={initialCode} compact={mine.length > 0} />
    </div>
  );
}
