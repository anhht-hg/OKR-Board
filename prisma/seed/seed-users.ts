/**
 * Seed default admin users.
 * Run: npx tsx prisma/seed/seed-users.ts
 *
 * Add more users by editing the USERS array below, then re-run.
 * Existing users (by username) are skipped — passwords are NOT reset.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import path from 'path';

const projectRoot = path.resolve(__dirname, '../../..');
const dbUrl = process.env.DATABASE_URL || `file:${path.join(projectRoot, 'dev.db')}`;
const adapter = new PrismaBetterSqlite3({ url: dbUrl });
const prisma = new PrismaClient({ adapter } as any);

const USERS: Array<{ username: string; password: string; role: string }> = [
  { username: 'admin',  password: 'admin2026',  role: 'admin' },
  { username: 'admin2', password: 'admin2026b', role: 'admin' },
];

async function main() {
  for (const u of USERS) {
    const existing = await prisma.user.findUnique({ where: { username: u.username } });
    if (existing) {
      console.log(`⏭  Skipped (already exists): ${u.username}`);
      continue;
    }
    const passwordHash = await bcrypt.hash(u.password, 10);
    await prisma.user.create({ data: { username: u.username, passwordHash, role: u.role } });
    console.log(`✅ Created user: ${u.username} (role: ${u.role})`);
  }
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
