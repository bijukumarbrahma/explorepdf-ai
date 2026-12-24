import { chunkPages, type TextChunk } from "../rag/retrieval";
import { expandSummary, makeNoteChunks, summaryBatches, SUMMARY_MAX_REQUESTS, uniqueSummaryChunks } from "./batching";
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
  const chunks = uniqueSummaryChunks(chunkPages(pages, 0));
  if (!chunks.length) throw new Error("This PDF has no extractable text.");
  const batches = summaryBatches(chunks);
  if (batches.length > 1 && batches.length + 1 > SUMMARY_MAX_REQUESTS) {
    throw new Error("This PDF exceeds the summary request limit. Please summarize a smaller portion of the document.");
  }
  let completed = 0;
  if (batches.length > 1) {
    const notes: SummaryItem[] = [];
    for (const batch of batches) {
      const result = await requestSummary(batch, "notes", signal);
      notes.push(result.summary);
      onProgress(++completed);
    }
    const next = makeNoteChunks(notes);
    if (!next.chunks.length) throw new Error("The summary could not be linked to source pages.");
    const result = await requestSummary(next.chunks, "summary", signal);
    onProgress(++completed);
    return expandSummary(result, next.sources);
  }
  const result = await requestSummary(chunks, "summary", signal);
  onProgress(++completed);
  return result;
}
