"use client";

import {
  CircleHelp, Crosshair, ListTree, Shuffle, ShieldX, ArrowLeftRight, Eye, FlipHorizontal2, PenLine, Quote, BookCopy, type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { HintKind } from "@/lib/types";
import { cn } from "@/lib/utils";

export const HINT_ICONS: Record<HintKind, LucideIcon> = {
  socratic: CircleHelp,
  focus: Crosshair,
  decompose: ListTree,
  analogy: Shuffle,
  counterexample: ShieldX,
  contrast: ArrowLeftRight,
  perspective: Eye,
  misconception_mirror: FlipHorizontal2,
  scaffold: PenLine,
  source_pointer: Quote,
  similar_example: BookCopy,
};

export function HintKindLabel({ kind, className }: { kind: HintKind; className?: string }) {
  const t = useTranslations("hints");
  const Icon = HINT_ICONS[kind] ?? CircleHelp;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border-[1.5px] border-primary/40 bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary", className)}>
      <Icon className="size-3.5" />
      {t(`kinds.${kind}`)}
    </span>
  );
}
