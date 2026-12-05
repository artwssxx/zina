"use client";

import { GraduationCap, Presentation } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { StudentPanel } from "@/components/class/student-panel";
import { TeacherPanel } from "@/components/class/teacher-panel";
import { useZina } from "@/lib/store";
import { cn } from "@/lib/utils";

type Tab = "teacher" | "student";

export default function ClassPage() {
  const t = useTranslations("class");
  const role = useZina((s) => s.profile.role);
  const classes = useZina((s) => s.classes);
  const [tab, setTab] = useState<Tab>(() => {
    if (classes.some((c) => c.role === "student") && !classes.some((c) => c.role === "teacher")) return "student";
    if (classes.some((c) => c.role === "teacher")) return "teacher";
    return role === "teacher" ? "teacher" : "student";
  });
  const [joinCode, setJoinCode] = useState<string | undefined>(undefined);

  // invite links: /app/class?join=CODE
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("join");
    if (code) {
      setJoinCode(code);
      setTab("student");
    }
  }, []);

  const tabs: { key: Tab; icon: React.ReactNode }[] = [
    { key: "teacher", icon: <Presentation className="size-4" aria-hidden /> },
    { key: "student", icon: <GraduationCap className="size-4" aria-hidden /> },
  ];

  return (
    <div className="mx-auto max-w-5xl animate-fade-up">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-fg-muted">{t("sub")}</p>

      <div role="tablist" aria-label={t("title")} className="mt-8 inline-flex w-full rounded-2xl border border-line bg-bg-soft p-1 sm:w-auto">
        {tabs.map((x) => (
          <button
            key={x.key}
            id={`tab-${x.key}`}
            role="tab"
            type="button"
            aria-selected={tab === x.key}
            aria-controls={`panel-${x.key}`}
            onClick={() => setTab(x.key)}
            className={cn(
              "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold transition-colors sm:flex-none",
              tab === x.key ? "bg-card text-fg shadow-soft" : "text-fg-muted hover:text-fg",
            )}
          >
            {x.icon}
            {t(`tabs.${x.key}`)}
          </button>
        ))}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6">
        {tab === "teacher" ? <TeacherPanel /> : <StudentPanel initialCode={joinCode} />}
      </div>
    </div>
  );
}
