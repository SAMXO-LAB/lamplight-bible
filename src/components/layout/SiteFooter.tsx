import Link from "next/link";
import { LampMark } from "@/components/ui/Logo";

export function SiteFooter({ copyright }: { copyright: string }) {
  return (
    <footer data-chrome className="mt-32 border-t border-line pb-28 pt-16 lg:pb-16">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <LampMark className="h-7 w-7" />
            <span className="font-display text-2xl font-semibold">Lamplight</span>
          </div>
          <p className="mt-4 max-w-sm font-serif text-lg italic leading-relaxed text-muted">Not just reading the Bible. Experiencing every chapter.</p>
          <p className="mt-6 max-w-sm text-xs leading-relaxed text-faint">{copyright}</p>
        </div>
        {[
          { h: "Read", l: [["/bible", "All 66 books"], ["/daily", "Daily reading"], ["/plans", "Reading plans"], ["/search", "Search"]] },
          { h: "Discover", l: [["/stories", "Bible stories"], ["/illustrations", "Chapter illustrations"], ["/explore/timeline", "Timeline"], ["/explore/characters", "Characters"], ["/explore/maps", "Maps"], ["/explore/dictionary", "Dictionary"]] },
          { h: "Yours", l: [["/library", "Library"], ["/profile", "Reading journey"], ["/verse-card", "Verse card studio"], ["/about", "About & licensing"]] },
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
    </footer>
  );
}
