import { supabaseServer } from './supabaseServer';

export async function upsertUserProfile(payload: Record<string, any>) {
  if (!supabaseServer) return null;
  try {
    // Attempt RPC first
    const rpc = await (supabaseServer as any).rpc('upsert_user_profile', { p_payload: payload });
    if (rpc && !rpc.error) return rpc;
  } catch (e) {
    // ignore rpc errors and fallback
    // eslint-disable-next-line no-console
    console.log('[upsertUserProfile] rpc failed, falling back to client upsert', e.message || e);
  }

  // Fallback: client-side upsert
  try {
    const { data, error } = await (supabaseServer as any).from('user_profiles').upsert(payload, { onConflict: 'email' }).select();
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[upsertUserProfile] fallback upsert error', error.message || error);
      return null;
    }
    return data;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[upsertUserProfile] unexpected error', err);
    return null;
  }
}
