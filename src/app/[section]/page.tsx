import { notFound } from "next/navigation";
import { Dashboard } from "@/components/dashboard/dashboard";
import type { NavigationItem } from "@/components/dashboard/data";

const sections: Record<string, NavigationItem> = {
  documents: "My Documents",
  chat: "AI Chat",
  summary: "PDF Summary",
  study: "Study Tools",
  mcqs: "Generate MCQs",
  flashcards: "Create Flashcards",
  settings: "Settings",
};

export default async function WorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ q?: string; document?: string }>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(sections, section)) notFound();
  const { q, document } = await searchParams;
  return <Dashboard key={`${section}:${q ?? ""}:${document ?? ""}`} active={sections[section]} initialQuery={q ?? ""} initialDocumentId={document} />;
}
