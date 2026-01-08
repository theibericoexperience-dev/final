import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabaseServer } from '@/lib/db/supabaseServer';

// GET /api/user/profile - return the current user's profile row (or null)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !(session.user as any).id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseServer) {
    // Supabase isn't configured in this environment — return a harmless profile=null so the UI can continue.
    console.warn('[user/profile] Supabase not configured; returning empty profile');
    return NextResponse.json({ profile: null });
  }

  try {
    // We currently key profiles by email (see migrations and upsert_user_profile)
    const email = session.user.email;
    if (!email) {
      return NextResponse.json({ profile: null });
    }

    const { data, error } = await supabaseServer
      .from('user_profiles')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (error) {
      // Log server-side and fall back to a null profile instead of failing the request.
      console.error('[user/profile] supabase error', error);
      return NextResponse.json({ profile: null });
    }

    return NextResponse.json({ profile: data ?? null });
  } catch (err) {
    console.error('[user/profile] unexpected error', err);
    return NextResponse.json({ profile: null });
  }
}

// PATCH /api/user/profile - upsert profile for current user
export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !(session.user as any).id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseServer) {
    console.warn('[user/profile] Supabase not configured; PATCH will be a no-op');
    return NextResponse.json({ profile: null });
  }

  const userId = (session.user as any).id as string;
  const emailFromSession = session.user.email;
  const body = await request.json().catch(() => ({}));

  const {
    first_name,
    last_name,
    email,
    phone,
    country_code,
    marketing_opt_in,
  } = body || {};

  const finalEmail = email || emailFromSession;
  if (!finalEmail) {
    return NextResponse.json({ error: 'Email is required to save profile' }, { status: 400 });
  }

  const payload: any = {
    // We still keep user_id in payload so future schema (supabase_user_profiles.sql) remains compatible
    user_id: userId,
    first_name,
    last_name,
    email: finalEmail,
    phone: phone || null,
    country_code: country_code || null,
    marketing_opt_in: typeof marketing_opt_in === 'boolean' ? marketing_opt_in : null,
  };

  const { data, error } = await supabaseServer
    .from('user_profiles')
    // Our current DB uses unique(email) and migrations/upsert_user_profile also key by email
    .upsert(payload, { onConflict: 'email' })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}
