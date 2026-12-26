import Link from "next/link";
import { BrandMark, Wordmark } from "@/components/ui/Logo";
import { HomeLink } from "./HomeLink";
import { IN_APP } from "@/lib/app/env";
import { DEVELOPER_URL } from "@/lib/site";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";

export function SiteFooter({ copyright }: { copyright: string }) {
  return (
    <footer data-chrome className="mt-24 border-t border-line pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-16 md:mt-32 lg:pb-16">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <HomeLink className="inline-flex flex-col items-start gap-3 text-ink">
            <BrandMark className="h-14" />
            <Wordmark className="text-2xl" />
          </HomeLink>
          <p className="mt-4 max-w-sm font-serif text-lg italic leading-relaxed text-muted">Not just reading the Bible. Experiencing every chapter.</p>
          <p className="mt-6 max-w-sm text-xs leading-relaxed text-faint">{copyright}</p>
        </div>
        {[
          { h: "Read", l: [["/bible", "All 66 books"], ["/languages", "Languages"], ["/daily", "Daily reading"], ["/plans", "Reading plans"], ["/search", "Search"]] },
          { h: "Discover", l: [["/stories", "Bible stories"], ["/illustrations", "Chapter illustrations"], ["/explore/timeline", "Timeline"], ["/explore/characters", "Characters"], ["/explore/maps", "Maps"], ["/explore/dictionary", "Dictionary"]] },
          { h: "Yours", l: [["/help", "How to use"], ["/library", "Library"], ["/profile", "Reading history"], ["/verse-card", "Verse card studio"], ["/about", "About & licensing"]] },
        ].map((col) => (
          <div key={col.h}>
            <p className="eyebrow mb-4">{col.h}</p>
            <ul className="space-y-2.5">
              {col.l.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-muted transition hover:text-ink">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-14 flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-line px-5 pt-6 text-sm text-muted md:px-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <p>© {new Date().getFullYear()} Bible Comet</p>
          <Link href="/privacy" className="transition hover:text-ink">Privacy Policy</Link>
          <Link href="/terms" className="transition hover:text-ink">Terms of Use</Link>
          {!IN_APP && <InstallAppButton className="text-accent transition hover:text-ink" />}
        </div>
        <p className="font-display text-lg italic text-ink">
          Developed by{" "}
          <a href={DEVELOPER_URL} target="_blank" rel="noopener noreferrer" aria-label="Sam on Instagram (opens in a new tab)" className="not-italic underline decoration-[#d19a40]/40 decoration-1 underline-offset-4 transition hover:decoration-[#d19a40]"><span className="brand-comet font-semibold">Sam</span></a>
        </p>
      </div>
    </footer>
  );
}
