import pool from './db.js';
import {
  questionReferenceQueries,
  questionSeedRows,
  questionTestFixtures,
  orderedQuestionIds,
  questionSchemaOverrides,
} from './questionTestSeedData.js';

const seed = async () => {
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query(`
      ALTER TABLE submissions
        ADD COLUMN IF NOT EXISTS passed_test_cases INTEGER NOT NULL DEFAULT 0
          CHECK (passed_test_cases >= 0),
        ADD COLUMN IF NOT EXISTS total_test_cases INTEGER NOT NULL DEFAULT 0
          CHECK (total_test_cases >= 0)
    `);
    await client.query('ALTER TABLE questions ADD COLUMN IF NOT EXISTS requirements TEXT');
    await client.query(`
      CREATE TABLE IF NOT EXISTS question_test_fixtures (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        fixture_key VARCHAR(80) NOT NULL UNIQUE,
        fixture_data JSONB NOT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS question_test_cases (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
        fixture_id BIGINT NOT NULL REFERENCES question_test_fixtures(id) ON DELETE CASCADE,
        expected_query TEXT NOT NULL,
        table_definitions JSONB,
        is_public BOOLEAN NOT NULL DEFAULT FALSE,
        order_matters BOOLEAN NOT NULL DEFAULT FALSE,
        case_order INTEGER NOT NULL DEFAULT 1,
        UNIQUE (question_id, fixture_id),
        UNIQUE (question_id, case_order)
      )
    `);
    await client.query(`
      ALTER TABLE question_test_cases
        ADD COLUMN IF NOT EXISTS table_definitions JSONB,
        ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_question_test_cases_question_id
      ON question_test_cases(question_id, case_order)
    `);

    for (const question of questionSeedRows) {
      await client.query(
        `INSERT INTO questions (
           id, title, description, requirements, difficulty, topic, points, is_published
         ) OVERRIDING SYSTEM VALUE
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           requirements = EXCLUDED.requirements,
           difficulty = EXCLUDED.difficulty,
           topic = EXCLUDED.topic,
           points = EXCLUDED.points,
           is_published = TRUE`,
        [
          question.id,
          question.title,
          question.description,
          question.requirements,
          question.difficulty,
          question.topic,
          question.points,
        ]
      );
    }

    const fixtureIds = new Map();
    for (const fixture of questionTestFixtures) {
      const result = await client.query(
        `INSERT INTO question_test_fixtures (fixture_key, fixture_data)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (fixture_key) DO UPDATE SET fixture_data = EXCLUDED.fixture_data
         RETURNING id`,
        [fixture.key, JSON.stringify(fixture.data)]
      );
      fixtureIds.set(fixture.key, result.rows[0].id);
    }

    for (const question of questionSeedRows) {
      const expectedQuery = questionReferenceQueries[question.id];
      if (!expectedQuery) throw new Error(`Missing private reference query for question ${question.id}`);

      for (const [fixtureIndex, fixture] of questionTestFixtures.entries()) {
        await client.query(
          `INSERT INTO question_test_cases (
             question_id, fixture_id, expected_query, table_definitions,
             is_public, order_matters, case_order
           ) VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
           ON CONFLICT (question_id, fixture_id) DO UPDATE SET
             expected_query = EXCLUDED.expected_query,
             table_definitions = EXCLUDED.table_definitions,
             is_public = EXCLUDED.is_public,
             order_matters = EXCLUDED.order_matters,
             case_order = EXCLUDED.case_order`,
          [
            question.id,
            fixtureIds.get(fixture.key),
            expectedQuery,
            questionSchemaOverrides[question.id]
              ? JSON.stringify(questionSchemaOverrides[question.id])
              : null,
            fixtureIndex === 0,
            orderedQuestionIds.has(question.id),
            fixtureIndex + 1,
          ]
        );
      }
    }

    await client.query(`
      SELECT setval(
        pg_get_serial_sequence('questions', 'id')::regclass,
        GREATEST(COALESCE((SELECT MAX(id) FROM questions), 1), 1),
        EXISTS (SELECT 1 FROM questions)
      )
    `);
    await client.query('COMMIT');
    console.log(`Seeded ${questionSeedRows.length} practice questions with ${questionSeedRows.length} public samples and ${questionSeedRows.length} private test cases.`);
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Could not seed question test cases:', error.code || 'DatabaseError');
    process.exitCode = 1;
  } finally {
    client?.release();
    await pool.end();
  }
};

await seed();
