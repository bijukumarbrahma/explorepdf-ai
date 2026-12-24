import type { Citation } from "../chat/types";
import type { TextChunk } from "../rag/retrieval";
import type { PdfSummary, SummaryItem } from "./types";

// Conservative character budget, well below Gemini's input window even for dense text.
export const SUMMARY_MAX_CHARS = 120_000;
export const SUMMARY_MAX_CHUNKS = 100;
export const SUMMARY_MAX_REQUESTS = 16;

export function uniqueSummaryChunks(chunks: readonly TextChunk[]): TextChunk[] {
  const seen = new Set<string>();
  return chunks.filter(({ text }) => {
    const normalized = text.replace(/\s+/g, " ").trim();
    if (seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

export function summaryBatches(chunks: readonly TextChunk[]): TextChunk[][] {
  const result: TextChunk[][] = [];
  let batch: TextChunk[] = [];
  let characters = 0;
  for (const chunk of chunks) {
    if (batch.length && (batch.length >= SUMMARY_MAX_CHUNKS || characters + chunk.text.length > SUMMARY_MAX_CHARS)) {
      result.push(batch);
      batch = [];
      characters = 0;
    }
    batch.push(chunk);
    characters += chunk.text.length;
  }
  if (batch.length) result.push(batch);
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

export function summaryRequestCount(chunks: readonly TextChunk[]): number {
  const count = summaryBatches(chunks).length;
  return count > 1 ? count + 1 : count;
}
