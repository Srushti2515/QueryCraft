
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const practicePool = new Pool({
  host: process.env.PRACTICE_DB_HOST,
  port: Number(process.env.PRACTICE_DB_PORT) || 5432,
  database: process.env.PRACTICE_DB_NAME,
  user: process.env.PRACTICE_DB_USER,
  password: process.env.PRACTICE_DB_PASSWORD,
  connectionTimeoutMillis: 5000,
  statement_timeout: 5000,
});

practicePool.on('error', (error) => {
  console.error('Unexpected practice database error:', error.message);
});

export default practicePool;
