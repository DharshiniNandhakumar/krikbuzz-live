import pg from 'pg';
import { readFile } from 'node:fs/promises';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing');

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// Without this, a dropped idle connection (Supabase does this) crashes the server.
pool.on('error', (err) => console.error('db:', err.message));

// Creates the tables on startup. Safe to run again and again.
export async function initDb() {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(sql);
  await pool.query("INSERT INTO matches (id, name) VALUES ('demo', 'Chennai vs Mumbai (Demo)') ON CONFLICT (id) DO NOTHING");
}
