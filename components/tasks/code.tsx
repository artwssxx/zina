"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, CircleX, FlaskConical, Loader2, Play, RotateCcw, Terminal } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Chip, Progress } from "@/components/ui/misc";
import { isPyodideReady, runPythonTests, type CodeRunResult, type CodeTest, type CodeTestDetail } from "@/lib/pyodide";
import { cn } from "@/lib/utils";
import type { TaskModule, TaskViewProps } from "./types";

type Results = { passed: number; total: number; details: CodeTestDetail[] };
type A = { code: string; results?: Results };

const INDENT = "    ";

/** Insert text at the caret keeping native undo when possible. */
function insertText(el: HTMLTextAreaElement, text: string, fallback: (next: string, caret: number) => void) {
  el.focus();
  let ok = false;
  try {
    ok = text ? document.execCommand("insertText", false, text) : document.execCommand("delete");
  } catch {
    ok = false;
  }
  if (!ok) {
    const { selectionStart: s, selectionEnd: e, value } = el;
    fallback(value.slice(0, s) + text + value.slice(e), s + text.length);
  }
}

function callLabel(fn: string, args: string) {
  const a = args.trim();
  const inner = a.startsWith("[") && a.endsWith("]") ? a.slice(1, -1) : a;
  return `${fn}(${inner})`;
}

