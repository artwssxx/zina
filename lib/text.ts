/** Text helpers shared by client and server: normalization, own-words overlap, live idea coverage. */

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[ʻʼ’‘`´]/g, "'")
    .replace(/[^\p{L}\p{N}'\s.,-]/gu, " ")
    .replace(/[.,-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function words(s: string): string[] {
  return normalize(s).split(" ").filter(Boolean);
}

function ngrams(ws: string[], n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i + n <= ws.length; i++) out.push(ws.slice(i, i + n).join(" "));
  return out;
}

/**
 * Share of the answer's word trigrams that appear verbatim in any of the sources (material, AI hints/feedback).
 * Returns 0 for short answers (fewer than 12 words) — they can't be meaningfully "copied".
 */
export function overlapRatio(answer: string, sources: string[]): number {
  const aw = words(answer);
  if (aw.length < 12) return 0;
  const grams = ngrams(aw, 3);
  if (!grams.length) return 0;
  const pool = new Set<string>();
  for (const src of sources) for (const g of ngrams(words(src), 3)) pool.add(g);
  let hit = 0;
  for (const g of grams) if (pool.has(g)) hit++;
  return hit / grams.length;
}

export const OWN_WORDS_LIMIT = 0.6;

/** Live idea coverage: which key points' stems appear in the text (instant, before the AI check). */
export function stemCoverage(text: string, points: { id: string; stems: string[] }[]): Record<string, number> {
  const ws = words(text);
  const res: Record<string, number> = {};
  for (const p of points) {
    if (!p.stems?.length) {
      res[p.id] = 0;
      continue;
    }
    let hits = 0;
    for (const stem of p.stems) {
      const st = normalize(stem);
      if (!st) continue;
      if (ws.some((w) => w.startsWith(st) || (st.length > 5 && w.startsWith(st.slice(0, 5))))) hits++;
    }
    const need = Math.min(2, p.stems.length);
    res[p.id] = Math.min(1, hits / need);
  }
  return res;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function parseNumber(s: string): number | null {
  const t = s.replace(/\s/g, "").replace(",", ".").replace(/[^\d.eE+\-/%]/g, "");
  if (!t) return null;
  if (t.includes("/")) {
    const [a, b] = t.split("/").map(Number);
    if (Number.isFinite(a) && Number.isFinite(b) && b !== 0) return a / b;
    return null;
  }
  const v = Number(t.replace("%", ""));
  return Number.isFinite(v) ? v : null;
}

/** Readable text of a structured answer — used for AI checks and for "Было → Стало". */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function answerToText(type: string, payload: Record<string, any>, a: any): string {
  if (!a) return "";
  switch (type) {
    case "short":
    case "open":
    case "what_if":
      return String(a.text ?? "");
    case "numeric":
      return String(a.value ?? "");
    case "mcq":
      return (a.selected ?? []).map((i: number) => payload.options?.[i]).join("; ");
    case "order":
      return (a.order ?? []).map((i: number, k: number) => `${k + 1}. ${payload.items?.[i]}`).join("\n");
    case "match":
      return (payload.left ?? []).map((l: string, i: number) => `${l} → ${payload.right?.[a.map?.[i]] ?? "?"}`).join("\n");
    case "code":
      return String(a.code ?? "");
    case "why_chain":
      return (a.links ?? [])
        .map((l: { cause: string; effect: string; because: string }, i: number) => `${i + 1}) ${l.cause} → ${l.effect}. Связь: ${l.because}`)
        .join("\n");
    case "argument":
      return `Тезис: ${a.thesis ?? ""}\nДовод 1: ${a.reasons?.[0] ?? ""}\nДовод 2: ${a.reasons?.[1] ?? ""}\nПример/доказательство: ${a.evidence ?? ""}`;
    case "compare":
      return (
        (a.criteria ?? [])
          .map((c: { name: string; a: string; b: string }) => `Критерий «${c.name}»: A — ${c.a}; B — ${c.b}`)
          .join("\n") + `\nВывод: ${a.conclusion ?? ""}`
      );
    case "source_analysis":
      return `Автор/происхождение: ${a.author ?? ""}\nЦель: ${a.purpose ?? ""}\nЧему можно доверять: ${a.trust ?? ""}\nЧего не хватает: ${a.missing ?? ""}`;
    case "find_error":
      return `Ошибка: ${a.error ?? ""}\nПочему это ошибка: ${a.explanation ?? ""}`;
    case "explain_levels":
      return `Другу 10 лет: ${a.kid ?? ""}\nНа экзамене: ${a.exam ?? ""}`;
    case "concept_map":
      return (a.edges ?? []).map((e: { from: string; to: string; label: string }) => `${e.from} —(${e.label})→ ${e.to}`).join("\n");
    case "predict":
      return `Предсказание: ${a.prediction ?? ""}\nОбъяснение после чтения: ${a.explanation ?? ""}`;
    case "debate":
      return (a.turns ?? []).map((t: string, i: number) => `Ход ${i + 1}: ${t}`).join("\n");
    case "prompt_lab":
      return String(a.prompt ?? "");
    default:
      return typeof a === "string" ? a : JSON.stringify(a);
  }
}
