"use client";

/**
 * On-demand Python runtime for `type=code` tasks (the ONLY place code runs in the app).
 * Pyodide is loaded from the jsDelivr CDN the first time the learner presses "Run tests" and cached for the session.
 *
 * Timeout guard: Pyodide runs on the main thread, so a JS-side timer cannot stop a running loop. Instead the Python
 * harness installs `sys.settrace` with a deadline: every executed line checks the clock and raises TimeoutError.
 * That stops `while True:` style mistakes. Loading itself is guarded with a JS timeout.
 */

const VERSION = "0.27.7";
const BASE = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`;
const SRC = `${BASE}pyodide.js`;

interface PyCallable {
  (...args: unknown[]): unknown;
  destroy?: () => void;
}

interface Pyodide {
  runPython(code: string): unknown;
  globals: { get(name: string): unknown };
  setStdin?(opts: { error?: boolean }): void;
}

type LoadPyodide = (opts?: { indexURL?: string; fullStdLib?: boolean }) => Promise<Pyodide>;

export interface CodeTest {
  /** JSON array of positional arguments, e.g. "[1, 2]" */
  args: string;
  /** JSON value, e.g. "3" */
  expected: string;
}

export interface CodeTestDetail {
  args: string;
  expected: string;
  got: string;
  ok: boolean;
  error?: string;
  stdout?: string;
}

export interface CodeRunResult {
  passed: number;
  total: number;
  details: CodeTestDetail[];
  /** set when the code itself could not run (syntax error, missing function, top-level exception) */
  fatal?: string;
  stdout?: string;
}

export class PyodideLoadError extends Error {
  code: "pyodide_load" | "pyodide_timeout";
  constructor(code: "pyodide_load" | "pyodide_timeout", message: string) {
    super(message);
    this.code = code;
  }
}

const HARNESS = String.raw`
import json, sys, time, io, math

