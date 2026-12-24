import { chunkPages, type TextChunk } from "../rag/retrieval";
import { batches, expandSummary, makeNoteChunks } from "./batching";
import type { PdfSummary, SummaryItem } from "./types";

async function requestSummary(chunks: TextChunk[], stage: "notes" | "summary", signal: AbortSignal): Promise<PdfSummary> {
  const response = await fetch("/api/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chunks, stage }),
    signal,
  });
  const result = await response.json() as PdfSummary & { error?: string };
  if (!response.ok) throw new Error(result.error ?? "The summary request failed.");
  return result;
}

export async function generatePdfSummary(
  pages: readonly string[],
  signal: AbortSignal,
  onProgress: (completed: number) => void,
): Promise<PdfSummary> {
  let chunks = chunkPages(pages);
  if (!chunks.length) throw new Error("This PDF has no extractable text.");
  let completed = 0;
  let sources: Map<string, import("../chat/types").Citation[]> | undefined;
  while (chunks.length > 5) {
    const notes: SummaryItem[] = [];
    for (const batch of batches(chunks)) {
      const result = await requestSummary(batch, "notes", signal);
      const note = sources ? expandSummary(result, sources).summary : result.summary;
      notes.push(note);
      onProgress(++completed);
    }
    const next = makeNoteChunks(notes);
    if (!next.chunks.length) throw new Error("The summary could not be linked to source pages.");
    chunks = next.chunks;
    sources = next.sources;
  }
  const result = await requestSummary(chunks, "summary", signal);
  onProgress(++completed);
  return sources ? expandSummary(result, sources) : result;
}
