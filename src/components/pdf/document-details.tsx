"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { LocalDocument } from "@/lib/pdf/types";
import { PreviewDialog } from "@/components/dashboard/preview-dialog";

export function DocumentDetails({ document, onClose, initialPage = 1 }: { document: LocalDocument; onClose: () => void; initialPage?: number }) {
  const [page, setPage] = useState(Math.max(0, Math.min(document.pageCount - 1, initialPage - 1)));
  return (
    <PreviewDialog title={document.title} onClose={onClose}>
      {document.thumbnail ? (
        <Image className="detail-thumbnail" src={document.thumbnail} alt="First page preview" width={420} height={600} unoptimized />
      ) : null}
      <p>{document.pageCount} pages · Extracted text</p>
      <div className="page-controls">
        <button className="icon-button" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous text page"><ChevronLeft size={18} /></button>
        <span>Page {page + 1} of {document.pageCount}</span>
        <button className="icon-button" disabled={page >= document.pageCount - 1} onClick={() => setPage(page + 1)} aria-label="Next text page"><ChevronRight size={18} /></button>
      </div>
      <div className="extracted-text" tabIndex={0} aria-label="Extracted page text">
        {document.pageTexts[page] || "No selectable text on this page. Scanned pages require OCR, which is not available here."}
      </div>
      <Link className="text-link detail-chat-link" href={`/chat?document=${encodeURIComponent(document.id)}`}>Chat with this PDF →</Link>
      <Link className="text-link detail-chat-link" href={`/summary?document=${encodeURIComponent(document.id)}`}>Summarize this PDF →</Link>
    </PreviewDialog>
  );
}
