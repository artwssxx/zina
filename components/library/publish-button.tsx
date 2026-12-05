"use client";

import { Check, Globe2, Library, RefreshCw, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Modal } from "@/components/site/modal";
import { Button, buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/misc";
import { errorCode } from "@/lib/class-client";
import { useZina } from "@/lib/store";
import { cn } from "@/lib/utils";
import { getEditKey, publishCourse, unpublishCourse } from "./library-client";

const KNOWN_ERRORS = ["storage_unavailable", "too_large", "rate_limited", "network", "forbidden", "not_found", "no_edit_key"];

/** Publishes a local course to the shared library (or updates / removes it). Place it on the course page. */
export function PublishButton({ courseId, className }: { courseId: string; className?: string }) {
  const t = useTranslations("library.publish");
  const course = useZina((s) => s.courses[courseId]);
  const profileName = useZina((s) => s.profile.name.trim());
  const [open, setOpen] = useState(false);
  const [showName, setShowName] = useState(true);
  const [busy, setBusy] = useState<null | "publish" | "remove">(null);
  const [error, setError] = useState<string | null>(null);
  const [justPublished, setJustPublished] = useState(false);
  const [canEdit, setCanEdit] = useState(false);

  const publishedId = course?.published_id;
  useEffect(() => {
    setCanEdit(!!publishedId && !!getEditKey(publishedId));
  }, [publishedId]);

  if (!course || course.origin === "class") return null;
  if (course.origin === "library") {
    return (
      <Chip tone="info" className={className}>
        <Library aria-hidden /> {t("fromLibrary")}
      </Chip>
    );
  }

  const ready = course.concepts.length > 0 && course.concepts.every((c) => c.status === "ready" && c.tasks.length > 0);
  const published = !!publishedId;

  const run = async (kind: "publish" | "remove") => {
    setBusy(kind);
    setError(null);
    try {
      if (kind === "publish") {
        await publishCourse(courseId, showName && !!profileName);
        setJustPublished(true);
      } else {
        await unpublishCourse(courseId);
        setOpen(false);
      }
    } catch (e) {
      const code = e instanceof Error && e.message === "no_edit_key" ? "no_edit_key" : errorCode(e);
      setError(KNOWN_ERRORS.includes(code) ? code : "generic");
    } finally {
      setBusy(null);
    }
  };

  const close = () => {
    setOpen(false);
    setError(null);
    setJustPublished(false);
  };

  return (
    <>
      <span className={cn("inline-flex flex-col gap-1", className)}>
        <Button
          variant="outline"
          size="md"
          disabled={!published && !ready}
          onClick={() => setOpen(true)}
          title={!published && !ready ? t("notReady") : undefined}
        >
          {published ? <Globe2 aria-hidden className="text-primary" /> : <Upload aria-hidden />}
          {published ? t("published") : t("button")}
        </Button>
        {!published && !ready && <span className="font-mono text-[11px] text-fg-faint">{t("notReady")}</span>}
      </span>

      <Modal
        open={open}
        onClose={close}
        closeLabel={t("close")}
        title={justPublished ? t("doneTitle") : published ? t("manageTitle") : t("title")}
        icon={justPublished ? <Check /> : <Library />}
      >
        {justPublished ? (
          <>
            <p className="leading-relaxed">{t("doneBody")}</p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link href="/app/library" className={cn(buttonVariants({ size: "md" }), "flex-1")}>
                {t("openLibrary")}
              </Link>
              <Button variant="secondary" className="flex-1" onClick={close}>
                {t("close")}
              </Button>
            </div>
          </>
        ) : published ? (
          <>
            <p className="leading-relaxed">{t("manageBody", { title: course.title })}</p>
            {!canEdit && <p className="mt-3 rounded-xl border-[1.5px] border-dashed border-line-strong bg-bg-soft p-3 text-sm">{t("noKey")}</p>}
            {error && <ErrorLine code={error} />}
            <div className="mt-6 flex flex-col gap-2">
              {canEdit && (
                <Button onClick={() => void run("publish")} loading={busy === "publish"} disabled={!!busy || !ready}>
                  <RefreshCw aria-hidden /> {t("update")}
                </Button>
              )}
              <Link href="/app/library" className={buttonVariants({ variant: "secondary", size: "md" })}>
                {t("openLibrary")}
              </Link>
              {canEdit && (
                <Button variant="ghost" className="text-error" onClick={() => void run("remove")} loading={busy === "remove"} disabled={!!busy}>
                  <Trash2 aria-hidden /> {t("remove")}
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="leading-relaxed">{t("body", { title: course.title })}</p>
            <ul className="mt-4 space-y-1.5 text-sm">
              {(["what1", "what2", "what3"] as const).map((k) => (
                <li key={k} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {t(k)}
                </li>
              ))}
            </ul>
            {profileName ? (
              <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-line-strong px-3.5 py-2.5 text-sm text-fg transition-colors hover:border-fg">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={showName}
                  onChange={(e) => setShowName(e.target.checked)}
                />
                {t("showName", { name: profileName })}
              </label>
            ) : (
              <p className="mt-5 text-sm text-fg-faint">{t("anonymous")}</p>
            )}
            {error && <ErrorLine code={error} />}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Button className="flex-1" onClick={() => void run("publish")} loading={busy === "publish"}>
                <Upload aria-hidden /> {t("confirm")}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={close} disabled={!!busy}>
                {t("cancel")}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

function ErrorLine({ code }: { code: string }) {
  const t = useTranslations("library.errors");
  return (
    <p role="alert" className="mt-4 rounded-xl border-[1.5px] border-error bg-error-soft px-3.5 py-2.5 text-sm text-fg">
      {t(code)}
    </p>
  );
}
