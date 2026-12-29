import { z } from "zod";
import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError } from "ai";
import { generateStudySet } from "@/lib/ai/gemini";
import { passageLimit } from "@/lib/study";

const schema = z.object({
  mode: z.enum(["quiz", "cards"]),
  chunks: z.array(z.object({
    id: z.string().max(40).regex(/^p[1-9]\d*-c[1-9]\d*$/),
    page: z.number().int().positive(),
    text: z.string().trim().min(1).max(3000),
  }).refine(chunk => chunk.id.startsWith(`p${chunk.page}-c`))).min(1).max(passageLimit),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid study passages." }, { status: 400 });
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: "Gemini is not configured on this server." }, { status: 503 });
  }
  const { mode, chunks } = parsed.data;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(45000)]);
  const fail = (error: string, status: number) => Response.json({ error }, { status });
  for (let attempt = 1; ; attempt++) {
    try {
      const items = await generateStudySet(mode, chunks, signal);
      if (!items.length) return fail("No sourced questions could be created. Try another PDF.", 422);
      return Response.json({ items });
    } catch (error) {
      const api = APICallError.isInstance(error) ? error : undefined;
      const status = api?.statusCode;
      const finish = NoObjectGeneratedError.isInstance(error) ? error.finishReason : undefined;
      const incomplete = NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error);
      // Provider error messages can contain document text. Log only diagnostic metadata.
      console.warn("Study generation failed", { mode, attempt, status, finish, type: error instanceof Error ? error.name : "unknown" });
      if (signal.aborted) return fail("Generation stopped or timed out. Please try again.", 504);
      if (status === 429) return fail("Gemini quota reached. Try later.", 429);
      if (status === 401 || status === 403) return fail("Gemini denied access. Please contact the site owner.", 503);
      if (finish === "content-filter") return fail("Gemini blocked this content. Try a different PDF.", 422);
      if (mode === "quiz" && attempt === 1 && (incomplete || api?.isRetryable)) {
        await new Promise(resolve => setTimeout(resolve, 800));
        continue;
      }
      if (incomplete) return fail("Gemini returned an incomplete study set. Please try again.", 502);
      if (status === 400 || status === 404) return fail("Gemini rejected the request. Please contact the site owner.", 502);
      return fail("The study service is temporarily unavailable. Please try again later.", 503);
    }
  }
}
