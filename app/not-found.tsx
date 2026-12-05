import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/brand/logo";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <LogoMark className="mx-auto size-14" />
        <h1 className="mt-6 text-3xl font-extrabold">{t("notFound")}</h1>
        <p className="mt-2 text-fg-muted">{t("pageMissing")}</p>
        <Link href="/app" className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-5 font-semibold text-primary-fg">
          {t("toToday")}
        </Link>
      </div>
    </main>
  );
}
