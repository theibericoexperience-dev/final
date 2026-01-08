import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  // Legacy endpoint: reserved for an older "bookings/availability/holds" system.
  // Archived copy: _archive/legacy-api/bookings-create.route.ts
  // Product backbone is now: /api/orders + /api/payments/create-checkout-session + /api/payments/webhook.
  void req;
  return NextResponse.json({ ok: false, error: 'legacy_endpoint_disabled' }, { status: 410 });
}
