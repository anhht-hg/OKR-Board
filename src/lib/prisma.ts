import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import path from 'path';

// Vercel: TURSO_DATABASE_URL points to a hosted Turso (libSQL) database, because
// Vercel's filesystem does not persist a SQLite file between requests.
// Docker / VPS: DATABASE_URL points to the volume-mounted db (e.g. file:/app/data/dev.db)
// Development: falls back to dev.db at project root
function createAdapter() {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  if (tursoUrl) {
    return new PrismaLibSql({
      url: tursoUrl,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  if (process.env.VERCEL) {
    throw new Error('TURSO_DATABASE_URL is required on Vercel: a local SQLite file would lose data.');
  }
  return new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? `file:${path.join(process.cwd(), 'dev.db')}`,
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter: createAdapter() });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
