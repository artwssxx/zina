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
    <section className="rounded-2xl border border-line bg-card p-5 shadow-soft md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn("grid size-11 place-items-center rounded-xl", auth.status === "signed_in" ? "bg-primary-soft text-primary" : "bg-bg-sunk text-fg-muted")}>
          {auth.status === "signed_in" ? <Cloud className="size-5" /> : <CloudOff className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">{t("account.title")}</p>
          <p className="truncate text-sm text-fg-muted">
            {auth.status === "signed_in" ? t("account.signedInAs", { email: auth.email ?? "" }) : t("account.guestNote")}
          </p>
          {auth.status === "signed_in" && (
            <p className="text-xs text-fg-faint">
              {t(`account.sync.${auth.sync}`)}
              {auth.lastSync && auth.sync === "synced" ? ` · ${new Date(auth.lastSync).toLocaleTimeString()}` : ""}
            </p>
          )}
        </div>
        {auth.status === "signed_in" ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void syncNow()} loading={auth.sync === "syncing"}>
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
