export function LampMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M16 4c2.4 3 3.6 5.2 3.6 7.1A3.6 3.6 0 0 1 16 14.7a3.6 3.6 0 0 1-3.6-3.6C12.4 9.2 13.6 7 16 4Z" fill="var(--accent)" />
      <path d="M5 19.5c3.5 0 5-2.6 11-2.6s7.5 2.6 11 2.6c-1.1 4.3-5.4 7.5-11 7.5S6.1 23.8 5 19.5Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M27 19.5c1.6 0 2.5-1 2.5-2.1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
