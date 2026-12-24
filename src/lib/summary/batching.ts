import type { Citation } from "../chat/types";
import type { TextChunk } from "../rag/retrieval";
import type { PdfSummary, SummaryItem } from "./types";

export function batches<T>(items: readonly T[], size = 5): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) result.push(items.slice(index, index + size));
  return result;
}

// Intermediate notes retain the original PDF citations for the final result.
export function makeNoteChunks(notes: SummaryItem[]) {
  const sources = new Map<string, Citation[]>();
  const chunks: TextChunk[] = [];
  notes.forEach((note, index) => {
    const first = note.citations[0];
    if (!first || !note.text.trim()) return;
    const id = `p${first.page}-c${index + 1}`;
    chunks.push({ id, page: first.page, text: note.text.slice(0, 2000) });
    sources.set(id, note.citations);
  });
  return { chunks, sources };
}

export function expandSummary(summary: PdfSummary, sources: Map<string, Citation[]>): PdfSummary {
  function expand(item: SummaryItem): SummaryItem {
    const citations = item.citations.flatMap((citation) => sources.get(citation.id) ?? []);
    return { text: item.text, citations: [...new Map(citations.map((citation) => [citation.id, citation])).values()] };
  }
  return { summary: expand(summary.summary), takeaways: summary.takeaways.map(expand), concepts: summary.concepts.map(expand) };
}

export function summaryRequestCount(chunkCount: number): number {
  let requests = 0;
  while (chunkCount > 5) {
    chunkCount = Math.ceil(chunkCount / 5);
    requests += chunkCount;
  }
  return chunkCount ? requests + 1 : 0;
}
