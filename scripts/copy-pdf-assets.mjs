import { cp, mkdir } from "node:fs/promises";
import path from "node:path";

// Serve the worker and supporting files from the same PDF.js version as the API.
const source = path.join(process.cwd(), "node_modules", "pdfjs-dist");
const target = path.join(process.cwd(), "public", "pdfjs");
await mkdir(target, { recursive: true });
await cp(path.join(source, "build", "pdf.worker.min.mjs"), path.join(target, "pdf.worker.min.mjs"));
for (const folder of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  await cp(path.join(source, folder), path.join(target, folder), { recursive: true });
}
