// functions/webhooks/stripe.ts
// Supabase Edge Function (Deno) scaffold for Stripe webhook ingestion
// This file is a scaffold and expects you to deploy it to Supabase Edge Functions.

import { serve } from 'std/server';

serve(async (req) => {
  try {
    const body = await req.text();
    // You should verify signature with Stripe using STRIPE_WEBHOOK_SECRET
    // For now we just store the raw payload via PostgREST

    // Insert webhook event
    // POST to /rest/v1/webhook_events with event_id and payload

    return new Response('OK');
  } catch (err) {
    console.error('webhook error', err);
    return new Response('error', { status: 500 });
  }
});
