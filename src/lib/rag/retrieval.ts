export type TextChunk = { id: string; page: number; text: string };

const CHUNK_SIZE = 3000;
const OVERLAP = 300;
export const MAX_CHUNKS = 5;
export const MAX_CONTEXT_CHARS = CHUNK_SIZE * MAX_CHUNKS;

export function chunkPages(pages: readonly string[], overlap = OVERLAP): TextChunk[] {
  const chunks: TextChunk[] = [];
  pages.forEach((text, pageIndex) => {
    const clean = text.trim();
    let start = 0;
    let part = 1;
    while (start < clean.length) {
      let end = Math.min(start + CHUNK_SIZE, clean.length);
      if (end < clean.length) {
        const boundary = clean.lastIndexOf(" ", end);
        if (boundary > start + CHUNK_SIZE / 2) end = boundary;
      }
      chunks.push({ id: `p${pageIndex + 1}-c${part++}`, page: pageIndex + 1, text: clean.slice(start, end) });
      if (end === clean.length) break;
      start = Math.max(start + 1, end - overlap);
    }
  });
  return chunks;
}

const stopWords = new Set("a an and are as at be by for from how in is it of on or that the this to was what when where which who why with".split(" "));

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !stopWords.has(word));
}

export function retrieveChunks(chunks: readonly TextChunk[], question: string): TextChunk[] {
  const query = [...new Set(tokenize(question))];
  if (!chunks.length || !query.length) return [];
  const terms = chunks.map((chunk) => tokenize(chunk.text));
  const averageLength = terms.reduce((sum, words) => sum + words.length, 0) / terms.length || 1;
  const frequencies = terms.map((words) => {
    const counts = new Map<string, number>();
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
    return counts;
  });
  const documentFrequency = new Map(query.map((word) => [word, frequencies.filter((counts) => counts.has(word)).length]));
  const k1 = 1.2;
  const b = 0.75;
  return chunks.map((chunk, index) => {
    let score = 0;
    for (const word of query) {
      const tf = frequencies[index].get(word) ?? 0;
      const df = documentFrequency.get(word) ?? 0;
      const idf = Math.log(1 + (chunks.length - df + 0.5) / (df + 0.5));
      score += idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * terms[index].length / averageLength));
    }
    return { chunk, score };
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CHUNKS)
    .map(({ chunk }) => chunk);
}

export function resolveCitations(ids: readonly string[], chunks: readonly TextChunk[]) {
  const byId = new Map(chunks.map((chunk) => [chunk.id, chunk]));
  return [...new Set(ids)].flatMap((id) => {
    const chunk = byId.get(id);
    return chunk ? [{ id: chunk.id, page: chunk.page }] : [];
  });
}
