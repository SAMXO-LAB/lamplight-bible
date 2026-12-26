"use client";
import { createBrowserClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { IN_APP } from "@/lib/app/env";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "./config";

let client: SupabaseClient | null = null;

/** Browser Supabase client, or null when Supabase env vars are not configured. */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  // The website's server reads the session from cookies; the app has no server and keeps it in its own storage.
  return (client ??= IN_APP
    ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: "pkce", detectSessionInUrl: false } })
    : createBrowserClient(SUPABASE_URL, SUPABASE_KEY));
}
