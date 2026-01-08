import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  // Legacy endpoint: older "call booking" feature not part of current product.
  void request;
  return NextResponse.json({ error: 'legacy_endpoint_disabled' }, { status: 410 });
}
