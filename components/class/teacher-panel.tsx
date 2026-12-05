"use client";

import { BookPlus, KeyRound, Plus, RefreshCw, Share2, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { prepareForSharing } from "@/components/library/library-client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { classApi, errorCode, removeClassLink, upsertClassLink, type OverviewResponse } from "@/lib/class-client";
import { useZina, type ClassLink } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MONO, PANEL, SubjectIcon } from "@/components/progress/visuals";
import { ClassError, JoinCode, Switch } from "./shared";
import { StuckMap } from "./stuck-map";
import { ClassLeaderboard } from "./leaderboard";

function CreateClass({ onCreated, onCancel }: { onCreated: (code: string) => void; onCancel?: () => void }) {
  const t = useTranslations("class.teacher");
  const profileName = useZina((s) => s.profile.name);
  const [name, setName] = useState("");
  const [teacher, setTeacher] = useState(profileName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await classApi.create(name.trim(), teacher.trim());
      if (!profileName.trim() && teacher.trim()) useZina.getState().setProfile({ name: teacher.trim().slice(0, 40) });
      upsertClassLink({
        code: r.code,
        name: r.meta.name,
        role: "teacher",
        leaderboardOptIn: false,
        teacherKey: r.teacherKey,
        joinedAt: new Date().toISOString(),
      });
      onCreated(r.code);
    } catch (err) {
      setError(errorCode(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border-[1.5px] border-fg bg-card p-5 shadow-[6px_6px_0_0_var(--step)] sm:p-7">
      <h2 className="text-2xl">{t("createTitle")}</h2>
      <p className="mt-1.5 max-w-2xl text-fg-muted">{t("createSub")}</p>
      <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="class-name">{t("className")}</Label>
          <Input id="class-name" value={name} maxLength={80} placeholder={t("classNamePlaceholder")} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="teacher-name">{t("teacherName")}</Label>
          <Input id="teacher-name" value={teacher} maxLength={60} placeholder={t("teacherNamePlaceholder")} onChange={(e) => setTeacher(e.target.value)} />
        </div>
        {error && <ClassError code={error} className="sm:col-span-2" />}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" loading={busy} disabled={!name.trim()}>
            <Plus aria-hidden /> {t("create")}
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel}>
              {t("cancel")}
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

function ShareCourse({ link, sharedIds, onShared }: { link: ClassLink; sharedIds: string[]; onShared: () => void }) {
  const t = useTranslations("class.teacher");
  const courses = useZina((s) => s.courses);
  const order = useZina((s) => s.courseOrder);
  const profileName = useZina((s) => s.profile.name);
  const options = useMemo(
    () =>
      order
        .map((id) => courses[id])
        .filter((c) => c && c.origin !== "class" && c.concepts.some((k) => k.status === "ready" && k.tasks.length > 0)),
    [courses, order],
  );
  const [picked, setPicked] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const share = async (id: string) => {
    const course = useZina.getState().courses[id];
    if (!course || !link.teacherKey) return;
    setBusy(id);
    setError(null);
    try {
      const prepared = prepareForSharing(course, profileName.trim() || undefined);
      if (!prepared) throw Object.assign(new Error("too_large"), { code: "too_large" });
      await classApi.addCourse(link.code, link.teacherKey, prepared);
      useZina.getState().updateCourse(id, (c) => (c.visibility === "private" ? { ...c, visibility: "class" } : c));
      setPicked("");
      onShared();
    } catch (e) {
      setError((e as { code?: string }).code ?? errorCode(e));
    } finally {
      setBusy(null);
    }
  };

  if (!options.length) {
    return (
      <div className="rounded-xl border-[1.5px] border-dashed border-line-strong p-4 text-sm text-fg-muted">
        {t("noLocalCourses")}{" "}
        <Link href="/app/new" className="font-semibold text-primary underline-offset-4 hover:underline">
          {t("createCourse")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Label htmlFor="share-course">{t("pickCourse")}</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          id="share-course"
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-line-strong bg-card px-3 text-[15px] text-fg transition-[border-color,box-shadow] focus:border-fg focus:shadow-[3px_3px_0_0_var(--primary)] focus:outline-none"
        >
          <option value="">{t("pickPlaceholder")}</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
              {sharedIds.includes(c.id) ? ` — ${t("alreadyShared")}` : ""}
            </option>
          ))}
        </select>
        <Button onClick={() => void share(picked)} disabled={!picked || !!busy} loading={!!busy && busy === picked}>
          <Share2 aria-hidden /> {sharedIds.includes(picked) ? t("updateShared") : t("share")}
        </Button>
      </div>
      <p className="mt-2.5 text-xs text-fg-muted">{t("shareNote")}</p>
      {error && <ClassError code={error} className="mt-3" />}
    </div>
  );
}

function TeacherClassView({ link }: { link: ClassLink }) {
  const t = useTranslations("class.teacher");
  const format = useFormatter();
  const localCourses = useZina((s) => s.courses);
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmForget, setConfirmForget] = useState(false);
  const [boardVersion, setBoardVersion] = useState(0);

  const load = useCallback(async () => {
    if (!link.teacherKey) {
      setError("forbidden");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await classApi.overview(link.code, link.teacherKey));
      setBoardVersion((v) => v + 1);
    } catch (e) {
      setError(errorCode(e));
    } finally {
      setLoading(false);
    }
  }, [link.code, link.teacherKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleBoard = async (enabled: boolean) => {
    if (!link.teacherKey || !data) return;
    setBusy("board");
    setActionError(null);
    try {
      const r = await classApi.setLeaderboard(link.code, link.teacherKey, enabled);
      setData({ ...data, meta: r.meta });
      setBoardVersion((v) => v + 1);
    } catch (e) {
      setActionError(errorCode(e));
    } finally {
      setBusy(null);
    }
  };

  const removeCourse = async (id: string) => {
    if (!link.teacherKey) return;
    setBusy(id);
    setActionError(null);
    try {
      await classApi.removeCourse(link.code, link.teacherKey, id);
      await load();
    } catch (e) {
      setActionError(errorCode(e));
    } finally {
      setBusy(null);
    }
  };

  const lastSync = data?.members.reduce<string | null>((m, x) => (!m || x.updated_at > m ? x.updated_at : m), null);

  return (
    <div className="space-y-5">
      <section className="animate-fade-up rounded-2xl border-[1.5px] border-fg bg-card p-5 shadow-[6px_6px_0_0_var(--step)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={cn(MONO, "text-fg-faint")}>{t("classLabel")}</p>
            <h2 className="mt-1.5 truncate text-3xl">{data?.meta.name ?? link.name}</h2>
            {data?.meta.teacher_name && <p className="mt-1 text-sm text-fg-muted">{t("teacherIs", { name: data.meta.teacher_name })}</p>}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border-[1.5px] border-line-strong px-2.5 py-1 font-mono text-xs font-semibold text-fg-muted">
            <Users className="size-3.5" aria-hidden /> {t("members", { n: data?.members.length ?? 0 })}
          </span>
        </div>
        <p className={cn(MONO, "mb-3 mt-7 text-fg-faint")}>{t("codeTitle")}</p>
        <JoinCode code={link.code} />
        <p className="mt-4 text-sm text-fg-muted">{t("codeHint")}</p>
        <p className="mt-4 flex gap-2 rounded-xl border-[1.5px] border-dashed border-line-strong p-3 text-xs text-fg-muted">
          <KeyRound className="size-4 shrink-0 text-fg-faint" aria-hidden />
          {t("keyNote")}
        </p>
      </section>

      {loading && !data && <Skeleton className="h-48" />}
      {error && <ClassError code={error} onRetry={() => void load()} />}

      {data && (
        <>
          <section className={cn(PANEL, "animate-fade-up p-5 sm:p-7")} style={{ animationDelay: "60ms" }}>
            <h3 className="font-display text-xl font-semibold">{t("coursesTitle")}</h3>
            <p className="mt-1.5 text-sm text-fg-muted">{t("coursesSub")}</p>
            {data.courses.length > 0 && (
              <ul className="mt-5 divide-y divide-line overflow-hidden rounded-xl border-[1.5px] border-line-strong">
                {data.courses.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <SubjectIcon subject={c.subject} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{c.title}</p>
                      <p className="font-mono text-[11px] text-fg-muted">
                        {t("conceptsN", { n: c.concepts.length })}
                        {!localCourses[c.id] && <> · {t("notOnThisDevice")}</>}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("removeCourse", { title: c.title })}
                      title={t("removeCourse", { title: c.title })}
                      onClick={() => void removeCourse(c.id)}
                      loading={busy === c.id}
                      disabled={!!busy}
                    >
                      {busy !== c.id && <Trash2 aria-hidden />}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 border-t-[1.5px] border-dashed border-line-strong pt-5">
              <ShareCourse link={link} sharedIds={data.courses.map((c) => c.id)} onShared={() => void load()} />
            </div>
          </section>

          <section className={cn(PANEL, "animate-fade-up p-5 sm:p-7")} style={{ animationDelay: "120ms" }}>
            <Switch
              checked={data.meta.leaderboard_enabled}
              onChange={(v) => void toggleBoard(v)}
              disabled={busy === "board"}
              label={t("boardToggle")}
              desc={t("boardDesc")}
            />
            {actionError && <ClassError code={actionError} className="mt-4" />}
            {data.meta.leaderboard_enabled && (
              <div className="mt-6 border-t-[1.5px] border-line-strong pt-6">
                <ClassLeaderboard code={link.code} memberId="" optedIn version={boardVersion} />
              </div>
            )}
          </section>

          <section className={cn(PANEL, "animate-fade-up p-5 sm:p-7")} style={{ animationDelay: "180ms" }}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold">{t("mapTitle")}</h3>
                <p className="mt-1.5 text-sm text-fg-muted">{t("mapSub")}</p>
                {lastSync && (
                  <p className={cn(MONO, "mt-2 normal-case tracking-normal text-fg-faint")}>
                    {t("lastSync", { when: format.dateTime(new Date(lastSync), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })}
                  </p>
                )}
              </div>
              <Button variant="secondary" size="md" onClick={() => void load()} disabled={loading}>
                <RefreshCw aria-hidden className={cn(loading && "animate-spin")} /> {t("refresh")}
              </Button>
            </div>
            <div className="mt-6">
              {data.courses.length === 0 ? (
                <EmptyState icon={<BookPlus />} title={t("noCourses.title")} body={t("noCourses.body")} />
              ) : (
                <StuckMap data={data} />
              )}
            </div>
          </section>
        </>
      )}

      <div className="pt-2">
        {confirmForget ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border-[1.5px] border-error p-3 text-sm">
            <span className="flex-1">{t("forgetConfirm")}</span>
            <Button variant="danger" size="sm" onClick={() => removeClassLink(link.code, "teacher")}>
              {t("forgetYes")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmForget(false)}>
              {t("cancel")}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" className="text-fg-faint" onClick={() => setConfirmForget(true)}>
            {t("forget")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function TeacherPanel() {
  const t = useTranslations("class.teacher");
  const classes = useZina((s) => s.classes);
  const mine = useMemo(() => classes.filter((c) => c.role === "teacher"), [classes]);
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const current = mine.find((c) => c.code === selected) ?? mine[0];

  if (!mine.length || creating) {
    return (
      <CreateClass
        onCreated={(code) => {
          setSelected(code);
          setCreating(false);
        }}
        onCancel={mine.length ? () => setCreating(false) : undefined}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {mine.length > 1 && (
          <div className="flex flex-wrap gap-1 rounded-xl border-[1.5px] border-line-strong bg-bg-soft p-1">
            {mine.map((c) => (
              <button
                key={c.code}
                type="button"
                aria-pressed={c.code === current.code}
                onClick={() => setSelected(c.code)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors",
                  c.code === current.code ? "bg-fg text-bg" : "text-fg-muted hover:bg-card hover:text-fg",
                )}
              >
                {c.name}
                <span className="font-mono text-xs opacity-70">{c.code}</span>
              </button>
            ))}
          </div>
        )}
        <Button variant="secondary" size="md" onClick={() => setCreating(true)} className={cn(mine.length <= 1 && "ml-auto")}>
          <Plus aria-hidden /> {t("newClass")}
        </Button>
      </div>
      <TeacherClassView key={current.code} link={current} />
      <p className="text-xs text-fg-faint">
        <Link href="/app/settings" className={cn(buttonVariants({ variant: "link" }), "text-xs")}>
          {t("exportHint")}
        </Link>
      </p>
    </div>
  );
}
