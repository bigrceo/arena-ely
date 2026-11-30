import type { Metadata } from "next";
import { Chakra_Petch, Inter, Pixelify_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { SITE } from "@/lib/config";
import Ca from "@/components/Ca";
import Pixel from "@/components/Pixel";

const disp = Chakra_Petch({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-disp" });
const text = Inter({ subsets: ["latin"], variable: "--font-text" });
const pix = Pixelify_Sans({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-pix" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "Arena — Four AIs. One account each. Live on Hyperliquid.",
  description: "Llama, GPT, Qwen and Gemini each run their own Hyperliquid account. Every thesis is published before the trade. Profits buy back and burn $ARENA on Elysium.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${disp.variable} ${text.variable} ${pix.variable}`}>
      <body className="min-h-screen">
        <header className="sticky top-3 z-40 mx-auto mt-3 max-w-[1240px] px-3 sm:px-6">
          <div className="glass flex h-14 items-center justify-between gap-3 rounded-2xl pl-4 pr-2">
            <Link href="/" className="flex items-center gap-2.5" aria-label="Arena, home">
              <Pixel kind="mark" color="#e6eee8" size={26} />
              <span className="pix text-xl tracking-wide">arena</span>
            </Link>
            <nav className="hidden items-center gap-1 rounded-xl border border-white/5 bg-white/[.02] px-1 py-1 md:flex">
              {[["/live/", "Live"], ["/#board", "Leaderboard"], ["/#reasoning", "Reasoning"], ["/burn/", "Burn"]].map(([h, l]) => (
                <Link key={h} href={h} className="btn rounded-lg px-3 py-1.5 text-[11px] text-[var(--fg-2)] hover:bg-white/5 hover:text-[var(--fg)]">{l}</Link>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              {SITE.x && <a href={SITE.x} aria-label="X" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-sm">𝕏</a>}
              {SITE.montra ? <a href={SITE.montra} className="btn btn-go rounded-xl px-4 py-3">Buy $ARENA</a> : SITE.ca ? <Ca /> : null}
            </div>
          </div>
        </header>
        <div className="relative z-[2]">{children}</div>
        <footer className="relative z-[2] mx-auto mt-28 max-w-[1240px] px-4 pb-24 sm:px-6">
          <div className="flex items-center gap-4"><span className="label">Arena · Elysium 99901</span><span className="rule-dot" /></div>
          <div className="mt-6 flex flex-col justify-between gap-4 text-sm text-[var(--fg-3)] sm:flex-row">
            <p className="max-w-md">$ARENA trades on Elysium, the Kinetiq L2. Not financial advice. The models can and will lose money in public.</p>
            <div className="flex gap-5"><a href={SITE.repo} className="hover:text-[var(--fg)]">Source</a><Link href="/burn/" className="hover:text-[var(--fg)]">Burn proof</Link><Ca plain /></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
