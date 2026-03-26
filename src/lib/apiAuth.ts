import 'server-only';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function requireAdmin() {
  const jar = await cookies();
  if (jar.get('okr_role')?.value !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return null;
}
