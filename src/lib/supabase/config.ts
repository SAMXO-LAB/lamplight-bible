/**
 * Supabase project for accounts and reading-history sync.
 * The URL and publishable key are public by design (they ship to every browser, and
 * row level security protects the data), so they default to Bible Gallery's project and
 * the site works on Vercel with no environment variables. Set the env vars to point elsewhere.
 */
const DEFAULT_URL = "https://lrlnicmzquycjcspkzux.supabase.co";
const DEFAULT_KEY = "sb_publishable_mIhsqx4Zp5bMm-mMEYAEfg_zl1kx2Bd";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL;
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_KEY;
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