function Editor({
  code,
  disabled,
  onCode,
  label,
}: {
  code: string;
  disabled?: boolean;
  onCode: (c: string) => void;
  label: string;
}) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const escaped = useRef(false);
  const pendingCaret = useRef<number | null>(null);
  const lines = Math.max(1, code.split("\n").length);

  useEffect(() => {
    if (pendingCaret.current !== null && ta.current) {
      ta.current.selectionStart = ta.current.selectionEnd = pendingCaret.current;
      pendingCaret.current = null;
    }
  });

  const fallback = (next: string, caret: number) => {
    pendingCaret.current = caret;
    onCode(next);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.key === "Escape") {
      escaped.current = true; // the next Tab leaves the editor (keyboard trap escape)
      return;
    }
    if (e.key === "Tab" && !escaped.current && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const { selectionStart: s, selectionEnd: end, value } = el;
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      if (e.shiftKey) {
        // dedent the current line by up to 4 spaces
        const lead = value.slice(lineStart).match(/^ {1,4}/)?.[0].length ?? 0;
        if (!lead) return;
        el.setSelectionRange(lineStart, lineStart + lead);
        insertText(el, "", fallback);
        const caret = Math.max(lineStart, s - lead);
        requestAnimationFrame(() => el.setSelectionRange(caret, Math.max(caret, end - lead)));
        return;
      }
      insertText(el, INDENT, fallback);
      return;
    }
    escaped.current = false;
    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // auto-indent: keep the current indentation, add one level after a colon
      const { selectionStart: s, value } = el;
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      const line = value.slice(lineStart, s);
      const indent = line.match(/^\s*/)?.[0] ?? "";
      const extra = /:\s*$/.test(line) ? INDENT : "";
      e.preventDefault();
      insertText(el, "\n" + indent + extra, fallback);
    }
  };

  return (
    <div className="flex max-h-[28rem] min-h-56 overflow-hidden bg-bg-sunk font-mono text-[13.5px] leading-6">
      <div
        ref={gutter}
        aria-hidden
        className="select-none overflow-hidden border-r border-line bg-bg-soft py-3 pl-3 pr-2.5 text-right tabular-nums text-fg-faint"
      >
        {Array.from({ length: lines }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <textarea
        ref={ta}
        value={code}
        disabled={disabled}
        readOnly={disabled}
        onChange={(e) => onCode(e.target.value)}
        onKeyDown={onKeyDown}
        onScroll={(e) => {
          if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
        }}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        aria-label={label}
        rows={Math.min(18, Math.max(8, lines + 1))}
        className="min-w-0 flex-1 resize-none overflow-auto bg-transparent px-3.5 py-3 text-fg caret-primary [tab-size:4] placeholder:text-fg-faint focus:outline-none disabled:opacity-80"
      />
    </div>
  );
}

function TestTable({ fn, results, stale }: { fn: string; results: CodeRunResult | Results; stale: boolean }) {
  const t = useTranslations("types");
  const all = results.total > 0 && results.passed === results.total;
  const fatal = "fatal" in results ? results.fatal : undefined;
  const stdout = "stdout" in results ? results.stdout : undefined;
  return (
    <div className={cn("rounded-2xl border border-line bg-card p-4 shadow-soft transition-opacity", stale && "opacity-60")}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-bold">
          <FlaskConical className="size-4 text-primary" aria-hidden />
          {t("code.summary", { passed: results.passed, total: results.total })}
        </p>
        {stale ? (
          <Chip tone="neutral">{t("code.stale")}</Chip>
        ) : all ? (
          <Chip tone="accent" className="animate-pop">
            <CircleCheck /> {t("code.allPassed")}
          </Chip>
        ) : null}
      </div>
      <Progress value={results.total ? results.passed / results.total : 0} tone={all ? "accent" : "primary"} className="mb-3" />

      {fatal && (
        <pre className="mb-3 overflow-x-auto whitespace-pre-wrap rounded-xl border border-error/30 bg-error-soft px-3 py-2.5 font-mono text-xs text-fg">
          {fatal}
        </pre>
      )}

      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[30rem] border-separate border-spacing-0 text-left text-xs">
          <thead>
            <tr className="text-fg-faint">
              <th scope="col" className="w-8 pb-2 font-semibold">#</th>
              <th scope="col" className="pb-2 font-semibold">{t("code.call")}</th>
              <th scope="col" className="pb-2 font-semibold">{t("code.expected")}</th>
              <th scope="col" className="pb-2 font-semibold">{t("code.got")}</th>
              <th scope="col" className="w-10 pb-2 text-center font-semibold">
                <span className="sr-only">{t("code.status")}</span>
              </th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {results.details.map((d, i) => (
              <tr key={i} className="align-top">
                <td className="border-t border-line py-2 pr-2 font-sans text-fg-faint tabular-nums">{i + 1}</td>
                <td className="border-t border-line py-2 pr-3 break-all">{callLabel(fn, d.args)}</td>
                <td className="border-t border-line py-2 pr-3 break-all">{d.expected}</td>
                <td className={cn("border-t border-line py-2 pr-3 break-all", !d.ok && "text-error")}>
                  {d.error && !fatal ? <span className="whitespace-pre-wrap">{d.error}</span> : d.got || "—"}
                  {d.stdout && (
                    <span className="mt-1 block whitespace-pre-wrap rounded-md bg-bg-sunk px-1.5 py-1 text-[11px] text-fg-muted">
                      <span className="font-sans font-semibold">{t("code.printed")}: </span>
                      {d.stdout.trimEnd()}
                    </span>
                  )}
                </td>
                <td className="border-t border-line py-2 text-center">
                  {d.ok ? (
                    <CircleCheck className="inline size-4 text-primary" aria-label={t("code.ok")} />
                  ) : (
                    <CircleX className="inline size-4 text-error" aria-label={t("code.fail")} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {stdout && (
        <div className="mt-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-fg-muted">
            <Terminal className="size-3.5" aria-hidden /> {t("code.output")}
          </p>
          <pre className="max-h-32 overflow-auto whitespace-pre-wrap rounded-xl bg-bg-sunk px-3 py-2 font-mono text-xs text-fg-muted">{stdout.trimEnd()}</pre>
        </div>
      )}
    </div>
  );
}

function View({ task, value, onChange, disabled }: TaskViewProps<A>) {
  const t = useTranslations("types");
  const fn = String(task.payload.function_name ?? "solution");
  const starter = String(task.payload.starter_code ?? `def ${fn}():\n    pass\n`);
  const tests: CodeTest[] = Array.isArray(task.payload.tests) ? task.payload.tests : [];
  const code = value?.code ?? starter;
  const codeRef = useRef(code);
  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  const [phase, setPhase] = useState<"idle" | "loading" | "running">("idle");
  const [error, setError] = useState<string | null>(null);
  // last run kept for display even after the code is edited (then it's marked stale and the answer drops it)
  const [lastRun, setLastRun] = useState<CodeRunResult | null>(null);
  const shown: CodeRunResult | Results | null = value?.results ?? lastRun;
  const stale = !value?.results && !!lastRun;

  const setCode = (c: string) => onChange({ code: c }); // editing invalidates old results

  const run = async () => {
    setError(null);
    setPhase(isPyodideReady() ? "running" : "loading");
    try {
      const src = code;
      const pending = runPythonTests(src, fn, tests);
      // the runtime finished loading → switch the label to "running"
      if (!isPyodideReady()) {
        const poll = setInterval(() => {
          if (isPyodideReady()) {
            setPhase("running");
            clearInterval(poll);
          }
        }, 300);
        const stop = () => clearInterval(poll);
        pending.then(stop, stop);
      }
      const r = await pending;
      setLastRun(r);
      // if the learner kept typing while Python was loading, these results belong to older code → show them as stale only
      if (codeRef.current === src) onChange({ code: src, results: { passed: r.passed, total: r.total, details: r.details } });
    } catch (e) {
      const c = (e as { code?: string }).code;
      setError(c === "pyodide_timeout" ? t("code.loadTimeout") : c === "pyodide_load" ? t("code.loadFailed") : t("code.runFailed"));
    } finally {
      setPhase("idle");
    }
  };

  const busy = phase !== "idle";

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-line-strong shadow-soft focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15">
        <div className="flex items-center gap-2 border-b border-line bg-card px-3 py-2">
          <span className="flex gap-1" aria-hidden>
            <span className="size-2.5 rounded-full bg-line-strong" />
            <span className="size-2.5 rounded-full bg-line-strong" />
            <span className="size-2.5 rounded-full bg-line-strong" />
          </span>
          <span className="ml-1 truncate font-mono text-xs font-semibold text-fg-muted">{fn}.py</span>
          <Chip tone="primary" className="ml-auto font-mono">python</Chip>
          {!disabled && code !== starter && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={() => {
                setLastRun(null);
                onChange({ code: starter });
              }}
              aria-label={t("code.reset")}
              title={t("code.reset")}
            >
              <RotateCcw /> <span className="hidden sm:inline">{t("code.reset")}</span>
            </Button>
          )}
        </div>
        <Editor code={code} disabled={disabled} onCode={setCode} label={t("code.editorLabel", { fn })} />
      </div>

      {!disabled && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button onClick={run} disabled={busy || !code.trim() || !tests.length} className="min-w-40">
            {busy ? <Loader2 className="animate-spin" /> : <Play />}
            {phase === "loading" ? t("code.loading") : phase === "running" ? t("code.running") : t("code.run", { n: tests.length })}
          </Button>
          <p className="text-xs text-fg-faint">{phase === "loading" ? t("code.loadingHint") : t("code.keys")}</p>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-error/30 bg-error-soft p-3 text-sm">
          <CircleX className="mt-0.5 size-4 shrink-0 text-error" aria-hidden />
          <p className="flex-1 text-fg">{error}</p>
          <Button size="sm" variant="outline" onClick={run}>
            <RotateCcw /> {t("code.retry")}
          </Button>
        </div>
      )}

      {shown ? (
        <TestTable fn={fn} results={shown} stale={stale} />
      ) : (
        !disabled && (
          <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-fg-muted">{t("code.notRun", { n: tests.length })}</p>
        )
      )}
    </div>
  );
}

const mod: TaskModule<A> = {
  View,
  isComplete: (v) => !!v?.code?.trim() && !!v.results && v.results.total > 0,
};
export default mod;
