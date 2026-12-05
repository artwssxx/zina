import { aiRoute, BadRequest, localeOf } from "@/lib/ai/route";
import { buildOutline } from "@/lib/ai/build";
import { getJSON, putJSON } from "@/lib/blob";
import { SAMPLE_IDS } from "@/lib/samples";

export const maxDuration = 120;

interface Body {
  text?: string;
  fileBase64?: string;
  fileName?: string;
  sourceLanguage?: string;
  locale?: string;
  sampleId?: string;
}

async function pdfText(b64: string): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(Buffer.from(b64, "base64")));
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join("\n") : text;
}

export async function POST(req: Request) {
  return aiRoute<Body>(
    req,
    async (body) => {
      const locale = localeOf(body.locale);
      let text = (body.text ?? "").trim();
      if (body.fileBase64) {
        if (body.fileBase64.length > 14_000_000) throw new BadRequest("file_too_large");
        text = (await pdfText(body.fileBase64)).trim();
      }
      if (text.length < 80) throw new BadRequest("material_too_short");
      const sample = body.sampleId && (SAMPLE_IDS as readonly string[]).includes(body.sampleId) ? body.sampleId : null;
      const cacheKey = sample ? `samples/${sample}/${locale}/outline.json` : null;
      if (cacheKey) {
        const cached = await getJSON<object>(cacheKey);
        if (cached) return { ...cached, source_text: text, cached: true };
      }
      const outline = await buildOutline({ text, sourceLanguage: body.sourceLanguage, locale });
      const result = { ...outline, source_text: text };
      if (cacheKey) await putJSON(cacheKey, outline).catch(() => {});
      return result;
    },
    { limit: 8 },
  );
}
