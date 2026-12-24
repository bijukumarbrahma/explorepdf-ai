import test from "node:test";
import assert from "node:assert/strict";
import { batches, summaryRequestCount } from "../src/lib/summary/batching.ts";

test("summary batches cover every passage without exceeding five", () => {
  const passages = Array.from({ length: 13 }, (_, index) => index);
  const groups = batches(passages);
  assert.deepEqual(groups.map((group) => group.length), [5, 5, 3]);
  assert.deepEqual(groups.flat(), passages);
});

test("request estimate includes intermediate reduction passes", () => {
  assert.equal(summaryRequestCount(0), 0);
  assert.equal(summaryRequestCount(5), 1);
  assert.equal(summaryRequestCount(13), 4);
  assert.equal(summaryRequestCount(26), 9);
});
