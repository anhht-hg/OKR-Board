import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_SECONDS, createSessionToken, readSessionToken } from '../session';

beforeEach(() => vi.stubEnv('SESSION_SECRET', 'a'.repeat(32)));
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

describe('session token', () => {
  it('round-trips, including Vietnamese usernames', async () => {
    const s = await readSessionToken(await createSessionToken('Tùng', 'viewer'));
    expect(s).toMatchObject({ username: 'Tùng', role: 'viewer' });
  });
  it('rejects a role edited to admin', async () => {
    const [body, sig] = (await createSessionToken('x', 'viewer')).split('.');
    const forged = btoa(atob(body).replace('viewer', 'admin')).replace(/=+$/, '');
    expect(await readSessionToken(`${forged}.${sig}`)).toBeNull();
  });
  it('rejects junk and tokens signed with another secret', async () => {
    const token = await createSessionToken('x', 'admin');
    vi.stubEnv('SESSION_SECRET', 'b'.repeat(32));
    for (const t of [undefined, '', 'admin', 'a.b', '..', token]) expect(await readSessionToken(t)).toBeNull();
  });
  it('expires', async () => {
    vi.useFakeTimers();
    const token = await createSessionToken('x', 'admin');
    vi.advanceTimersByTime((SESSION_SECONDS + 1) * 1000);
    expect(await readSessionToken(token)).toBeNull();
  });
  it('refuses to run without a strong secret', async () => {
    vi.stubEnv('SESSION_SECRET', 'short');
    await expect(createSessionToken('x', 'admin')).rejects.toThrow('SESSION_SECRET');
  });
});
