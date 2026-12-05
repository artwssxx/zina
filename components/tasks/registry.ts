import type { TaskType } from "@/lib/types";
import type { TaskModule } from "./types";
import short from "./short";
import numeric from "./numeric";
import mcq from "./mcq";
import order from "./order";
import match from "./match";
import code from "./code";
import open from "./open";
import whyChain from "./why-chain";
import argument from "./argument";
import compare from "./compare";
import sourceAnalysis from "./source-analysis";
import whatIf from "./what-if";
import findError from "./find-error";
import explainLevels from "./explain-levels";
import conceptMap from "./concept-map";
import predict from "./predict";
import debate from "./debate";
import promptLab from "./prompt-lab";

export const TASK_MODULES: Record<TaskType, TaskModule> = {
  short,
  numeric,
  mcq,
  order,
  match,
  code,
  open,
  why_chain: whyChain,
  argument,
  compare,
  source_analysis: sourceAnalysis,
  what_if: whatIf,
  find_error: findError,
  explain_levels: explainLevels,
  concept_map: conceptMap,
  predict,
  debate,
  prompt_lab: promptLab,
};
