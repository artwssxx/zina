"use client";

import { GraduationCap, Presentation } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { StudentPanel } from "@/components/class/student-panel";
import { TeacherPanel } from "@/components/class/teacher-panel";
import { PageHead } from "@/components/progress/visuals";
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
    <div className="mx-auto max-w-5xl">
      <PageHead className="animate-fade-up" title={t("title")} sub={t("sub")} />

      <div
        role="tablist"
        aria-label={t("title")}
        className="mt-8 inline-flex w-full animate-fade-up rounded-xl border-[1.5px] border-fg/80 bg-card p-1 sm:w-auto"
        style={{ animationDelay: "60ms" }}
      >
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
              "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg px-5 text-[15px] font-semibold transition-colors sm:flex-none",
              tab === x.key ? "bg-fg text-bg" : "text-fg-muted hover:text-fg",
            )}
          >
            {x.icon}
            {t(`tabs.${x.key}`)}
          </button>
        ))}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6 animate-fade-up" key={tab}>
        {tab === "teacher" ? <TeacherPanel /> : <StudentPanel initialCode={joinCode} />}
      </div>
    </div>
  );
}
