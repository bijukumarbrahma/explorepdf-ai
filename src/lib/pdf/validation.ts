export const MAX_PDF_BYTES = 25 * 1024 * 1024;

export function validatePdf(file: File): void {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Choose a PDF file with a .pdf extension.");
  }
  if (file.size === 0) throw new Error("This file is empty. Choose another PDF.");
  if (file.size > MAX_PDF_BYTES) throw new Error("This PDF exceeds the 25 MB limit.");
}

export function validatePdfHeader(bytes: Uint8Array): void {
  const header = new TextDecoder().decode(bytes.subarray(0, 1024));
  if (!header.includes("%PDF-")) throw new Error("This file does not contain a valid PDF header.");
}
