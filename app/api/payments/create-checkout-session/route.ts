import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import Stripe from 'stripe';
import { authOptions } from '@/lib/auth';
import { supabaseServer } from '@/lib/db/supabaseServer';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY as string | undefined;
const STRIPE_SUCCESS_URL = process.env.STRIPE_SUCCESS_URL as string | undefined;
const STRIPE_CANCEL_URL = process.env.STRIPE_CANCEL_URL as string | undefined;

const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY as string, {}) : null;

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !(session.user as any).id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseServer || !stripe || !STRIPE_SUCCESS_URL || !STRIPE_CANCEL_URL) {
    return NextResponse.json({ error: 'Payments not configured' }, { status: 500 });
  }

  const body = await request.json().catch(() => ({}));
  const { orderId } = body || {};
  if (!orderId) return NextResponse.json({ error: 'orderId is required' }, { status: 400 });

  const userId = (session.user as any).id as string;
  const { data: order, error } = await supabaseServer
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .eq('user_id', userId)
    .single();

  if (error || !order) return NextResponse.json({ error: error?.message || 'Order not found' }, { status: 404 });

  // Some installations may not have `deposit_total_usd` in the DB schema. Use
  // a computed fallback: per_person_deposit_usd * travelers_count when
  // deposit_total_usd is missing.
  const depositTotal = (order as any).deposit_total_usd ?? ((order as any).per_person_deposit_usd ?? 0) * ((order as any).travelers_count ?? 1);
  const amount = Math.round((depositTotal || 0) * 100);
  if (!amount || amount <= 0) return NextResponse.json({ error: 'Invalid deposit amount' }, { status: 400 });

  const sessionStripe = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'usd',
          product_data: {
            name: order.tour_title || 'IBERO tour deposit',
            description: `${(order as any).travelers_count} traveler(s) · $${(order as any).per_person_deposit_usd ?? 0} per person deposit`,
          },
          unit_amount: amount,
        },
        quantity: 1,
      },
    ],
    success_url: `${STRIPE_SUCCESS_URL}?orderId=${encodeURIComponent(order.id)}`,
    cancel_url: `${STRIPE_CANCEL_URL}?orderId=${encodeURIComponent(order.id)}`,
    metadata: {
      orderId: order.id,
      userId,
    },
  });

  const { error: updateError } = await supabaseServer
    .from('orders')
    .update({ stripe_session_id: sessionStripe.id })
    .eq('id', order.id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ url: sessionStripe.url });
}
