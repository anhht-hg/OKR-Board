import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { SESSION_COOKIE, SESSION_SECONDS, createSessionToken } from '@/lib/session';

export async function POST(req: Request) {
  const { username, password } = await req.json();

  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return NextResponse.json({ error: 'Sai tài khoản hoặc mật khẩu' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json({ error: 'Sai tài khoản hoặc mật khẩu' }, { status: 401 });
  }

  const role = user.role === 'admin' ? 'admin' : 'viewer';
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(user.username, role), {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_SECONDS,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  });

  return NextResponse.json({ ok: true, username: user.username, role });
}
