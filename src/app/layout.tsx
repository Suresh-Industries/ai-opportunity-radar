import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "AI Opportunity Radar — Discover Opportunities Before Everyone Else",
    template: "%s | AI Opportunity Radar",
  },
  description:
    "Your intelligent opportunity discovery platform. Discover scholarships, jobs, startup opportunities, business ideas, grants, and emerging market gaps in one place.",
  keywords: [
    "AI Opportunity Radar",
    "opportunity discovery",
    "scholarships",
    "remote jobs",
    "market gaps",
    "grants",
    "startup ideas",
  ],
  openGraph: {
    title: "AI Opportunity Radar",
    description: "Discover Opportunities Before Everyone Else.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full bg-[#09090B] text-[#FAFAFA] flex flex-col selection:bg-[#6366F1]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
