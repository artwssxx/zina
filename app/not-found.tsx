import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BrokenStairs } from "@/components/progress/visuals";
import { buttonVariants } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-md animate-fade-up text-center">
        <BrokenStairs />
        <p className="mt-7 font-mono text-xs font-medium uppercase tracking-[0.08em] text-fg-faint">404</p>
        <h1 className="mt-2 text-3xl text-balance sm:text-4xl">{t("notFound")}</h1>
        <p className="mt-3 text-fg-muted">{t("pageMissing")}</p>
        <Link href="/app" className={buttonVariants({ size: "lg", className: "mt-8" })}>
          {t("toToday")}
        </Link>
      </div>
    </main>
  );
}
