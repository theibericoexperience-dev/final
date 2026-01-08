import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    return NextResponse.json(session ?? { user: null, expires: null });
  } catch (err) {
    // If anything goes wrong, return a safe empty session so client doesn't crash
    return NextResponse.json({ user: null, expires: null });
  }
}
