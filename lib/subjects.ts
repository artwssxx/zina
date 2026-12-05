import {
  Code2, Sigma, FlaskConical, Languages, Landmark, BookOpen, Scale, TrendingUp, Brain, Sparkles, Shapes,
  type LucideIcon,
} from "lucide-react";
import type { Subject } from "./types";

export const SUBJECT_META: Record<Subject, { icon: LucideIcon; tint: string; ink: string; darkTint: string }> = {
  programming: { icon: Code2, tint: "#E6F0FA", ink: "#2F6DA8", darkTint: "#16263A" },
  math: { icon: Sigma, tint: "#EEEAFB", ink: "#5B4BB0", darkTint: "#211E36" },
  science: { icon: FlaskConical, tint: "#E2F5EE", ink: "#0E7C66", darkTint: "#12302A" },
  language: { icon: Languages, tint: "#FFF1DD", ink: "#A2620B", darkTint: "#33260F" },
  history: { icon: Landmark, tint: "#F8E9DF", ink: "#9A4F22", darkTint: "#33211A" },
  literature: { icon: BookOpen, tint: "#FBE7EC", ink: "#A33A57", darkTint: "#36181F" },
  social_law: { icon: Scale, tint: "#E8EEF3", ink: "#3D5A73", darkTint: "#1B2630" },
  economics: { icon: TrendingUp, tint: "#E9F6DF", ink: "#4B7A1E", darkTint: "#1D2C14" },
  philosophy_critical_thinking: { icon: Brain, tint: "#F1ECE4", ink: "#6B5A3E", darkTint: "#2A251D" },
  ai_prompting: { icon: Sparkles, tint: "#E0F4F6", ink: "#127A86", darkTint: "#122C30" },
  other: { icon: Shapes, tint: "#EEF1F0", ink: "#4E5E58", darkTint: "#1E2523" },
};
