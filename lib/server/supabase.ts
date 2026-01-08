import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getServerConfig } from './config';

let cached: SupabaseClient | null | undefined;

export function getSupabaseServer(): SupabaseClient | null {
  // Cache por proceso (server runtime). Evita recrear cliente en cada request.
  if (cached !== undefined) return cached;

  const cfg = getServerConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseServiceRoleKey) {
    cached = null;
    return cached;
  }

  cached = createClient(cfg.supabaseUrl, cfg.supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });

  return cached;
}
