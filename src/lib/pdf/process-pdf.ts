import type { LocalDocument, ProcessingProgress } from "./types";
import { validatePdf, validatePdfHeader } from "./validation";

function readFile(file: File, report: (progress: ProcessingProgress) => void): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        report({ percent: Math.round(15 * event.loaded / event.total), message: "Reading PDF locally" });
      }
    };
    reader.onerror = () => reject(new Error("The file could not be read. Please select it again."));
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.readAsArrayBuffer(file);
  });
}

export async function processPdf(
  file: File,
  report: (progress: ProcessingProgress) => void,
): Promise<LocalDocument> {
  validatePdf(file);
  report({ percent: 0, message: "Reading PDF locally" });
  const bytes = await readFile(file, report);
  validatePdfHeader(bytes);
  report({ percent: 15, message: "Opening PDF" });

  // Import only in the browser. The matching worker is copied by the setup script.
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({
    data: bytes,
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
    iccUrl: "/pdfjs/iccs/",
  });
  // Avoid leaving the loading promise waiting for a password prompt.
  const passwordError = new Error("This PDF requires a password. Please use an unlocked copy.");
  passwordError.name = "PasswordRequired";
  const passwordPrompt = new Promise<never>((_, reject) => {
    task.onPassword = () => reject(passwordError);
  });

  try {
    const pdf = await Promise.race([task.promise, passwordPrompt]);
    const pageTexts: string[] = [];
    let thumbnail: string | null = null;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      pageTexts.push(content.items.map((item) =>
        "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""
      ).join("").trim());
      if (number === 1) {
        report({ percent: 20, message: "Rendering first-page preview" });
        const original = page.getViewport({ scale: 1 });
        const scale = Math.min(420 / original.width, 600 / original.height);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        thumbnail = canvas.toDataURL("image/png");
        canvas.width = 0;
        canvas.height = 0;
      }
      page.cleanup();
      report({
        percent: 20 + Math.round(70 * number / pdf.numPages),
        message: `Extracting text · page ${number} of ${pdf.numPages}`,
      });
    }
    return {
      id: crypto.randomUUID(),
      title: file.name,
      createdAt: Date.now(),
      size: file.size,
      pageCount: pdf.numPages,
      pageTexts,
      thumbnail,
    };
  } catch (error) {
    if (error instanceof Error && (error.name === "PasswordRequired" || error.name === "PasswordException")) {
      throw passwordError;
    }
    throw new Error("The PDF could not be processed. It may be damaged or unsupported.");
  } finally {
    await task.destroy().catch(() => {});
  }
}
