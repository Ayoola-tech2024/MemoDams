import { neon } from '@neondatabase/serverless';

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(url);
}

export async function dbHealthCheck(): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`SELECT 1 AS ok`;
  return Number(rows[0]?.ok) === 1;
}
