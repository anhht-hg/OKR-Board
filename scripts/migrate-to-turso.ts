/**
 * Copy an existing SQLite database into an EMPTY Turso database, then verify it.
 * The source is opened read-only and is never modified.
 *
 * Usage:
 *   TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... npm run db:to-turso -- <path/to/dev.db | path/to/dump.sql>
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { createClient, type InStatement, type InValue } from '@libsql/client';

// Parents before children
const TABLES = ['User', 'OkrYear', 'OkrItem', 'ActionPlan', 'MonthlyGoal', 'ActionItem', 'KpiItem', 'AuditLog'];

type Row = Record<string, InValue>;

function openSource(file: string) {
  if (!fs.existsSync(file)) throw new Error(`Source not found: ${file}`);
  if (!file.endsWith('.sql')) return new Database(file, { readonly: true });
  const db = new Database(':memory:');
  db.exec(fs.readFileSync(file, 'utf8'));
  return db;
}

async function main() {
  const file = process.argv[2];
  const url = process.env.TURSO_DATABASE_URL;
  if (!file || !url) throw new Error('Need a source file argument and TURSO_DATABASE_URL.');

  const source = openSource(file);
  const target = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  const tablesIn = (rows: unknown[]) => rows.map(r => (r as { name: string }).name);
  const listTables = `SELECT name FROM sqlite_master WHERE type = 'table'
    AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream_%' AND name NOT LIKE 'libsql_%'`;

  source.exec('BEGIN'); // read every table from the same moment, even if the app is running

  const existing = tablesIn((await target.execute(listTables)).rows);
  if (existing.length) throw new Error(`Target is not empty (${existing.join(', ')}). Nothing was written.`);

  const sourceTables = tablesIn(source.prepare(listTables).all());
  const unknown = sourceTables.filter(t => !TABLES.includes(t) && t !== '_prisma_migrations');
  if (unknown.length) throw new Error(`Source has tables this script does not know: ${unknown.join(', ')}. Nothing was written.`);

  // Work out every column up front, against the schema we are about to create.
  const schemaSql = fs.readFileSync(path.join(__dirname, '../prisma/turso/schema.sql'), 'utf8');
  const blank = new Database(':memory:');
  blank.exec(schemaSql);
  const columns = (db: Database.Database, t: string) =>
    (db.prepare(`PRAGMA table_info("${t}")`).all() as { name: string }[]).map(c => c.name);

  const data = new Map<string, { cols: string[]; rows: Row[] }>();
  const inserts: InStatement[] = [];
  for (const table of TABLES.filter(t => sourceTables.includes(t))) {
    const cols = columns(source, table);
    const lost = cols.filter(c => !columns(blank, table).includes(c));
    if (lost.length) throw new Error(`${table} has columns missing from the new schema: ${lost.join(', ')}. Nothing was written.`);
    const list = cols.map(c => `"${c}"`).join(', ');
    const rows = source.prepare(`SELECT ${list} FROM "${table}"`).all() as Row[];
    data.set(table, { cols, rows });
    for (const row of rows) {
      inserts.push({
        sql: `INSERT INTO "${table}" (${list}) VALUES (${cols.map(() => '?').join(', ')})`,
        args: cols.map(c => row[c]),
      });
    }
  }

  if (!data.get('OkrItem')?.rows.length) {
    throw new Error('Source has no OkrItem rows: is this the right file? Nothing was written.');
  }
  const missing = TABLES.filter(t => !sourceTables.includes(t));
  if (missing.length) console.warn(`WARNING: source has no ${missing.join(', ')} table; these will start empty.`);

  // One transaction with foreign keys deferred (OkrItem references itself): all or nothing.
  const ddl = schemaSql.replace(/^--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean);
  await target.migrate([...ddl, ...inserts]);

  let ok = true;
  for (const table of TABLES) {
    const src = data.get(table);
    const cols = src?.cols ?? ['id'];
    const got = (await target.execute(`SELECT ${cols.map(c => `"${c}"`).join(', ')} FROM "${table}"`)).rows;
    const key = (r: Row) => JSON.stringify(cols.map(c => r[c]));
    const want = (src?.rows ?? []).map(key).sort();
    const have = got.map(r => key(r as unknown as Row)).sort();
    const same = want.length === have.length && want.every((v, i) => v === have[i]);
    ok &&= same;
    console.log(`${same ? 'OK  ' : 'DIFF'} ${table}: source ${want.length}, target ${have.length}${src ? '' : ' (table not in source)'}`);
  }
  const orphans = (await target.execute('PRAGMA foreign_key_check')).rows.length;
  console.log(`Broken links: ${orphans}`);
  if (!ok || orphans) throw new Error('Verification failed.');
  console.log('Done: every copied value matches the source.');
}

main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
