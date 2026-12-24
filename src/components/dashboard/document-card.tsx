import Image from "next/image";
import { ArrowUpRight, FileText, Trash2 } from "lucide-react";
import type { LocalDocument } from "@/lib/pdf/types";

const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

export function DocumentCard({ document, onOpen, onDelete }: {
  document: LocalDocument;
  onOpen: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="document-card document-violet">
      <button className="document-open" onClick={onOpen}>
        <span className="document-preview" aria-hidden="true">
          {document.thumbnail ? (
            <Image className="real-thumbnail" src={document.thumbnail} alt="" width={420} height={600} unoptimized />
          ) : <FileText size={36} />}
          <span className="pdf-tag">PDF</span>
        </span>
        <span className="document-info">
          <span className="document-title">{document.title}</span>
          <span className="document-meta"><FileText size={14} aria-hidden="true" /> {document.pageCount} pages <span aria-hidden="true">·</span> {dateFormat.format(document.createdAt)}</span>
        </span>
        <ArrowUpRight className="document-arrow" size={17} aria-hidden="true" />
      </button>
      <button className="delete-card-button" onClick={onDelete} aria-label={`Delete ${document.title}`}><Trash2 size={16} aria-hidden="true" /></button>
    </article>
  );
}
