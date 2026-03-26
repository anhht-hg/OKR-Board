import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  const jar = await cookies();
  const role = jar.get('okr_role')?.value === 'admin' ? 'admin' : 'viewer';
  const username = jar.get('okr_username')?.value ?? null;
  return NextResponse.json({ role, username });
}
