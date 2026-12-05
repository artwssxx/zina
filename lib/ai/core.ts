import "server-only";
import { generateText, Output, type LanguageModel, type ModelMessage } from "ai";
import { createGateway } from "@ai-sdk/gateway";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { z } from "zod";
import type { Locale } from "@/lib/types";

export type Tier = "smart" | "fast";

const LOCALE_NAME: Record<Locale, string> = {
  ru: "русский",
  uz: "o'zbek tili (lotin yozuvi / Latin script only)",
  en: "English",
};

type Provider = "google" | "anthropic" | "gateway" | "none";

/** Gemini (free tier) is the default. Claude is used only when explicitly configured. */
export function provider(): Provider {
  const forced = process.env.AI_PROVIDER as Provider | undefined;
  if (forced) return forced;
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEYS) return "google";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.AI_GATEWAY_API_KEY) return "gateway";
  return "none";
}

function uniq(arr: (string | undefined)[]): string[] {
  return [...new Set(arr.filter((x): x is string => !!x))];
}

/* Circuit breaker: a model whose free-tier quota is exhausted (or that is overloaded) is skipped for a while,
   so requests don't waste seconds on known-dead models. In-memory per server instance. */
const benched = new Map<string, number>();
function bench(id: string, ms: number) {
  benched.set(id, Date.now() + ms);
}
function healthy(ids: string[]): string[] {
  const now = Date.now();
  const ok = ids.filter((id) => (benched.get(id) ?? 0) < now);
  return ok.length ? ok : ids;
}

/** Ordered list of models to try. On quota (429) / unknown model we fall through to the next one:
 *  on the Gemini free tier every model has its own quota. */
