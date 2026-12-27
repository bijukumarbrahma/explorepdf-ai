import type { TextChunk } from "./rag/retrieval";

export type StudyItem = {
  question: string;
  answer: string;
  choices: string[];
  page: number;
};

export const passageLimit = 10;

export function samplePassages(chunks: TextChunk[]) {
  if (chunks.length <= passageLimit) return chunks;
  return Array.from({ length: passageLimit }, (_, i) =>
    chunks[Math.round(i * (chunks.length - 1) / (passageLimit - 1))]);
}

export function buildSet(items: { question: string; answer: string; distractors: string[]; sourceId: string }[],
  chunks: TextChunk[], mode: "quiz" | "cards"): StudyItem[] {
  const seen = new Set<string>();
  const result: StudyItem[] = [];
  for (const item of items) {
    const page = chunks.find(chunk => chunk.id === item.sourceId)?.page;
    const question = item.question.trim();
    const answer = item.answer.trim();
    if (!page || !question || !answer || seen.has(question.toLowerCase())) continue;
    const choices = mode === "quiz" ? item.distractors.map(value => value.trim()) : [];
    if (mode === "quiz") {
      if (choices.length !== 3 || choices.includes("") ||
        new Set([...choices, answer].map(value => value.toLowerCase())).size !== 4) continue;
      choices.splice(Math.floor(Math.random() * 4), 0, answer);
    }
    seen.add(question.toLowerCase());
    result.push({ question, answer, choices, page });
    if (result.length === 5) break;
  }
  return result;
}
