import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabaseServer } from '@/lib/db/supabaseServer';
import type { OrderType } from '@/lib/db/types';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !(session.user as any).id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseServer) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
  }
  const userId = (session.user as any).id as string;
  const { data, error } = await supabaseServer
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ orders: data || [] });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !(session.user as any).id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseServer) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
  }

  const body = await request.json().catch(() => ({}));
  const {
    type,
    tourId,
    tourTitle,
    travelersCount,
    extras,
  }: {
    type: OrderType;
    tourId?: string | null;
    tourTitle?: string | null;
    travelersCount?: number;
    extras?: Record<string, any>;
  } = body || {};

  if (!type || !['fixed', 'private'].includes(type)) {
    return NextResponse.json({ error: 'Invalid order type' }, { status: 400 });
  }

  const travelers = typeof travelersCount === 'number' && travelersCount > 0 ? travelersCount : 2;
  // default deposit assumptions used when DB columns are missing
  const DEFAULT_PER_PERSON_DEPOSIT_USD = 1500;
  const perPerson = DEFAULT_PER_PERSON_DEPOSIT_USD;
  const total = perPerson * travelers;

  const userId = (session.user as any).id as string;

  // Insert only the safe, commonly-present columns. Some deployments may have an
  // older `orders` table that lacks deposit/extras columns which would make an
  // INSERT specifying those columns fail. To remain compatible we only insert
  // the core fields, then synthesize the expected fields in the response so the
  // rest of the app can continue to operate.
  const { data: inserted, error: insertError } = await supabaseServer
    .from('orders')
    .insert({
      user_id: userId,
      type,
      tour_id: tourId || null,
      tour_title: tourTitle || null,
      travelers_count: travelers,
      status: 'draft',
    } as any)
    .select('*')
    .single();

  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  // Build a response-order object filling in defaults for any missing columns so
  // callers (client UI and payments route) can rely on these properties.
  const orderResponse = {
    ...inserted,
    per_person_deposit_usd: (inserted as any).per_person_deposit_usd ?? perPerson,
    deposit_total_usd: (inserted as any).deposit_total_usd ?? total,
    extras: (inserted as any).extras ?? extras ?? {},
  } as any;

  return NextResponse.json({ order: orderResponse });
}
