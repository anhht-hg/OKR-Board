import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  const { username, password } = await req.json();

  if (!username || !password) {
    return NextResponse.json({ error: 'Sai tài khoản hoặc mật khẩu' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json({ error: 'Sai tài khoản hoặc mật khẩu' }, { status: 401 });
  }

  const jar = await cookies();
  const cookieOpts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 8,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
  jar.set('okr_role', user.role, cookieOpts);
  jar.set('okr_username', user.username, cookieOpts);

  return NextResponse.json({ ok: true, username: user.username, role: user.role });
}
