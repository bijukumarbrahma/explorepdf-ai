import {
  BookOpen,
  FileQuestion,
  MessageCircle,
  Layers,
  LayoutDashboard,
  Files,
  Settings,
} from "lucide-react";

export const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "My Documents", icon: Files, href: "/documents" },
  { label: "AI Chat", icon: MessageCircle, href: "/chat" },
  { label: "Study Tools", icon: BookOpen, href: "/study" },
  { label: "Settings", icon: Settings, href: "/settings" },
] as const;

export type NavigationItem = (typeof navigation)[number]["label"] | "PDF Summary" | "Generate MCQs" | "Create Flashcards";

export const actions = [
  {
    title: "Summarize PDF",
    description: "Get the key takeaways",
    icon: BookOpen,
    color: "violet",
  },
  {
    title: "Ask Questions",
    description: "Explore your document",
    icon: MessageCircle,
    color: "blue",
  },
  {
    title: "Generate MCQs",
    description: "Test your knowledge",
    icon: FileQuestion,
    color: "amber",
  },
  {
    title: "Create Flashcards",
    description: "Study with active recall",
    icon: Layers,
    color: "rose",
  },
] as const;

export type StudyAction = (typeof actions)[number];
