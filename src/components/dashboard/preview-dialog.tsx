"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function PreviewDialog({ title, children, onClose, footer }: { title: string; children: React.ReactNode; onClose: () => void; footer?: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);
  return (
    <dialog ref={dialog} className="preview-dialog" onClose={onClose} aria-labelledby="dialog-title">
      <div className="dialog-heading">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon-button" aria-label="Close dialog" onClick={() => dialog.current?.close()}><X size={19} /></button>
      </div>
      <div className="dialog-content">{children}</div>
      {footer ?? <button className="primary-button" onClick={() => dialog.current?.close()}>Got it</button>}
    </dialog>
  );
}