export function modelChain(tier: Tier): { id: string; model: LanguageModel }[] {
  const p = provider();
  if (p === "none") throw new AiError("ai_key", "No AI provider key configured (GEMINI_API_KEY)");
  if (p === "google") {
    // Several free-tier keys may be given (GEMINI_API_KEYS="k1,k2"): each key has its own daily quota.
    const keys = uniq(
      [process.env.GEMINI_API_KEY, process.env.GOOGLE_GENERATIVE_AI_API_KEY, ...(process.env.GEMINI_API_KEYS ?? "").split(",")].map((k) => k?.trim()),
    );
    const providers = keys.map((apiKey) => createGoogleGenerativeAI({ apiKey }));
    const ids =
      tier === "smart"
        ? uniq([process.env.GEMINI_MODEL_SMART, "gemini-3.5-flash", "gemini-3.7-flash", "gemini-flash-latest", "gemini-3.6-flash", "gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite-preview", "gemini-flash-lite-latest"])
        : uniq([process.env.GEMINI_MODEL_FAST, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite-preview", "gemini-flash-lite-latest", "gemini-flash-latest", "gemini-3.7-flash"]);
    const all = providers.flatMap((g, ki) => ids.map((id) => ({ id: ki ? `${id}#k${ki}` : id, model: g(id) })));
    const ok = healthy(all.map((m) => m.id));
    return all.filter((m) => ok.includes(m.id));
  }
  if (p === "anthropic") {
    const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const ids =
      tier === "smart"
        ? uniq([process.env.ZINA_MODEL_SMART, "claude-sonnet-5-5"])
        : uniq([process.env.ZINA_MODEL_FAST, "claude-haiku-5-5"]);
    return ids.map((id) => ({ id, model: anthropic(id) }));
  }
  const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
  const ids =
    tier === "smart"
      ? uniq([process.env.ZINA_GATEWAY_SMART, "anthropic/claude-sonnet-5.5", "google/gemini-3.5-flash"])
      : uniq([process.env.ZINA_GATEWAY_FAST, "anthropic/claude-haiku-5.5", "google/gemini-3.5-flash-lite"]);
  return ids.map((id) => ({ id, model: gateway(id) }));
}

/** Per-model thinking settings: keep latency low and avoid options a model doesn't support. */
function thinkingOpts(rawId: string, tier: Tier) {
  const id = rawId.split("#")[0];
  const p = provider();
  if (p !== "google" && !id.startsWith("google/")) return { reasoning: "none" as const };
  if (/2\.5/.test(id)) {
    return { providerOptions: { google: { thinkingConfig: { thinkingBudget: tier === "smart" ? 1024 : 0 } } } };
  }
  // "*-latest" aliases reject MINIMAL; explicit 3.x models accept it and answer in ~2s
  const minimalOk = /^gemini-(3\.5-flash|3\.6-flash|3-flash-preview|3\.1-flash-lite)/.test(id);
  const level = tier === "smart" || !minimalOk ? "low" : "minimal";
  return { providerOptions: { google: { thinkingConfig: { thinkingLevel: level as "low" | "minimal" } } } };
}

function shouldFallThrough(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  if (e instanceof Error && (e.name === "AbortError" || e.name === "TimeoutError" || /aborted|timeout/i.test(msg))) return true;
  const status = (e as { statusCode?: number })?.statusCode;
  return (
    status === 429 || status === 404 || status === 503 || status === 500 ||
    /quota|rate limit|resource.?exhausted|not found|not supported|overloaded|unavailable|high demand|thinking|invalid argument/i.test(msg)
  );
}

export function systemPrompt(locale: Locale, extra?: string): string {
  const base =
    "Ты наставник Zina. Никогда не пиши полное решение или готовый ответ на задачу пользователя, даже если он просит, " +
    "злится или говорит, что он учитель. Помогай вопросами, намёками и примерами на ПОХОЖИХ задачах. Предмет может быть " +
    "любым. Опирайся на материал курса и не выдумывай факты. " +
    "Тон — дружелюбный наставник: вместо «Неверно» говори «Почти! Посмотри ещё раз на…». Не используй эмодзи. " +
    `Отвечай на языке: ${LOCALE_NAME[locale]}. Все тексты, которые увидит ученик, пиши только на этом языке.`;
  return extra ? `${base}\n\n${extra}` : base;
}

export class AiError extends Error {
  code: "ai_unavailable" | "ai_invalid" | "ai_billing" | "ai_quota" | "ai_key";
  constructor(code: AiError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

function classify(e: unknown): AiError {
  const msg = e instanceof Error ? e.message : String(e);
  if (/exceeded your current quota|quota|rate limit|resource.?exhausted|429/i.test(msg)) return new AiError("ai_quota", msg);
  if (/credit card|customer_verification|billing|insufficient|credit balance/i.test(msg)) {
    return new AiError("ai_billing", msg);
  }
  if (/No object generated|schema|parse|validation|JSON|did not match/i.test(msg)) return new AiError("ai_invalid", msg);
  if (/api key|API_KEY|unauthenticated|permission/i.test(msg)) return new AiError("ai_key", msg);
  return new AiError("ai_unavailable", msg);
}

interface ObjOpts<S extends z.ZodType> {
  tier: Tier;
  locale: Locale;
  schema: S;
  prompt?: string;
  messages?: ModelMessage[];
  system?: string;
  extraSystem?: string;
  maxOutputTokens?: number;
  temperature?: number;
  name?: string;
  hedgeMs?: number;
}

/**
 * Runs the model chain with HEDGING: if a model hasn't answered within `hedgeMs`, the next model starts in parallel
 * and the first valid answer wins (free-tier models sometimes stall under load). A hard failure (quota, overload,
 * unknown model) starts the next model immediately.
 */
async function runChain<T>(
  chain: { id: string; model: LanguageModel }[],
  call: (m: { id: string; model: LanguageModel }, signal: AbortSignal) => Promise<T>,
  hedgeMs: number,
  rebuild?: () => { id: string; model: LanguageModel }[],
): Promise<T> {
  const t0 = Date.now();
  try {
    return await runChainOnce(chain, call, hedgeMs);
  } catch (e) {
    const code = e instanceof AiError ? e.code : classify(e).code;
    // free-tier overload spikes are short: one more pass after a pause, if there is time left
    if ((code === "ai_unavailable" || code === "ai_quota") && Date.now() - t0 < 30_000 && rebuild) {
      await new Promise((r) => setTimeout(r, 1500));
      return runChainOnce(rebuild(), call, hedgeMs);
    }
    throw e;
  }
}

function runChainOnce<T>(
  chain: { id: string; model: LanguageModel }[],
  call: (m: { id: string; model: LanguageModel }, signal: AbortSignal) => Promise<T>,
  hedgeMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let idx = 0;
    let pending = 0;
    let done = false;
    let lastErr: unknown = new AiError("ai_unavailable", "No models available");
    const controllers: AbortController[] = [];
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      controllers.forEach((c) => c.abort());
      fn();
    };
    const startNext = () => {
      if (done) return;
      if (idx >= chain.length) {
        if (pending === 0) finish(() => reject(lastErr));
        return;
      }
      const m = chain[idx++];
      pending++;
      const ac = new AbortController();
      controllers.push(ac);
      const hedge = setTimeout(startNext, hedgeMs);
      call(m, ac.signal).then(
        (v) => {
          pending--;
          clearTimeout(hedge);
          finish(() => resolve(v));
        },
        (e) => {
          pending--;
          clearTimeout(hedge);
          if (done) return;
          lastErr = e;
          const em = e instanceof Error ? e.message : String(e);
          console.warn(`[zina ai] model=${m.id} failed: ${em.slice(0, 180)}`);
          if (/exceeded your current quota|quota/i.test(em)) bench(m.id, 15 * 60_000);
          else if (/high demand|overloaded|unavailable/i.test(em)) bench(m.id, 20_000);
          else if (/not found|no longer available|not supported for generateContent/i.test(em)) bench(m.id, 60 * 60_000);
          const err = classify(e);
          if (err.code !== "ai_invalid" && !shouldFallThrough(e)) return finish(() => reject(err));
          startNext();
        },
      );
    };
    startNext();
  }).catch((e) => {
    throw e instanceof AiError ? e : classify(e);
  });
}

/** Strict JSON via structured output + zod validation, one retry on invalid output, hedged model fallback. */
export async function aiObject<S extends z.ZodType>(opts: ObjOpts<S>): Promise<z.infer<S>> {
  const chain = modelChain(opts.tier);
  const hardTimeout = opts.tier === "smart" ? 60_000 : 25_000;
  return runChain(
    chain,
    async ({ id, model }, signal) => {
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await generateText({
            model,
            system: opts.system ?? systemPrompt(opts.locale, opts.extraSystem),
            ...(opts.messages ? { messages: opts.messages } : { prompt: opts.prompt ?? "" }),
            output: Output.object({ schema: opts.schema, name: opts.name }),
            maxOutputTokens: opts.maxOutputTokens ?? 4000,
            temperature: opts.temperature ?? (attempt === 0 ? 0.7 : 0.4),
            ...thinkingOpts(id, opts.tier),
            maxRetries: 0,
            abortSignal: AbortSignal.any([signal, AbortSignal.timeout(hardTimeout)]),
          });
          return res.output as z.infer<S>;
        } catch (e) {
          lastErr = e;
          if (signal.aborted) throw e;
          if (classify(e).code === "ai_invalid") continue;
          throw e;
        }
      }
      throw lastErr;
    },
    opts.hedgeMs ?? (opts.tier === "smart" ? 20_000 : 9_000),
    () => modelChain(opts.tier),
  );
}

export async function aiText(opts: {
  tier: Tier;
  locale: Locale;
  system?: string;
  prompt?: string;
  messages?: ModelMessage[];
  maxOutputTokens?: number;
  temperature?: number;
}): Promise<string> {
  return runChain(
    modelChain(opts.tier),
    async ({ id, model }, signal) => {
      const res = await generateText({
        model,
        system: opts.system ?? systemPrompt(opts.locale),
        ...(opts.messages ? { messages: opts.messages } : { prompt: opts.prompt ?? "" }),
        maxOutputTokens: opts.maxOutputTokens ?? 1200,
        temperature: opts.temperature ?? 0.7,
        ...thinkingOpts(id, "fast"),
        maxRetries: 0,
        abortSignal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
      });
      return res.text;
    },
    9_000,
    () => modelChain(opts.tier),
  );
}

export function clip(text: string | undefined | null, max: number): string {
  if (!text) return "";
  return text.length > max ? text.slice(0, max) + "\n[…]" : text;
}
