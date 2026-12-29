import { runWithFallback, serviceError } from "@/lib/ai/fallback";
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

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid document passages." }, { status: 400 });
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: "This tool is temporarily unavailable." }, { status: 503 });
  }
  try {
    const result = await runWithFallback(request.signal, (backup, signal) =>
      summarizePassages(parsed.data.chunks, parsed.data.stage, signal, backup)
    );
    return Response.json(result);
  } catch (error) {
    return serviceError(error);
  }
}
