ALTER TABLE users
ADD COLUMN IF NOT EXISTS theme_preference VARCHAR(5) NOT NULL DEFAULT 'light';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint constraint_row
    JOIN pg_class table_row ON table_row.oid = constraint_row.conrelid
    WHERE table_row.relname = 'users'
      AND constraint_row.conname = 'users_theme_preference_check'
  ) THEN
    ALTER TABLE users
    ADD CONSTRAINT users_theme_preference_check
    CHECK (theme_preference IN ('light', 'dark'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS assistant_conversations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assistant_messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id BIGINT NOT NULL REFERENCES assistant_conversations(id) ON DELETE CASCADE,
  role VARCHAR(10) NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_assistant_conversations_user_updated
ON assistant_conversations(user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_conversation_order
ON assistant_messages(conversation_id, created_at, id);