def __zina_same(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b if isinstance(a, bool) and isinstance(b, bool) else False
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if isinstance(a, float) or isinstance(b, float):
            return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
        return a == b
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(__zina_same(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return set(a.keys()) == set(b.keys()) and all(__zina_same(a[k], b[k]) for k in a)
    return a == b

def __zina_err(e):
    name = type(e).__name__
    msg = str(e)
    return f"{name}: {msg}" if msg else name

def __zina_run(user_code, fn_name, tests_json, time_limit):
    tests = json.loads(tests_json)
    deadline = [0.0]

    def tracer(frame, event, arg):
        if time.monotonic() > deadline[0]:
            raise TimeoutError(f"time limit {time_limit:g}s exceeded (infinite loop?)")
        return tracer

    ns = {"__name__": "__zina__"}
    real_stdout = sys.stdout
    top_out = io.StringIO()
    try:
        sys.stdout = top_out
        deadline[0] = time.monotonic() + time_limit
        sys.settrace(tracer)
        exec(compile(user_code, "<code>", "exec"), ns)
    except BaseException as e:
        sys.settrace(None)
        sys.stdout = real_stdout
        if isinstance(e, SyntaxError):
            where = f" (line {e.lineno})" if e.lineno else ""
            return json.dumps({"fatal": f"SyntaxError: {e.msg}{where}", "stdout": top_out.getvalue()[:800]})
        return json.dumps({"fatal": __zina_err(e), "stdout": top_out.getvalue()[:800]})
    finally:
        sys.settrace(None)
        sys.stdout = real_stdout

    fn = ns.get(fn_name)
    if not callable(fn):
        return json.dumps({"fatal": f"NameError: function '{fn_name}' is not defined", "stdout": top_out.getvalue()[:800]})

    details = []
    for t in tests:
        rec = {"args": t.get("args", "[]"), "expected": t.get("expected", "null"), "got": "", "ok": False}
        buf = io.StringIO()
        try:
            args = json.loads(rec["args"])
            if not isinstance(args, list):
                args = [args]
            expected = json.loads(rec["expected"])
            sys.stdout = buf
            deadline[0] = time.monotonic() + time_limit
            sys.settrace(tracer)
            try:
                got = fn(*args)
            finally:
                sys.settrace(None)
                sys.stdout = real_stdout
            try:
                rec["got"] = json.dumps(got, ensure_ascii=False)
                rec["ok"] = __zina_same(json.loads(json.dumps(got)), json.loads(json.dumps(expected)))
            except (TypeError, ValueError):
                rec["got"] = repr(got)
                rec["ok"] = False
        except BaseException as e:
            sys.settrace(None)
            sys.stdout = real_stdout
            rec["error"] = __zina_err(e)
            rec["ok"] = False
        out = buf.getvalue()
        if out:
            rec["stdout"] = out[:500]
        details.append(rec)
    return json.dumps({"details": details, "stdout": top_out.getvalue()[:800]})
`;

let cached: Promise<Pyodide> | null = null;
let ready = false;

/** true once the runtime has been downloaded and initialized in this tab */
export function isPyodideReady() {
  return ready;
}

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const w = window as unknown as { loadPyodide?: LoadPyodide };
    if (w.loadPyodide) return resolve();
    let el = document.querySelector<HTMLScriptElement>("script[data-zina-pyodide]");
    if (!el) {
      el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.crossOrigin = "anonymous";
      el.dataset.zinaPyodide = "1";
      document.head.appendChild(el);
    }
    el.addEventListener("load", () => resolve(), { once: true });
    el.addEventListener(
      "error",
      () => {
        el?.remove();
        reject(new PyodideLoadError("pyodide_load", "Could not download the Python runtime"));
      },
      { once: true },
    );
  });
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = setTimeout(() => reject(new PyodideLoadError("pyodide_timeout", "Python runtime took too long to load")), ms);
    p.then(
      (v) => {
        clearTimeout(id);
        resolve(v);
      },
      (e) => {
        clearTimeout(id);
        reject(e);
      },
    );
  });
}

/** Loads Pyodide once (script tag from CDN → loadPyodide()) and caches the instance. */
export function getPyodide(timeoutMs = 90_000): Promise<Pyodide> {
  if (!cached) {
    cached = (async () => {
      await injectScript(SRC);
      const load = (window as unknown as { loadPyodide?: LoadPyodide }).loadPyodide;
      if (!load) throw new PyodideLoadError("pyodide_load", "loadPyodide is not available");
      const py = await load({ indexURL: BASE });
      try {
        // input() must not open a browser prompt
        py.setStdin?.({ error: true });
      } catch {
        /* older API — ignore */
      }
      py.runPython(HARNESS);
      ready = true;
      return py;
    })();
    cached.catch(() => {
      cached = null;
    });
  }
  return withTimeout(cached, timeoutMs);
}

/**
 * Runs the learner's code against the tests: exec the code, call `fnName(*json.loads(args))`,
 * compare with `json.loads(expected)` after a JSON round-trip. Captures stdout and exceptions per test.
 */
export async function runPythonTests(code: string, fnName: string, tests: CodeTest[], opts: { timeLimitSec?: number } = {}): Promise<CodeRunResult> {
  const py = await getPyodide();
  // let the UI paint the "running" state before the synchronous run blocks the thread
  await new Promise((r) => setTimeout(r, 30));
  const fn = py.globals.get("__zina_run") as PyCallable;
  let raw: string;
  try {
    raw = String(fn(code, fnName, JSON.stringify(tests.map((t) => ({ args: String(t.args), expected: String(t.expected) }))), opts.timeLimitSec ?? 2));
  } finally {
    fn.destroy?.();
  }
  const parsed = JSON.parse(raw) as { details?: CodeTestDetail[]; fatal?: string; stdout?: string };
  if (parsed.fatal) {
    const details: CodeTestDetail[] = tests.map((t) => ({ args: String(t.args), expected: String(t.expected), got: "", ok: false, error: parsed.fatal }));
    return { passed: 0, total: tests.length, details, fatal: parsed.fatal, stdout: parsed.stdout || undefined };
  }
  const details = parsed.details ?? [];
  return { passed: details.filter((d) => d.ok).length, total: details.length, details, stdout: parsed.stdout || undefined };
}
