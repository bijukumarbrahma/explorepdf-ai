import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ baseURL: process.env.STUDY_TEST_URL || "https://explorepdf-ai.vercel.app" });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text().slice(0, 180)); });
  await page.setContent(`<style>article {break-after:page;font:18px sans-serif;padding:40px}</style>
    <article><h1>Lake Orin field study</h1>The team collected 24 water samples in April.
    The research boat was named Finch. The eastern station recorded a temperature of 16 degrees Celsius.
    The researchers used blue labels for samples from the eastern station.</article>
    <article><h1>Lake Vale field study</h1>The team collected 37 water samples in June.
    The research boat was named Wren. The western station recorded a temperature of 21 degrees Celsius.
    The researchers used green labels for samples from the western station.</article>`);
  const buffer = await page.pdf();
  await page.goto("/documents");
  await page.locator("input[type=file]:enabled").waitFor({ state: "attached" });
  await page.locator("input[type=file]").setInputFiles({ name: "Lake study.pdf", mimeType: "application/pdf", buffer });
  await page.locator(".real-thumbnail").waitFor();
  assert.match(await page.locator(".document-info").innerText(), /2 pages/);
  let calls = 0;
  page.on("request", req => { if (req.url().endsWith("/api/study")) calls++; });
  const button = name => page.getByRole("button", { name, exact: true });
  for (const [path, title] of [["mcqs", "Generate MCQs"], ["flashcards", "Create Flashcards"]]) {
    await page.setViewportSize(path === "mcqs" ? {width:1280,height:800} : {width:390,height:844});
    await page.goto("/" + path);
    await page.getByRole("checkbox").check();
    const before = calls;
    const response = page.waitForResponse(res => res.url().endsWith("/api/study"), {timeout:65000});
    await button(title).click();
    const res = await response;
    const data = await res.json();
    console.log(path, res.status(), JSON.stringify(data));
    if (!res.ok()) { process.exitCode = 1; continue; }
    assert.ok(data.items.length);
    for (const [i,item] of data.items.entries()) {
      const quiz = path === "mcqs";
      if (quiz) {
        assert.equal(item.choices.length, 4);
        const option = item.choices.indexOf(item.answer);
        assert.ok(option >= 0);
        const options = page.getByRole("radio");
        assert.equal(await options.count(), 4);
        assert.ok(await button("Check answer").isDisabled());
        await options.nth((option + 1) % 4).check();
        await options.nth(option).check();
        assert.equal(await page.locator(".summary-item").count(), 0);
        await button("Check answer").click();
        assert.ok(await options.first().isDisabled());
      }
      else await button("Reveal answer").click();
      assert.ok([1, 2].includes(item.page));
      await page.locator(".summary-item p").first().waitFor();
      assert.equal(await page.locator(".summary-item p").first().textContent(), item.answer);
      await button("Page " + item.page).click();
      assert.match(await page.locator(".extracted-text").innerText(), item.page === 1 ? /Lake Orin/ : /Lake Vale/);
      await page.keyboard.press("Escape");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (i + 1 < data.items.length) await button(quiz ? "Next question" : "Next card").click();
    }
    if (path === "mcqs") await page.getByText(`Final score ${data.items.length} / ${data.items.length}`).waitFor();
    await button("Practice again").click();
    if (path === "mcqs") {
      const first = data.items[0];
      await page.getByRole("radio").nth((first.choices.indexOf(first.answer) + 1) % 4).check();
      await button("Check answer").click();
      await page.getByText("Incorrect. The correct answer is").waitFor();
      await page.getByText(`Score 0 / ${data.items.length}`, { exact: true }).waitFor();
    }
    assert.equal(calls - before, 1);
    console.log(path, "citations and practice passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
