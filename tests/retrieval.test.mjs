import test from "node:test";
import assert from "node:assert/strict";
import { chunkPages, retrieveChunks, resolveCitations, MAX_CHUNKS } from "../src/lib/rag/retrieval.ts";

test("chunks retain original page numbers and unique IDs", () => {
  const chunks = chunkPages(["First page", "", "Third page"]);
  assert.deepEqual(chunks.map(({ id, page }) => ({ id, page })), [
    { id: "p1-c1", page: 1 }, { id: "p3-c1", page: 3 },
  ]);
});

test("long pages are split with overlap and bounded size", () => {
  const chunks = chunkPages(["learning material ".repeat(800)]);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.page === 1 && chunk.text.length <= 3000));
  assert.ok(chunks[0].text.slice(-100).trim().split(" ").some((word) => chunks[1].text.includes(word)));
});

test("BM25 ranks matching passages and caps retrieval", () => {
  const chunks = chunkPages(["Photosynthesis converts light into energy.", ...Array(8).fill("Cell respiration uses oxygen.")]);
  assert.equal(retrieveChunks(chunks, "photosynthesis")[0].page, 1);
  assert.ok(retrieveChunks(chunks, "oxygen").length <= MAX_CHUNKS);
  assert.deepEqual(retrieveChunks(chunks, "unrelatedword"), []);
  assert.deepEqual(retrieveChunks(chunks, "what is the"), []);
});

test("citations use only retrieved IDs and their original page numbers", () => {
  const chunks = chunkPages(["Alpha", "Beta"]);
  assert.deepEqual(resolveCitations(["p2-c1", "p99-c1", "p2-c1"], chunks), [{ id: "p2-c1", page: 2 }]);
});
