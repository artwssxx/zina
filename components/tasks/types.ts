import type { CheckResult, Locale, Task } from "@/lib/types";

/**
 * Contract for every task-type component (one file per type in components/tasks/).
 * The component is CONTROLLED: it renders the input UI for the answer and reports the draft via onChange.
 * The task page owns the "Check" button, confidence bet, hints ladder and the result card.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface TaskViewProps<A = any> {
  task: Task;
  value: A | undefined;
  onChange: (v: A) => void;
  /** true after the task is solved — render read-only */
  disabled?: boolean;
  /** last check result (e.g. extra.in_place for order) */
  result?: CheckResult;
  /** full course material (for evidence picking / reading) */
  material: string;
  /** concept context for components that call AI themselves (debate, prompt_lab) */
  concept: { title: string; explanation: string; key_points: { id: string; text: string }[]; misconceptions: { id: string; text: string }[] };
  locale: Locale;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface TaskModule<A = any> {
  View: React.ComponentType<TaskViewProps<A>>;
  /** Is the draft complete enough to enable "Check"? */
  isComplete: (v: A | undefined, task: Task) => boolean;
  /** Supports highlighting evidence sentences in the material panel ("Find it in the text") */
  evidence?: boolean;
}
