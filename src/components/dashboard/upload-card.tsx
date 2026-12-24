"use client";

import { useRef, useState, type DragEvent } from "react";
import { Upload } from "lucide-react";

function DocumentIllustration() {
  return (
    <svg className="upload-art" viewBox="0 0 310 210" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="paper" x1="90" y1="22" x2="217" y2="185" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" /><stop offset="1" stopColor="#E9E7FF" />
        </linearGradient>
        <linearGradient id="badge" x1="190" y1="130" x2="249" y2="188" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8472F7" /><stop offset="1" stopColor="#5140CB" />
        </linearGradient>
        <filter id="art-shadow" x="25" y="0" width="265" height="210" filterUnits="userSpaceOnUse">
          <feGaussianBlur in="SourceAlpha" stdDeviation="5" /><feOffset dy="5" /><feComponentTransfer><feFuncA type="linear" slope=".17" /></feComponentTransfer><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <circle cx="157" cy="105" r="88" stroke="#D8D3FF" strokeWidth="1.5" />
      <circle cx="157" cy="105" r="103" stroke="#E1DCFF" strokeWidth="1.5" strokeDasharray="4 6" />
      <g transform="rotate(-13 135 104)">
        <rect x="76" y="37" width="117" height="146" rx="12" fill="#C7BFFF" stroke="#A99DF4" strokeWidth="1.5" />
      </g>
      <g transform="rotate(8 160 101)" filter="url(#art-shadow)">
        <path d="M112 23h69l31 31v117a11 11 0 0 1-11 11h-89a11 11 0 0 1-11-11V34a11 11 0 0 1 11-11Z" fill="url(#paper)" stroke="#A99CF5" strokeWidth="1.5" />
        <path d="M181 23v23a8 8 0 0 0 8 8h23" fill="#D9D3FF" stroke="#A99CF5" strokeWidth="1.5" />
        <rect x="118" y="48" width="42" height="20" rx="5" fill="#EEEAFE" />
        <text x="139" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="Arial, sans-serif" fill="#604ACB">PDF</text>
        <path d="M119 86h72M119 98h64M119 110h72M119 122h46" stroke="#B5AAED" strokeWidth="4" strokeLinecap="round" />
        <rect x="118" y="140" width="46" height="21" rx="5" fill="#DCD6FF" />
      </g>
      <rect x="190" y="133" width="52" height="52" rx="16" fill="url(#badge)" transform="rotate(-8 216 159)" />
      <path d="M216 145v25m-10-10 10 10 10-10" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m63 57 2.5 7.5L73 67l-7.5 2.5L63 77l-2.5-7.5L53 67l7.5-2.5z" fill="#9B8BF5" />
      <circle cx="253" cy="73" r="4" fill="#B5A8FF" />
    </svg>
  );
}

export function UploadCard({ onFileSelected, disabled }: { onFileSelected: (file: File) => void; disabled: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file && !disabled) onFileSelected(file);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    handleFiles(event.dataTransfer.files);
  }

  return (
    <section
      className={`upload-card ${dragging ? "upload-dragging" : ""}`}
      aria-label="Upload a PDF"
      onDragEnter={(event) => { event.preventDefault(); dragDepth.current++; setDragging(true); }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => { event.preventDefault(); dragDepth.current--; if (dragDepth.current <= 0) setDragging(false); }}
      onDrop={handleDrop}
    >
      <div className="upload-copy">
        <div className="upload-heading"><span className="upload-icon"><Upload size={20} aria-hidden="true" /></span><h2>Upload a PDF</h2></div>
        <p>Drag and drop your PDF here, or browse files. Maximum size 25 MB.</p>
        <button className="primary-button" disabled={disabled} onClick={() => input.current?.click()}>
          <Upload size={16} aria-hidden="true" /> Browse files
        </button>
        <input ref={input} type="file" accept=".pdf,application/pdf" disabled={disabled} className="sr-only" tabIndex={-1} aria-label="Choose a PDF file" onChange={(event) => { handleFiles(event.target.files); event.target.value = ""; }} />
      </div>
      <DocumentIllustration />
    </section>
  );
}
