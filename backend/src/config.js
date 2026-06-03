import dotenv from 'dotenv';

dotenv.config();

const buildDatabaseUrl = () => {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const { PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE } = process.env;
  if (PGHOST && PGUSER && PGPASSWORD && PGDATABASE) {
    const port = PGPORT || '5432';
    const user = encodeURIComponent(PGUSER);
    const password = encodeURIComponent(PGPASSWORD);
    return `postgres://${user}:${password}@${PGHOST}:${port}/${PGDATABASE}`;
  }

  return 'postgres://postgres:postgres@localhost:5432/institute_announcements';
};

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4001),
  databaseUrl: buildDatabaseUrl(),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  serviceApiKey: process.env.SERVICE_API_KEY
};

const required = ['databaseUrl', 'jwtSecret', 'serviceApiKey'];
for (const key of required) {
  if (!config[key]) {
    throw new Error(`Missing required environment value: ${key}`);
  }
}
