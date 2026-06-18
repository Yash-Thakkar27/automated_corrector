import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool, Client } = pg;

const DB_CONFIG = {
  host:     process.env.DB_HOST,
  port:     parseInt(process.env.DB_PORT || '5432'),
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl:      process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
};

const DB_NAME = process.env.DB_NAME || 'autocorrection';

// ── Auto-create the database if it doesn't exist ──────────────────────────────
async function ensureDatabase() {
  // Connect to the default 'postgres' database to run CREATE DATABASE
  const admin = new Client({ ...DB_CONFIG, database: 'postgres' });
  await admin.connect();
  try {
    const { rows } = await admin.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [DB_NAME]
    );
    if (rows.length === 0) {
      await admin.query(`CREATE DATABASE "${DB_NAME}"`);
      console.log(`✅ Database "${DB_NAME}" created`);
    } else {
      console.log(`ℹ️  Database "${DB_NAME}" already exists`);
    }
  } finally {
    await admin.end();
  }
}

// ── Main app pool (connects to our DB) ───────────────────────────────────────
const pool = new Pool({ ...DB_CONFIG, database: DB_NAME, max: 10 });

pool.on('error', (err) => {
  console.error('Unexpected DB pool error:', err.message);
});

export const query = (text, params) => pool.query(text, params);

// ── Create all tables ─────────────────────────────────────────────────────────
async function createTables() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS exams (
        id         SERIAL PRIMARY KEY,
        title      TEXT NOT NULL,
        subject    TEXT,
        class      TEXT,
        teacher    TEXT,
        status     TEXT DEFAULT 'active',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS answer_keys (
        id          SERIAL PRIMARY KEY,
        exam_id     INTEGER REFERENCES exams(id) ON DELETE CASCADE,
        pdf_url     TEXT NOT NULL,
        is_locked   BOOLEAN DEFAULT FALSE,
        uploaded_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS answer_key_questions (
        id              SERIAL PRIMARY KEY,
        answer_key_id   INTEGER REFERENCES answer_keys(id) ON DELETE CASCADE,
        question_no     TEXT NOT NULL,
        expected_answer TEXT
      );

      CREATE TABLE IF NOT EXISTS student_papers (
        id           SERIAL PRIMARY KEY,
        exam_id      INTEGER REFERENCES exams(id) ON DELETE CASCADE,
        student_name TEXT NOT NULL,
        pdf_url      TEXT NOT NULL,
        status       TEXT DEFAULT 'pending',
        uploaded_at  TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS extracted_answers (
        id                SERIAL PRIMARY KEY,
        student_paper_id  INTEGER REFERENCES student_papers(id) ON DELETE CASCADE,
        question_no       TEXT NOT NULL,
        answer_text       TEXT
      );

      CREATE TABLE IF NOT EXISTS question_papers (
        id          SERIAL PRIMARY KEY,
        exam_id     INTEGER REFERENCES exams(id) ON DELETE CASCADE,
        pdf_url     TEXT NOT NULL,
        status      TEXT DEFAULT 'pending',
        uploaded_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS question_paper_questions (
        id                SERIAL PRIMARY KEY,
        question_paper_id INTEGER REFERENCES question_papers(id) ON DELETE CASCADE,
        question_no       TEXT NOT NULL,
        question_text     TEXT
      );

      CREATE TABLE IF NOT EXISTS evaluations (
        id                SERIAL PRIMARY KEY,
        student_paper_id  INTEGER REFERENCES student_papers(id) ON DELETE CASCADE,
        question_no       TEXT NOT NULL,
        marks_awarded     NUMERIC,
        max_marks         NUMERIC,
        feedback          TEXT,
        evaluated_at      TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // ── Migrations: add new columns to existing tables if not present ──────────
    await client.query(`
      ALTER TABLE exams                    ADD COLUMN IF NOT EXISTS is_locked        BOOLEAN  DEFAULT FALSE;
      ALTER TABLE evaluations              ADD COLUMN IF NOT EXISTS strengths        TEXT;
      ALTER TABLE evaluations              ADD COLUMN IF NOT EXISTS missing_points   TEXT;
      ALTER TABLE evaluations              ADD COLUMN IF NOT EXISTS confidence_score NUMERIC;
      ALTER TABLE question_paper_questions ADD COLUMN IF NOT EXISTS max_marks        NUMERIC  DEFAULT 0;
      ALTER TABLE answer_key_questions     ADD COLUMN IF NOT EXISTS max_marks        NUMERIC  DEFAULT 0;
      ALTER TABLE question_papers          ADD COLUMN IF NOT EXISTS status           TEXT     DEFAULT 'uploading';
      ALTER TABLE answer_keys              ADD COLUMN IF NOT EXISTS status           TEXT     DEFAULT 'uploading';
    `);

    console.log('✅ All tables ready');
  } catch (err) {
    console.error('❌ Table creation failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

// ── Entry point called from server.js ─────────────────────────────────────────
export async function initDB() {
  await ensureDatabase();   // 1. create DB if missing
  await createTables();     // 2. create tables
}

export default pool;
