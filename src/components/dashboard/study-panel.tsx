"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileQuestion, Layers, LoaderCircle } from "lucide-react";
import { DocumentDetails } from "@/components/pdf/document-details";
import type { useDocuments } from "@/components/pdf/use-documents";
import { chunkPages } from "@/lib/rag/retrieval";
import { uniqueSummaryChunks } from "@/lib/summary/batching";
import { samplePassages, type StudyItem } from "@/lib/study";

export function StudyPanel({ title, library }: {
  title: "Generate MCQs" | "Create Flashcards";
  library: ReturnType<typeof useDocuments>;
}) {
  const quiz = title === "Generate MCQs";
  const Icon = quiz ? FileQuestion : Layers;
  const [id, setId] = useState("");
  const [consent, setConsent] = useState(false);
  const [items, setItems] = useState<StudyItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selected = library.documents.find(doc => doc.id === id) ?? library.documents[0];
  const chunks = useMemo(() => samplePassages(uniqueSummaryChunks(chunkPages(selected?.pageTexts ?? [], 0))), [selected]);
  const [source, setSource] = useState<number | null>(null);

  async function generate() {
    if (!consent || busy || !chunks.length) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/study", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: quiz ? "quiz" : "cards", chunks }),
      });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Generation failed. Please try again.");
      else setItems(data.items);
    } catch {
      setError("Could not reach the study service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="welcome"><h1>{title}</h1>
      <p>{quiz ? "Test yourself with up to five multiple-choice questions." : "Practice active recall with up to five flashcards."}</p>
    </div>
    {library.storageError ? <p role="alert" className="upload-error">{library.storageError}</p>
      : library.loading ? <p role="status">Loading documents…</p>
      : !selected ? <div className="empty-panel"><h2>Upload a PDF to start</h2>
        <Link className="primary-button" href="/documents">Go to My Documents</Link></div>
      : <section className="summary-panel">
        <div className="chat-toolbar">
          <label className="w-full">Document
            <select value={selected.id} disabled={busy} onChange={event => {
              setId(event.target.value); setConsent(false); setItems([]); setError("");
            }}>
              {library.documents.map(doc => <option key={doc.id} value={doc.id}>{doc.title}</option>)}
            </select>
          </label>
        </div>
        {items.length ? <Practice items={items} onSource={setSource} onReset={() => setItems([])} />
          : <div className="chat-form">
            {!chunks.length ? <p className="upload-error">This PDF has no extractable text. Choose another PDF.</p> : <>
              <label className="consent-label"><input type="checkbox" checked={consent} disabled={busy}
                onChange={event => setConsent(event.target.checked)} />
                I agree to send up to ten sampled PDF passages to Google Gemini.{quiz && " A temporary failure may trigger one retry."}</label>
              <button className="primary-button self-start" disabled={!consent || busy} onClick={generate}>
                {busy ? <LoaderCircle className="spinner" size={17} /> : <Icon size={17} />}
                {busy ? "Generating…" : title}
              </button>
            </>}
            {error && <p className="upload-error" role="alert">{error}</p>}
          </div>}
      </section>}
    {selected && source !== null && <DocumentDetails document={selected} initialPage={source} onClose={() => setSource(null)} />}
  </>;
}

function Practice({ items, onSource, onReset }: {
  items: StudyItem[]; onSource: (page: number) => void; onReset: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [selection, setSelection] = useState("");
  const item = items[index];
  const quiz = item.choices.length > 0;
  const answer = answers[index];
  const score = answers.filter((value, i) => value === items[i].answer).length;
  const last = index === items.length - 1;

  return <div className="mx-auto flex max-w-3xl flex-col gap-5 p-5 sm:p-8">
    <div className="flex justify-between text-sm font-semibold text-violet-800">
      <span>{quiz ? "Question" : "Card"} {index + 1} of {items.length}</span>
      {quiz && <span>Score {score} / {items.length}</span>}
    </div>
    <h2 aria-live="polite" className="text-xl font-semibold wrap-anywhere">{item.question}</h2>
    {quiz ? <fieldset className="grid gap-3" disabled={!!answer}>
      <legend className="sr-only">Select one answer</legend>
      {item.choices.map((choice, i) =>
      <label key={choice}
        className={`flex items-start gap-3 rounded-xl border p-4 wrap-anywhere ${answer && choice === item.answer
          ? "border-emerald-500 bg-emerald-50" : choice === answer ? "border-rose-400 bg-rose-50"
          : selection === choice ? "border-violet-600 bg-violet-50" : "border-slate-200"} ${answer ? "" : "cursor-pointer hover:border-violet-400"}`}>
        <input type="radio" name="choice" className="mt-1.5 accent-violet-700" checked={selection === choice} onChange={() => setSelection(choice)} />
        <span><strong>{String.fromCharCode(65 + i)}. </strong>{choice}</span>
      </label>)}</fieldset>
      : !answer && <button className="primary-button self-start" onClick={() => setAnswers([...answers, item.answer])}>Reveal answer</button>}
    {answer && <div className="summary-item" role="status">
      <strong>{quiz ? answer === item.answer ? "Correct" : "Incorrect. The correct answer is" : "Answer"}</strong>
      <p>{item.answer}</p>
      <button className="citation-button mt-3" onClick={() => onSource(item.page)}>Page {item.page}</button>
      {last && <p className="mt-3 font-semibold">{quiz ? `Final score ${score} / ${items.length}` : "All cards reviewed"}</p>}
    </div>}
    <div className="flex flex-wrap justify-between gap-3">
      <button className="secondary-button" onClick={onReset}>New set</button>
      {quiz && !answer && <button className="primary-button" disabled={!selection}
        onClick={() => setAnswers([...answers, selection])}>Check answer</button>}
      {answer && <button className="primary-button" onClick={() => {
        setSelection("");
        if (last) { setIndex(0); setAnswers([]); } else setIndex(index + 1);
      }}>{last ? "Practice again" : quiz ? "Next question" : "Next card"}</button>}
    </div>
  </div>;
}
