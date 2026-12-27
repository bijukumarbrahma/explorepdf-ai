import { z } from "zod";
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
  try {
    const items = await generateStudySet(parsed.data.mode, parsed.data.chunks);
    if (!items.length) return Response.json({ error: "No sourced questions could be created. Try another PDF." }, { status: 422 });
    return Response.json({ items });
  } catch (error) {
    const limited = error instanceof Error && "statusCode" in error && error.statusCode === 429;
    return Response.json({ error: limited ? "Gemini quota reached. Try later." : "Gemini could not generate a set. Please try again." },
      { status: limited ? 429 : 502 });
  }
}
