"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useZina } from "@/lib/store";
import { PublishButton } from "@/components/library/publish-button";
import type { Course } from "@/lib/types";

export function CourseActions({ course }: { course: Course }) {
  const t = useTranslations("course");
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      <PublishButton courseId={course.id} />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("delete")}
        title={t("delete")}
        onClick={() => {
          if (confirm(t("deleteConfirm"))) {
            useZina.getState().removeCourse(course.id);
            router.push("/app");
          }
        }}
      >
        <Trash2 />
      </Button>
    </div>
  );
}
