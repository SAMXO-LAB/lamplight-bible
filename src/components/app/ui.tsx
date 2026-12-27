import { ArrowLeft, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

/** The few building blocks every screen of the phone app is made of. */

/** The arrow of Android, the chevron of an iPhone. */
export function BackIcon() {
  return (
    <>
      <ArrowLeft className="h-[22px] w-[22px] ios:hidden" strokeWidth={1.9} aria-hidden />
      <ChevronLeft className="-ml-0.5 hidden h-[25px] w-[25px] ios:block" strokeWidth={2.1} aria-hidden />
    </>
  );
}

export function Title({ children, href, more = "See all" }: { children: ReactNode; href?: string; more?: string }) {
  return (
    <div className="mb-3 mt-8 flex items-baseline justify-between px-1">
      <h2 className="text-[1.05rem] font-semibold text-ink">{children}</h2>
      {href && <Link href={href} className="-my-2 py-2 text-sm font-medium text-accent">{more}</Link>}
    </div>
  );
}

/** A card of rows with hairlines between them. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      {title && <h2 className="mb-2 px-1 text-[0.82rem] font-medium text-muted">{title}</h2>}
      <div className="app-card divide-y divide-line overflow-hidden">{children}</div>
    </section>
  );
}

/** The icon at the start of a row. */
export function Glyph({ icon: Icon, tint }: { icon: LucideIcon; tint?: string }) {
  return <span aria-hidden className="app-glyph" data-tile={tint ? "" : undefined} style={{ "--tile": tint } as CSSProperties}><Icon className="h-[21px] w-[21px] text-accent" strokeWidth={1.7} /></span>;
}

/** One row: an icon, a name, what it is set to, and an arrow when it opens something. */
export function Row({ icon: Icon, tint, label, note, value, href, onClick, plain }: {
  icon?: LucideIcon;
  /** iPhone: the colour of the small tile the icon stands on, as in Apple's Settings. */
  tint?: string;
  label: ReactNode;
  /** A second, quieter line. */
  note?: ReactNode;
  value?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Without the arrow, for a row that acts at once. */
  plain?: boolean;
}) {
  const inner = (
    <>
      {Icon && <Glyph icon={Icon} tint={tint} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1rem] text-ink">{label}</span>
        {note && <span className="block truncate text-[0.82rem] text-muted">{note}</span>}
      </span>
      {value && <span className="max-w-[45%] shrink-0 truncate text-[0.9rem] text-muted">{value}</span>}
      {!plain && <ChevronRight className="-mr-1 h-[18px] w-[18px] shrink-0 text-faint" aria-hidden />}
    </>
  );
  const cls = "app-row";
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

/** Two to four choices side by side, one of them on. */
export function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" aria-label={label} className="app-segments flex rounded-xl bg-ink/[0.07] p-1">
      {options.map(([id, name]) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)}
          className={`min-h-10 flex-1 rounded-lg px-2 text-[0.88rem] font-medium ${value === id ? "bg-accent text-accent-ink" : "text-muted"}`}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** A labelled on/off switch in a row. */
export function Toggle({ label, on, onChange, disabled }: { label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className="app-row">
      <span className="flex-1 text-[1rem] text-ink">{label}</span>
      <Knob on={on} />
    </button>
  );
}
export function Knob({ on }: { on: boolean }) {
  return (
    <span aria-hidden data-on={on ? "" : undefined} className={`app-knob relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-ink/20"}`}>
      <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-bg shadow transition-transform ${on ? "translate-x-5" : ""}`} />
    </span>
  );
}
