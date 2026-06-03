import dotenv from 'dotenv';
import fs from 'fs/promises';
import pg from 'pg';

dotenv.config();

const { Pool } = pg;

const buildConnectionString = () => {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const { PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE } = process.env;
  if (PGHOST && PGUSER && PGPASSWORD && PGDATABASE) {
    const port = PGPORT || '5432';
    return `postgres://${encodeURIComponent(PGUSER)}:${encodeURIComponent(PGPASSWORD)}@${PGHOST}:${port}/${PGDATABASE}`;
  }
  throw new Error('No database configuration found. Set DATABASE_URL or PGHOST/PGUSER/PGPASSWORD/PGDATABASE');
};

const main = async () => {
  const connectionString = buildConnectionString();
  const pool = new Pool({ connectionString });
  try {
    // schema.sql is located at the repository root `database/schema.sql`
    const sqlPath = new URL('../../database/schema.sql', import.meta.url);
    const sql = await fs.readFile(sqlPath, 'utf8');
    console.log('Applying database schema...');
    await pool.query(sql);
    console.log('Database schema applied successfully.');
  } catch (err) {
    console.error('Failed to apply schema:', err.message || err);
    process.exitCode = 1;
  } finally {
    try { await pool.end(); } catch (_) {}
  }
};

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('initDb.js')) {
  main();
}
