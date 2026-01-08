import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  // lightweight stub used by local dev to avoid 404 noise
  try {
    const body = await req.text();
    console.info('[dev stub] auth/_log', body?.slice(0, 200));
  } catch (e) {}
  return NextResponse.json({ ok: true });
}
