"use client";

import { useState } from "react";
import { PreviewDialog } from "@/components/dashboard/preview-dialog";
import type { LocalDocument } from "@/lib/pdf/types";

export function DeleteDialog({ document, onClose, onDelete }: {
  document: LocalDocument;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    try {
      await onDelete(document.id);
      onClose();
    } catch {
      setError("Could not delete this document from local storage. Please try again.");
      setBusy(false);
    }
  }

  return (
    <PreviewDialog title="Delete document?" onClose={onClose} footer={
      <div className="dialog-actions">
        <button className="secondary-button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="danger-button" disabled={busy} onClick={confirm}>{busy ? "Deleting…" : "Delete document"}</button>
      </div>
    }>
      <p>Remove <strong className="file-name">{document.title}</strong> and its extracted text from this browser? This cannot be undone.</p>
      {error ? <p className="upload-error" role="alert">{error}</p> : null}
    </PreviewDialog>
  );
}
