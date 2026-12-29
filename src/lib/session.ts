// Signed login session. Uses Web Crypto only, so it also runs in middleware.
export const SESSION_COOKIE = 'okr_session';
export const SESSION_SECONDS = 60 * 60 * 8;

export type Role = 'admin' | 'viewer';
export interface Session {
  username: string;
  role: Role;
  exp: number; // unix seconds
}

const encoder = new TextEncoder();

function getKey(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET ?? '';
  if (secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters.');
  }
  return crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'],
  );
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}

export async function createSessionToken(username: string, role: Role): Promise<string> {
  const session: Session = { username, role, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS };
  const body = toBase64Url(encoder.encode(JSON.stringify(session)));
  const signature = await crypto.subtle.sign('HMAC', await getKey(), encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

/** Returns the session, or null if the token is missing, forged, malformed or expired. */
export async function readSessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const key = await getKey();
  try {
    const [body, signature] = token.split('.');
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(signature), encoder.encode(body));
    if (!valid) return null;
    const session = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as Session;
    return session.exp > Date.now() / 1000 ? session : null;
  } catch {
    return null;
  }
}
