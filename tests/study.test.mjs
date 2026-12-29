import test from "node:test";
import assert from "node:assert/strict";
import { APICallError } from "ai";
import { runWithFallback, serviceError } from "../src/lib/ai/fallback.ts";

test("temporary errors switch once and do not expose provider messages", async () => {
  for (const statusCode of [429, 503, 403]) {
    const calls = [];
    const error = new APICallError({ statusCode, message: "private detail", url: "https://example.com", requestBodyValues: {} });
    await assert.rejects(runWithFallback(new AbortController().signal, async backup => {
      calls.push(backup);
      throw error;
    }));
    assert.deepEqual(calls, statusCode === 403 ? [false] : [false, true]);
    const response = serviceError(error);
    assert.doesNotMatch(await response.text(), /private detail|google|gemini|api key/i);
  }
});

test("a successful primary request never calls the backup", async () => {
  const calls = [];
  await runWithFallback(new AbortController().signal, async backup => calls.push(backup));
  assert.deepEqual(calls, [false]);
});
import { buildSet, samplePassages } from "../src/lib/study.ts";

const chunks = Array.from({ length: 50 }, (_, i) => ({ page: i + 1, id: `p${i + 1}-c1`, text: "Passage" }));
const item = { question: "Question", answer: "A", distractors: ["B", "C", "D"], sourceId: "p4-c1" };

test("sampling includes both ends and stays within budget", () => {
  const sample = samplePassages(chunks);
  assert.equal(sample.length, 10);
  assert.equal(sample[0].page, 1);
  assert.equal(sample.at(-1).page, 50);
});

test("quiz rejects duplicate options, duplicate questions and unknown sources", () => {
  const result = buildSet([{ ...item, sourceId: "invalid" }, { ...item, distractors: ["a", "B", "C"] }, item, item], chunks, "quiz");
  assert.equal(result.length, 1);
  assert.deepEqual(result[0].choices.sort(), ["A", "B", "C", "D"]);
  assert.equal(result[0].page, 4);
});

test("cards retain the answer and source and omit distractors", () => {
  assert.deepEqual(buildSet([item], chunks, "cards"), [{ question: "Question", answer: "A", page: 4, choices: [] }]);
});
