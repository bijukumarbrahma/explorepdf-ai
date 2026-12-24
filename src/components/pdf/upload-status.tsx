import type { ProcessingProgress } from "@/lib/pdf/types";

export function UploadStatus({ progress, error }: { progress: ProcessingProgress | null; error: string }) {
  if (error) return <p className="upload-error" role="alert">{error}</p>;
  if (!progress) return null;
  return (
    <div className="upload-status" role="status" aria-live="polite">
      <div className="progress-label"><span>{progress.message}</span><strong>{progress.percent}%</strong></div>
      <progress max={100} value={progress.percent} aria-label="PDF processing progress" />
    </div>
  );
}
