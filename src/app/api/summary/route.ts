import { z } from "zod";
import { summarizePassages } from "@/lib/ai/gemini";
import { SUMMARY_MAX_CHARS, SUMMARY_MAX_CHUNKS } from "@/lib/summary/batching";

const schema = z.object({
  stage: z.enum(["notes", "summary"]),
  chunks: z.array(z.object({
    id: z.string().regex(/^p[1-9]\d*-c[1-9]\d*$/),
    page: z.number().int().positive(),
    text: z.string().min(1).max(3000),
  })).min(1).max(SUMMARY_MAX_CHUNKS),
}).refine(({ chunks }) =>
  chunks.reduce((sum, chunk) => sum + chunk.text.length, 0) <= SUMMARY_MAX_CHARS &&
  new Set(chunks.map((chunk) => chunk.id)).size === chunks.length &&
  chunks.every((chunk) => chunk.id.startsWith(`p${chunk.page}-c`))
);

function summaryError(error: unknown): Response {
  const details = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const status = typeof details.statusCode === "number" ? details.statusCode : 0;
  let invalidKey = false;
  if (typeof details.responseBody === "string") {
    try {
      const body = JSON.parse(details.responseBody) as { error?: { message?: string } };
      invalidKey = /api key not valid|invalid api key/i.test(body.error?.message ?? "");
    } catch {}
  }
  if (invalidKey || status === 401) {
    return Response.json({ error: "Google rejected the configured Gemini API key. Update GOOGLE_GENERATIVE_AI_API_KEY in .env.local and restart Next.js." }, { status: 503 });
  }
  if (status === 403) {
    return Response.json({ error: "Google denied access to this Gemini model for the configured project." }, { status: 503 });
  }
  if (status === 429) {
    return Response.json({ error: "Gemini's quota or rate limit was reached. Try again later or check your Google AI Studio quota." }, { status: 429 });
  }
  if (status >= 500 || (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name))) {
    return Response.json({ error: "Gemini is temporarily unavailable or timed out. Please try again later." }, { status: 503 });
  }
  if (status === 400) {
    return Response.json({ error: "Gemini rejected the summary request. Check the configured model and request settings." }, { status: 502 });
  }
  return Response.json({ error: "Gemini could not return a complete, sourced summary. Please try again." }, { status: 502 });
}

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid document passages." }, { status: 400 });
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: "Gemini is not configured. Add the server API key and restart the app." }, { status: 503 });
  }
  try {
    return Response.json(await summarizePassages(parsed.data.chunks, parsed.data.stage));
  } catch (error) {
    return summaryError(error);
  }
}
