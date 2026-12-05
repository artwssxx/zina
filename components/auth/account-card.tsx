"use client";

import { Cloud, CloudOff, LogOut, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { signOut, syncNow, useAuth } from "@/lib/cloud-sync";
import { cn } from "@/lib/utils";

export function AccountCard() {
  const t = useTranslations("auth");
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  if (auth.status === "off") return null;
  return (
    <section
      className={cn(
        "animate-fade-up rounded-2xl border-[1.5px] bg-card p-5 md:p-6",
        auth.status === "signed_in" ? "border-line-strong" : "border-dashed border-line-strong",
      )}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-display text-lg font-semibold">
            {auth.status === "signed_in" ? <Cloud className="size-5 shrink-0 text-primary" /> : <CloudOff className="size-5 shrink-0 text-fg-faint" />}
            {t("account.title")}
          </p>
          <p className="mt-1 truncate text-sm text-fg-muted">
            {auth.status === "signed_in" ? t("account.signedInAs", { email: auth.email ?? "" }) : t("account.guestNote")}
          </p>
          {auth.status === "signed_in" && (
            <p className="mt-1 font-mono text-[11px] text-fg-faint">
              {t(`account.sync.${auth.sync}`)}
              {auth.lastSync && auth.sync === "synced" ? ` · ${new Date(auth.lastSync).toLocaleTimeString()}` : ""}
            </p>
          )}
        </div>
        {auth.status === "signed_in" ? (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => void syncNow()} loading={auth.sync === "syncing"}>
              <RefreshCw /> {t("account.syncNow")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              loading={busy}
              onClick={async () => {
                setBusy(true);
                await signOut();
                setBusy(false);
              }}
            >
              <LogOut /> {t("account.signOut")}
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>{t("account.loginSubmit")}</Link>
            <Link href="/signup" className={buttonVariants({ size: "sm" })}>{t("account.signupSubmit")}</Link>
          </div>
        )}
      </div>
    </section>
  );
}
