import test from "node:test";
import assert from "node:assert/strict";
import { chunkPages } from "../src/lib/rag/retrieval.ts";
import { summaryBatches, summaryRequestCount, uniqueSummaryChunks, SUMMARY_MAX_CHARS } from "../src/lib/summary/batching.ts";

test("summary chunks do not overlap and retain pages", () => {
  const text = "x".repeat(6500);
  const chunks = chunkPages([text, "Second page"], 0);
  assert.equal(chunks.slice(0, 3).map((chunk) => chunk.text).join(""), text);
  assert.equal(chunks[3].page, 2);
});

test("duplicate passages are sent once", () => {
  const chunks = uniqueSummaryChunks(chunkPages(["Repeated text", "Repeated text", "Other text"], 0));
  assert.deepEqual(chunks.map((chunk) => chunk.page), [1, 3]);
});

test("summary batches respect the character budget and cover all passages", () => {
  const chunks = Array.from({ length: 70 }, (_, index) => ({ id: `p${index + 1}-c1`, page: index + 1, text: "x".repeat(3000) }));
  const groups = summaryBatches(chunks);
  assert.deepEqual(groups.map((group) => group.length), [40, 30]);
  assert.deepEqual(groups.flat(), chunks);
  assert.ok(groups.every((group) => group.reduce((sum, chunk) => sum + chunk.text.length, 0) <= SUMMARY_MAX_CHARS));
  assert.equal(summaryRequestCount(chunks), 3);
  assert.equal(summaryRequestCount(chunks.slice(0, 5)), 1);
  assert.equal(summaryRequestCount([]), 0);
});
