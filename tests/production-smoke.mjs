import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const port = 3219;
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1",
], {
  env: { ...process.env, GOOGLE_GENERATIVE_AI_API_KEY: "" },
  stdio: "pipe",
});
let logs = "";
server.stdout.on("data", (chunk) => { logs += chunk; });
server.stderr.on("data", (chunk) => { logs += chunk; });

try {
  let ready = false;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(`${base}/chat`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(ready, `Production server did not start. ${logs}`);
  const page = await fetch(`${base}/chat`);
  assert.match(await page.text(), /Chat with PDF/);
  const post = (body) => fetch(`${base}/api/chat`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await post({ question: "", chunks: [] })).status, 400);
  assert.equal((await post({
    question: "What is photosynthesis?",
    chunks: [{ id: "p1-c1", page: 1, text: "Photosynthesis converts light into energy." }],
  })).status, 503);
  const summaryPage = await fetch(`${base}/summary`);
  assert.match(await summaryPage.text(), /Summarize PDF/);
  const summaryPost = (body) => fetch(`${base}/api/summary`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await summaryPost({ stage: "summary", chunks: [] })).status, 400);
  assert.equal((await summaryPost({
    stage: "summary", chunks: [{ id: "p1-c1", page: 1, text: "A document passage." }],
  })).status, 503);
  for (const [path, title] of [["mcqs", "Generate MCQs"], ["flashcards", "Create Flashcards"]]) {
    const page = await fetch(`${base}/${path}`);
    assert.equal(page.status, 200);
    assert.ok((await page.text()).includes(title));
  }
  const study = (mode, chunks) => fetch(`${base}/api/study`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, chunks }),
  });
  const passage = { id: "p2-c1", page: 2, text: "Study passage." };
  assert.equal((await study("quiz", [{ ...passage, page: 1 }])).status, 400);
  assert.equal((await study("cards", Array(11).fill(passage))).status, 400);
  for (const mode of ["quiz", "cards"]) assert.equal((await study(mode, [passage])).status, 503);
  console.log("Chat, summary and study smoke tests passed.");
} finally {
  server.kill();
}
