"use client";

import { HandHeart } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, buttonVariants, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Modal } from "./modal";

/** "Join the beta" — no payment, nothing is stored or sent anywhere. */
export function JoinBetaButton({ variant = "primary", className }: { variant?: ButtonProps["variant"]; className?: string }) {
  const t = useTranslations("pricing");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size="md" className={cn("w-full", className)} onClick={() => setOpen(true)}>
        {t("join")}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("dialog.title")} closeLabel={t("dialog.close")} icon={<HandHeart />}>
        <p className="leading-relaxed">{t("dialog.body")}</p>
        <p className="mt-3 text-sm leading-relaxed text-fg-faint">{t("dialog.note")}</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link href="/app/new" className={cn(buttonVariants({ size: "md" }), "flex-1")} data-autofocus>
            {t("dialog.start")}
          </Link>
          <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>
            {t("dialog.close")}
          </Button>
        </div>
      </Modal>
    </>
  );
}
