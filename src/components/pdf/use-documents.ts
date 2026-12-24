"use client";

import { useEffect, useRef, useState } from "react";
import { processPdf } from "@/lib/pdf/process-pdf";
import type { LocalDocument, ProcessingProgress } from "@/lib/pdf/types";
import { deleteDocument, listDocuments, saveDocument } from "@/lib/storage/documents";

export function useDocuments() {
  const [documents, setDocuments] = useState<LocalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [progress, setProgress] = useState<ProcessingProgress | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let active = true;
    listDocuments().then(
      (items) => { if (active) { setDocuments(items); setStorageError(""); setLoading(false); } },
      () => { if (active) { setStorageError("Local storage could not be opened. Check your browser storage settings and retry."); setLoading(false); } },
    );
    return () => { active = false; };
  }, []);

  async function retryStorage() {
    setLoading(true);
    try {
      setDocuments(await listDocuments());
      setStorageError("");
    } catch {
      setStorageError("Local storage could not be opened. Check your browser storage settings and retry.");
    } finally {
      setLoading(false);
    }
  }

  async function upload(file: File) {
    if (busy.current) return;
    busy.current = true;
    setUploadError("");
    try {
      const document = await processPdf(file, setProgress);
      setProgress({ percent: 95, message: "Saving to this browser" });
      try {
        await saveDocument(document, file);
      } catch {
        throw new Error("The PDF was processed, but local storage could not save it. Free browser storage or check your settings and try again.");
      }
      setDocuments((items) => [document, ...items]);
      setStorageError("");
      setProgress({ percent: 100, message: "Saved to this browser" });
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "The PDF could not be processed. Please try again.");
      setProgress(null);
    } finally {
      busy.current = false;
    }
  }

  async function remove(id: string): Promise<void> {
    await deleteDocument(id);
    setDocuments((items) => items.filter((item) => item.id !== id));
  }

  return { documents, loading, storageError, uploadError, progress, upload, remove, retryStorage };
}
