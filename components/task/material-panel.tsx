"use client";

import { BookOpen, ChevronDown, Highlighter } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { cn, splitSentences } from "@/lib/utils";

/** Course material; in evidence mode the learner marks the sentences their answer leans on ("Find it in the text"). */
export function MaterialPanel({
  text,
  evidenceMode,
  selected,
  onToggle,
  defaultOpen,
}: {
  text: string;
  evidenceMode: boolean;
  selected: string[];
  onToggle: (s: string) => void;
  defaultOpen?: boolean;
}) {
  const t = useTranslations("task");
  const [open, setOpen] = useState(!!defaultOpen);
  const paragraphs = useMemo(() => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean), [text]);
  return (
    <div className="rounded-xl border-[1.5px] border-line-strong bg-card">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-left">
        <BookOpen className="size-5 text-primary" />
        <span className="flex-1">
          <span className="block font-bold">{t("material")}</span>
          {evidenceMode && <span className="block text-xs text-fg-muted">{t("evidenceHint")}</span>}
        </span>
        {evidenceMode && selected.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-[#7a5600] dark:text-accent">
            <Highlighter className="size-3.5" /> {selected.length}
          </span>
        )}
        <ChevronDown className={cn("size-5 text-fg-faint transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="max-h-[28rem] overflow-y-auto border-t border-line px-4 py-3 text-[15px] leading-relaxed scrollbar-thin">
          {paragraphs.map((p, i) => (
            <p key={i} className="mb-3 whitespace-pre-line">
              {evidenceMode
                ? splitSentences(p).map((s, j) => {
                    const on = selected.includes(s);
                    return (
                      <button
                        key={j}
                        type="button"
                        onClick={() => onToggle(s)}
                        className={cn(
                          "mr-1 inline rounded px-0.5 text-left transition-colors [box-decoration-break:clone]",
                          on ? "bg-accent/45 text-fg" : "hover:bg-accent-soft",
                        )}
                      >
                        {s}
                      </button>
                    );
                  })
                : p}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
