import Link from "next/link";

export function NotConfigured() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 text-sm leading-relaxed text-muted">
      <p className="font-medium text-ink">Accounts are not switched on yet.</p>
      <p className="mt-2">This site has not been connected to its Supabase project, so signing in is unavailable. Everything else works without an account: your highlights, notes, collections, themes and progress are saved on this device.</p>
      <Link href="/library" className="mt-4 inline-block text-ink underline underline-offset-4">Open your library</Link>
    </div>
  );
}
