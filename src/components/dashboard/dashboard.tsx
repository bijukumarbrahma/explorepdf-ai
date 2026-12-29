"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Search, ArrowRight, LayoutGrid, Sparkles, FileText } from "lucide-react";
import { Brand } from "./brand";
import { Sidebar } from "./sidebar";
import { UploadCard } from "./upload-card";
import { QuickActions } from "./quick-actions";
import { DocumentCard } from "./document-card";
import { StudyPanel } from "./study-panel";
import { type NavigationItem, type StudyAction } from "./data";
import { useDocuments } from "@/components/pdf/use-documents";
import { UploadStatus } from "@/components/pdf/upload-status";
import { DocumentDetails } from "@/components/pdf/document-details";
import { DeleteDialog } from "@/components/pdf/delete-dialog";
import type { LocalDocument } from "@/lib/pdf/types";
import { ChatPanel } from "@/components/chat/chat-panel";
import { SummaryPanel } from "@/components/summary/summary-panel";

type Preview =
  | { kind: "document" | "delete"; document: LocalDocument };

export function Dashboard({ active = "Dashboard", initialQuery = "", initialDocumentId }: { active?: NavigationItem; initialQuery?: string; initialDocumentId?: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [preview, setPreview] = useState<Preview | null>(null);
  const library = useDocuments();
  const router = useRouter();
  const filtered = library.documents.filter((document) =>
    document.title.toLowerCase().includes(query.trim().toLowerCase())
  );
  const busy = library.progress !== null && library.progress.percent < 100;

  function selectAction(action: StudyAction) {
    if (action.title === "Ask Questions") router.push("/chat");
    else if (action.title === "Summarize PDF") router.push("/summary");
    else router.push(action.title === "Generate MCQs" ? "/mcqs" : "/flashcards");
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active === "Dashboard" || active === "My Documents") {
      document.getElementById("documents-heading")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push(`/documents?q=${encodeURIComponent(query)}`);
    }
  }

  function uploadArea() {
    return (
      <div className="upload-area">
        <UploadCard onFileSelected={library.upload} disabled={busy || library.loading} />
        <UploadStatus progress={library.progress} error={library.uploadError} />
      </div>
    );
  }

  function documentSection(recent: boolean) {
    const items = recent && !query ? filtered.slice(0, 6) : filtered;
    return (
      <section aria-labelledby="documents-heading">
        <div className="section-heading">
          <div>
            <h2 id="documents-heading">{recent ? "Recent documents" : "Document library"}</h2>
            <p>{recent ? "Pick up where you left off." : "Your PDFs stored in this browser."}</p>
          </div>
          {recent ? <Link href="/documents" className="text-link">View all <ArrowRight size={16} aria-hidden="true" /></Link> : null}
        </div>
        {library.storageError ? (
          <div className="storage-notice" role="alert">
            <span>{library.storageError}</span>
            <button className="secondary-button" onClick={library.retryStorage}>Retry</button>
          </div>
        ) : library.loading ? <p role="status">Loading local documents…</p>
          : items.length ? (
            <div className="document-grid">
              {items.map((document) => (
                <DocumentCard key={document.id} document={document}
                  onOpen={() => setPreview({ kind: "document", document })}
                  onDelete={() => setPreview({ kind: "delete", document })} />
              ))}
            </div>
          ) : (
            <div className="empty-library" role="status">
              <span className="action-icon"><FileText size={21} aria-hidden="true" /></span>
              <div><strong>{query ? "No matching documents" : "Your library is ready"}</strong>
                <p>{query ? "Try another document title." : "Upload a PDF to see its preview and extracted text here."}</p></div>
            </div>
          )}
      </section>
    );
  }

  if (active === "AI Chat" || active === "PDF Summary" || active === "Generate MCQs" || active === "Create Flashcards") {
    const panelProps = { documents: library.documents, loading: library.loading, storageError: library.storageError, initialDocumentId };
    return (
      <div className="tool-page">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="tool-bar">
          <Link href="/" className="text-link"><ArrowLeft size={17} aria-hidden="true" /> Dashboard</Link>
          <Brand />
          <Link href="/documents" className="text-link"><FileText size={16} aria-hidden="true" /> My Documents</Link>
        </header>
        <main id="main-content" className="tool-content">
          {active === "AI Chat" ? <ChatPanel {...panelProps} />
            : active === "PDF Summary" ? <SummaryPanel {...panelProps} />
            : <StudyPanel title={active} library={library} />}
        </main>
      </div>
    );
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Sidebar active={active} open={menuOpen} onToggle={() => setMenuOpen(!menuOpen)} onNavigate={() => setMenuOpen(false)} />
      <div className="workspace-body">
        <header className="topbar">
          <div className="breadcrumb"><LayoutGrid size={17} aria-hidden="true" /><span>Workspace</span><ChevronRight size={15} aria-hidden="true" /><strong>{active}</strong></div>
          <form className="search-box" role="search" onSubmit={search}>
            <Search size={18} aria-hidden="true" />
            <input type="search" name="q" aria-label="Search documents" placeholder="Search documents…" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
          </form>
        </header>
        <main id="main-content" className="main-content">
          {active === "Dashboard" ? (
            <>
              <div className="welcome"><h1>What would you like to explore today?</h1><p>Your workspace for reading, understanding, and studying PDFs.</p></div>
              {uploadArea()}
              <QuickActions onSelect={selectAction} />
              {documentSection(true)}
            </>
          ) : active === "My Documents" ? (
            <>
              <div className="welcome"><h1>My Documents</h1><p>Your local document library.</p></div>
              {uploadArea()}
              {documentSection(false)}
            </>
          ) : (
            <>
              <div className="welcome"><h1>{active}</h1><p>Your {active.toLowerCase()} workspace.</p></div>
              {active === "Study Tools" ? <QuickActions onSelect={selectAction} /> : (
                <div className="empty-panel">
                  <span className="action-icon"><Sparkles size={21} aria-hidden="true" /></span>
                  <h2>{active} is coming later</h2>
                  <p>This section is a frontend preview. Explore the dashboard in the meantime.</p>
                  <Link href="/" className="primary-button">Back to dashboard</Link>
                </div>
              )}
            </>
          )}
        </main>
      </div>
      {preview?.kind === "document" ? (
        <DocumentDetails document={preview.document} onClose={() => setPreview(null)} />
      ) : preview?.kind === "delete" ? (
        <DeleteDialog document={preview.document} onClose={() => setPreview(null)} onDelete={library.remove} />
      ) : null}
    </div>
  );
}
