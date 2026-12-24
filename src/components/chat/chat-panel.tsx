"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUp, BookOpen, FileText, LoaderCircle, MessageCircle, Trash2 } from "lucide-react";
import { chunkPages, retrieveChunks } from "@/lib/rag/retrieval";
import type { LocalDocument } from "@/lib/pdf/types";
import type { ChatHistory, ChatMessage, Citation } from "@/lib/chat/types";
import { DocumentDetails } from "@/components/pdf/document-details";
import { SummaryPanel } from "@/components/summary/summary-panel";

const SESSION_KEY = "explorepdf-chat-session";

export function ChatPanel({ documents, loading, storageError, initialDocumentId }: {
  documents: LocalDocument[];
  loading: boolean;
  storageError: string;
  initialDocumentId?: string;
}) {
  const [selectedId, setSelectedId] = useState(initialDocumentId ?? "");
  const [history, setHistory] = useState<ChatHistory>({});
  const historyRef = useRef<ChatHistory>({});
  const [question, setQuestion] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sourcePage, setSourcePage] = useState<number | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [view, setView] = useState<"chat" | "summary">("chat");
  const conversation = useRef<HTMLDivElement>(null);
  const selected = documents.find((doc) => doc.id === selectedId) ?? documents[0];
  const messages = selected ? history[selected.id] ?? [] : [];
  const chunks = useMemo(() => chunkPages(selected?.pageTexts ?? []), [selected]);

  useEffect(() => {
    if (view === "chat" && conversation.current) {
      conversation.current.scrollTop = conversation.current.scrollHeight;
    }
  }, [messages.length, pending, selected?.id, view]);

  useEffect(() => {
    // Wait until the browser is mounted before reading session storage.
    queueMicrotask(() => {
      try {
        const saved = sessionStorage.getItem(SESSION_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ChatHistory;
          historyRef.current = parsed;
          setHistory(parsed);
        }
      } catch {
        setError("Session history could not be restored in this browser.");
      }
      setSessionReady(true);
    });
  }, []);

  function updateHistory(id: string, next: ChatMessage[]) {
    const updated = { ...historyRef.current, [id]: next.slice(-30) };
    historyRef.current = updated;
    setHistory(updated);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(updated));
    } catch {
      setError("Chat history is available on this page, but could not be saved for refresh.");
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!selected || !text || !consent || pending || !sessionReady) return;
    const docId = selected.id;
    const previous = historyRef.current[docId] ?? [];
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", text };
    const next = [...previous, userMessage];
    updateHistory(docId, next);
    setQuestion("");
    setError("");
    const lastQuestion = [...previous].reverse().find((message) => message.role === "user")?.text ?? "";
    const isFollowUp = text.split(/\s+/).length < 5;
    const retrieved = retrieveChunks(chunks, isFollowUp ? `${text} ${lastQuestion}` : text);
    if (!retrieved.length) {
      updateHistory(docId, [...next, { id: crypto.randomUUID(), role: "assistant", text: "No matching passages were found. Try using terms from the document." }]);
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, previousQuestion: isFollowUp ? lastQuestion : undefined, chunks: retrieved }),
      });
      const result = await response.json() as { answer?: string; citations?: Citation[]; error?: string };
      if (!response.ok || typeof result.answer !== "string") throw new Error(result.error ?? "The chat request failed. Please try again.");
      updateHistory(docId, [...next, { id: crypto.randomUUID(), role: "assistant", text: result.answer, citations: result.citations ?? [] }]);
    } catch (cause) {
      updateHistory(docId, previous);
      setQuestion(text);
      setError(cause instanceof Error ? cause.message : "The chat request failed. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {!selected ? <div className="welcome"><h1>Chat with PDF</h1><p>Ask questions grounded in your document.</p></div> : null}
      {storageError ? <p className="upload-error" role="alert">{storageError}</p> : null}
      {loading ? <p role="status">Loading documents…</p> : !selected ? (
        <div className="empty-panel"><span className="action-icon"><FileText size={21} aria-hidden="true" /></span>
          <h2>Upload a PDF to start</h2><p>Your local documents will appear here.</p>
          <Link className="primary-button" href="/documents">Go to My Documents</Link>
        </div>
      ) : (
        <section className="pdf-workspace" aria-label="PDF workspace">
          <header className="pdf-workspace-header">
            <div className="pdf-workspace-heading">
              <span className="pdf-workspace-icon"><FileText size={23} aria-hidden="true" /></span>
              <div><h1>Chat with PDF</h1><p>Explore your document with AI</p></div>
            </div>
            <label className="pdf-workspace-select"><span>Selected PDF</span>
              <select value={selected.id} disabled={pending} onChange={(event) => { setSelectedId(event.target.value); setError(""); setQuestion(""); setView("chat"); }}>
                {documents.map((doc) => <option value={doc.id} key={doc.id}>{doc.title}</option>)}
              </select>
            </label>
          </header>
          <div className="pdf-workspace-nav">
            <div className="pdf-view-switch" aria-label="Workspace view">
              <button aria-pressed={view === "chat"} onClick={() => setView("chat")}><MessageCircle size={16} aria-hidden="true" /> Chat</button>
              <button aria-pressed={view === "summary"} onClick={() => setView("summary")}><BookOpen size={16} aria-hidden="true" /> Summary</button>
            </div>
            <button className="primary-button" onClick={() => setView("summary")}><BookOpen size={16} aria-hidden="true" /> Summarize PDF</button>
          </div>
          <div className="pdf-chat-view" hidden={view !== "chat"}>
          <div className="pdf-chat-tools"><button className="secondary-button" disabled={pending || !messages.length} onClick={() => { updateHistory(selected.id, []); setError(""); }}><Trash2 size={16} aria-hidden="true" /> Clear chat</button></div>
          <div className="chat-messages" ref={conversation} aria-live="polite">
            {!messages.length ? <div className="chat-empty"><MessageCircle size={26} aria-hidden="true" /><strong>Ask your first question</strong><p>Try asking about a topic or definition in this PDF.</p></div> : messages.map((message) => (
              <div key={message.id} className={`chat-message chat-${message.role}`}>
                <strong>{message.role === "user" ? "You" : "ExplorePDF AI"}</strong>
                <p>{message.text}</p>
                {message.citations?.length ? <div className="citation-list">{[...new Set(message.citations.map((citation) => citation.page))].map((page) => (
                  <button key={page} className="citation-button" onClick={() => setSourcePage(page)}>Page {page}</button>
                ))}</div> : null}
              </div>
            ))}
            {pending ? <p className="chat-loading" role="status"><LoaderCircle size={18} className="spinner" aria-hidden="true" /> Finding an answer…</p> : null}
          </div>
          <form className="chat-form" onSubmit={send}>
            <label className="consent-label"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /> I understand that my question, relevant PDF excerpts and sometimes my previous question are sent to Google Gemini.</label>
            {!chunks.length ? <p className="upload-error">This PDF has no extractable text. Scanned pages require OCR, which is unavailable.</p> : null}
            {error ? <p className="upload-error" role="alert">{error}</p> : null}
            <div className="chat-input-row">
              <input aria-label="Question about this PDF" placeholder="Ask a question about this PDF…" value={question} maxLength={2000} onChange={(event) => setQuestion(event.target.value)} disabled={pending || !chunks.length} />
              <button className="primary-button" type="submit" disabled={!question.trim() || !consent || pending || !chunks.length || !sessionReady}><ArrowUp size={18} aria-hidden="true" /> Send</button>
            </div>
          </form>
          </div>
          <div className="pdf-summary-view" hidden={view !== "summary"} key={selected.id}>
            <SummaryPanel documents={[selected]} loading={false} storageError="" initialDocumentId={selected.id} embedded />
          </div>
        </section>
      )}
      {selected && sourcePage !== null ? <DocumentDetails document={selected} initialPage={sourcePage} onClose={() => setSourcePage(null)} /> : null}
    </>
  );
}
