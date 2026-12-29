import { NextResponse } from 'next/server';
import { getSession } from '@/lib/apiAuth';

export async function GET() {
  const session = await getSession();
  return NextResponse.json({ role: session?.role ?? 'viewer', username: session?.username ?? null });
}
