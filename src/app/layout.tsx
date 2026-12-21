import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Anton, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

/*
 * Fonts are downloaded at build time and self-hosted, so the display face never
 * falls back to a system font and glyph spacing stays identical everywhere.
 */
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "IMPOSTER — Everyone knows something.",
  description:
    "A pass-and-play social deduction party game. Everyone gets a secret word. Someone gets a close cousin of it.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#151719",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable} ${jetbrains.variable}`}>
      <body className="bg-ink text-paper antialiased">{children}</body>
    </html>
  );
}
