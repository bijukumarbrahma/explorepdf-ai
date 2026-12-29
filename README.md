# ExplorePDF AI

A local-first PDF learning workspace built with Next.js, TypeScript, Tailwind CSS, Lucide, PDF.js, IndexedDB and the Vercel AI SDK.

## Run locally

Install Node.js 22.13 or newer and npm, then run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Chat with PDF

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/api-keys). Add it to `.env.local` and restart the development server

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_key_here
```

The key is read by the server route. Open AI Chat, choose a locally stored PDF, acknowledge the data notice and ask a question. You can also open a document and choose Chat with this PDF.

The browser splits extracted text into overlapping, page-specific chunks and ranks them with BM25. Up to five chunks, totaling at most 15,000 characters, are sent with the question and sometimes the previous question to the Next.js chat route. The route calls Gemini 3.5 Flash-Lite through the direct Google AI SDK provider. The application resolves returned chunk IDs to their original page numbers. Select a page reference to inspect its extracted text.

Chat history is stored in browser session storage per document. PDFs and extracted text remain in IndexedDB. Google receives the selected excerpts when chat is used. Google pricing and free-tier terms can change. See [Google pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite).

## Server fallback

Each generation uses the primary model first. A rate limit, transient error or incomplete response can trigger one backup attempt within the same 45-second deadline. The backup uses the existing credential unless an authorized alternate credential is configured as AI_BACKUP_KEY on the server. Keys in the same project share quotas. This does not increase the context window.

## PDF summaries

Choose **Summarize PDF** on the dashboard or open a document and select **Summarize this PDF**. Select a stored document, review the estimated request count and acknowledge the Google data-sharing notice before generating.

Long documents are summarized in batches of up to five passages. Intermediate notes are combined in further passes. The result includes a summary, key takeaways and important concepts with links to source pages. Each pass uses the existing Gemini integration and may incur API charges.

## PDF workflow

Browse for or drag in one PDF up to 25 MB. PDF.js extracts text and renders a first-page thumbnail locally. Open a card to inspect its text or delete it with the trash button and confirmation dialog. Clearing browser site data removes local documents. Password-protected PDFs require an unlocked copy. Image-only scans need OCR, which is outside this phase.

## Project structure

- `src/app/` contains App Router pages and the chat route.
- `src/components/dashboard/`, `pdf/` and `chat/` contain interface components.
- `src/lib/pdf/` and `storage/` contain PDF processing and IndexedDB operations.
- `src/lib/rag/` contains chunking, BM25 and citation resolution.
- `src/lib/ai/` contains the Gemini integration.
- `scripts/copy-pdf-assets.mjs` copies matching PDF.js assets before development and builds.
- `.agents/` and `skills-lock.json` contain installed skills.

## Checks

To test the public ExplorePDF AI deployment with Google Chrome installed, run `npm run test:study:live`. This optional check creates a two-page sample PDF in memory, uploads it in an isolated session and normally uses two live Gemini requests against the production quota. Each tool can make one fallback attempt on temporary failures, for a maximum of four requests across both tools. It prints the generated items for manual review. The regular checks below do not call Gemini.

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run test:smoke
```

Run `npm start` after building to serve the production build. Supabase, authentication and OCR remain outside the current scope.
