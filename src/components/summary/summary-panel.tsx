"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, FileText, LoaderCircle } from "lucide-react";
import type { LocalDocument } from "@/lib/pdf/types";
import type { PdfSummary, SummaryItem } from "@/lib/summary/types";
import { chunkPages } from "@/lib/rag/retrieval";
import { summaryRequestCount, uniqueSummaryChunks } from "@/lib/summary/batching";
import { generatePdfSummary } from "@/lib/summary/generate";
import { DocumentDetails } from "@/components/pdf/document-details";

export function SummaryPanel({ documents, loading, storageError, initialDocumentId }: {
  documents: LocalDocument[];
  loading: boolean;
  storageError: string;
  initialDocumentId?: string;
}) {
  const [selectedId, setSelectedId] = useState(initialDocumentId ?? "");
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState<PdfSummary | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [sourcePage, setSourcePage] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  const selected = documents.find((document) => document.id === selectedId) ?? documents[0];
  const count = useMemo(() => summaryRequestCount(uniqueSummaryChunks(chunkPages(selected?.pageTexts ?? [], 0))), [selected]);

  useEffect(() => () => controller.current?.abort(), []);

  async function generate() {
    if (!selected || !consent || running || !count) return;
    const current = new AbortController();
    controller.current = current;
    setRunning(true);
    setCompleted(0);
    setResult(null);
    setError("");
    try {
      const summary = await generatePdfSummary(selected.pageTexts, current.signal, setCompleted);
      setResult(summary);
    } catch (cause) {
      if (!current.signal.aborted) setError(cause instanceof Error ? cause.message : "Summary generation failed.");
    } finally {
      setRunning(false);
      controller.current = null;
    }
  }

  function renderItem(item: SummaryItem, key: string | number) {
    return (
      <div className="summary-item" key={key}>
        <p>{item.text}</p>
        <div className="citation-list">
          {[...new Set(item.citations.map((citation) => citation.page))].map((page) => (
            <button className="citation-button" key={page} onClick={() => setSourcePage(page)}>Page {page}</button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="welcome"><h1>Summarize PDF</h1><p>Turn your document into a concise study overview.</p></div>
      {storageError ? <p className="upload-error" role="alert">{storageError}</p> : null}
      {loading ? <p role="status">Loading documents…</p> : !selected ? (
        <div className="empty-panel"><span className="action-icon"><FileText size={21} aria-hidden="true" /></span>
          <h2>Upload a PDF to start</h2><p>Your local documents will appear here.</p>
          <Link className="primary-button" href="/documents">Go to My Documents</Link>
        </div>
      ) : (
        <>
          <section className="summary-panel" aria-label="Summary settings">
            <div className="chat-toolbar">
              <label>Document
                <select value={selected.id} disabled={running} onChange={(event) => {
                  setSelectedId(event.target.value); setResult(null); setError(""); setCompleted(0); setConsent(false);
                }}>
                  {documents.map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}
                </select>
              </label>
              <Link className="text-link" href={{ pathname: "/chat", query: { document: selected.id } }}>Chat with PDF</Link>
            </div>
            <div className="chat-form">
              <p className="summary-info">{count ? `This summary may use about ${count} Gemini request${count === 1 ? "" : "s"}.` : "This PDF has no extractable text. Image-only pages require OCR."}</p>
              <label className="consent-label"><input type="checkbox" checked={consent} disabled={running} onChange={(event) => setConsent(event.target.checked)} /> I understand that PDF excerpts and intermediate summaries are sent to Google Gemini.</label>
              <div className="summary-actions">
                <button className="primary-button" disabled={!consent || running || !count} onClick={generate}>
                  {running ? <LoaderCircle className="spinner" size={17} aria-hidden="true" /> : <BookOpen size={17} aria-hidden="true" />}
                  {running ? "Generating…" : "Generate summary"}
                </button>
                {running ? <button className="secondary-button" onClick={() => controller.current?.abort()}>Cancel</button> : null}
              </div>
              {running ? <div className="upload-status" role="status"><div className="progress-label">Completed {completed} of about {count} requests</div><progress value={completed} max={count} aria-label="Summary progress" /></div> : null}
              {error ? <p className="upload-error" role="alert">{error}</p> : null}
            </div>
          </section>
          {result ? (
            <section className="summary-results" aria-label="Generated summary">
              <div className="section-heading"><div><h2>Document summary</h2><p>Generated from your PDF text.</p></div></div>
              {renderItem(result.summary, "summary")}
              <h2>Key takeaways</h2>
              {result.takeaways.map((item, index) => renderItem(item, index))}
              <h2>Important concepts</h2>
              {result.concepts.map((item, index) => renderItem(item, index))}
            </section>
          ) : null}
        </>
      )}
      {selected && sourcePage !== null ? <DocumentDetails document={selected} initialPage={sourcePage} onClose={() => setSourcePage(null)} /> : null}
    </>
  );
}
