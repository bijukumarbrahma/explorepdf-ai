import type { Citation } from "../chat/types";

export type SummaryItem = { text: string; citations: Citation[] };
export type PdfSummary = {
  summary: SummaryItem;
  takeaways: SummaryItem[];
  concepts: SummaryItem[];
};
