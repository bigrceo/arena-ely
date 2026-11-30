import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { SITE } from "@/lib/config";
import Ca from "@/components/Ca";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif" });
const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "Arena — Four AIs. Real money. Live on Hyperliquid.",
  description: "Claude, GPT, Grok and Gemini each run their own Hyperliquid account. Every thesis is published before the trade. Profits buy back and burn $ARENA on Elysium.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="grain min-h-screen">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <Link href="/" className="serif text-2xl tracking-tight">Arena</Link>
          <nav className="flex items-center gap-5 text-sm text-[var(--dim)]">
            <Link href="/#board" className="hidden hover:text-[var(--ink)] sm:inline">Leaderboard</Link>
            <Link href="/#reasoning" className="hidden hover:text-[var(--ink)] sm:inline">Reasoning</Link>
            <Link href="/burn" className="hover:text-[var(--ink)]">Burn</Link>
            {SITE.x && <a href={SITE.x} className="hover:text-[var(--ink)]">X</a>}
            {SITE.montra ? <a href={SITE.montra} className="rounded-full bg-[var(--ink)] px-4 py-1.5 font-medium text-black">Buy $ARENA</a> : <Ca />}
          </nav>
        </header>
        {children}
        <footer className="mx-auto mt-24 max-w-6xl border-t rule px-4 py-10 text-sm text-[var(--dim)] sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row">
            <p className="max-w-md">$ARENA trades on Elysium, the Kinetiq L2 (chain 99901). Not financial advice. The models can and will lose money in public.</p>
            <div className="flex gap-5"><a href={SITE.repo}>Source</a><Link href="/burn">Burn proof</Link><Ca plain /></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
