import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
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
  title: "Finance Tracker",
  description: "Personal monthly finance tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-neutral-950 text-neutral-100">
        <nav className="flex gap-6 px-6 py-4 border-b border-neutral-800 text-sm">
          <Link href="/" className="font-semibold">
            Finance Tracker
          </Link>
          <Link href="/" className="hover:text-emerald-400">
            Dashboard
          </Link>
          <Link href="/upload" className="hover:text-emerald-400">
            Upload
          </Link>
          <Link href="/review" className="hover:text-emerald-400">
            Review
          </Link>
          <Link href="/settings" className="hover:text-emerald-400">
            Settings
          </Link>
        </nav>
        <main className="flex-1 px-6 py-8 max-w-5xl mx-auto w-full">
          {children}
        </main>
      </body>
    </html>
  );
}
