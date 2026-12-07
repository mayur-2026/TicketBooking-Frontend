import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env["VITE_SUPABASE_URL"]?.trim() ?? "";
const SUPABASE_ANON_KEY = import.meta.env["VITE_SUPABASE_ANON_KEY"]?.trim() ?? "";

let cachedClient: SupabaseClient | null | undefined;

export function isSupabaseAuthEnabled(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (cachedClient !== undefined) return cachedClient;
  if (!isSupabaseAuthEnabled()) {
    cachedClient = null;
    return null;
  }
  cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storageKey: "tiqora-customer-auth",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return cachedClient;
}
