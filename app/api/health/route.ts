import { NextResponse } from "next/server";
import { provider } from "@/lib/ai/core";
import { blobEnabled } from "@/lib/blob";

export async function GET() {
  const p = provider();
  const configured =
    p === "google"
      ? !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEYS)
      : p === "anthropic"
        ? !!process.env.ANTHROPIC_API_KEY
        : p === "gateway"
          ? !!process.env.AI_GATEWAY_API_KEY || process.env.AI_PROVIDER === "gateway"
          : false;
  return NextResponse.json({ provider: p, ai_configured: configured, storage: blobEnabled(), sealing: !!process.env.ZINA_SECRET });
}
