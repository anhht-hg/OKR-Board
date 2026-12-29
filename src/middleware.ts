import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, readSessionToken } from '@/lib/session';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/api/auth/')) return NextResponse.next();

  const session = await readSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (pathname === '/login') {
    return session ? NextResponse.redirect(new URL('/', req.url)) : NextResponse.next();
  }
  if (session) return NextResponse.next();
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập' }, { status: 401 });
  }
  return NextResponse.redirect(new URL('/login', req.url));
}

// Everything needs a login except build assets and the login background image.
export const config = { matcher: ['/((?!_next/static/|_next/image|favicon\\.ico$|images/).*)'] };
