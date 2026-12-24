export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <path d="M12 7h12l7 7v19H12z" stroke="white" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M24 7v8h7M17 21h9M17 26h7" stroke="white" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>ExplorePDF <span className="brand-ai">AI</span></span>
    </div>
  );
}
