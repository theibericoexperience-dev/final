import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  // Legacy endpoint: reserved for an older "availability" check.
  // Archived copy: _archive/legacy-api/bookings-check.route.ts
  void req;
  return NextResponse.json({ ok: false, error: 'legacy_endpoint_disabled' }, { status: 410 });
}
