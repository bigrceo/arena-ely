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
              <a href={SITE.repo} target="_blank" rel="noopener" aria-label="Source on GitHub" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-[var(--fg-2)] hover:text-[var(--fg)]"><svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg></a>
              <a href={SITE.x} target="_blank" rel="noopener" aria-label="Arena on X" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-[var(--fg-2)] hover:text-[var(--fg)]"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>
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
