/**
 * Create a login, or reset its password. A random password is generated and printed once.
 * Writes to Turso when TURSO_DATABASE_URL is set, otherwise to the SQLite file.
 *
 * Usage: npm run user:set -- <username> <admin|viewer>
 */
import 'dotenv/config';
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '../src/lib/prisma';

async function main() {
  const [username, role] = process.argv.slice(2);
  if (!username || (role !== 'admin' && role !== 'viewer')) {
    throw new Error('Usage: npm run user:set -- <username> <admin|viewer>');
  }
  const password = randomBytes(15).toString('base64url');
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { username },
    update: { passwordHash, role },
    create: { username, passwordHash, role },
  });
  console.log(`${username} (${role}) password: ${password}`);
  const others = await prisma.user.findMany({ where: { username: { not: username } }, select: { username: true } });
  if (others.length) console.log(`Other accounts, passwords unchanged: ${others.map(u => u.username).join(', ')}`);
}

main()
  .catch(e => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
