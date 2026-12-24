import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ExplorePDF AI",
  description: "An AI-powered workspace for PDF learning and analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
