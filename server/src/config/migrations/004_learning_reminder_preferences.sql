ALTER TABLE users
  ADD COLUMN IF NOT EXISTS learning_reminders_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS learning_reminder_time TIME NOT NULL DEFAULT TIME '18:00',
  ADD COLUMN IF NOT EXISTS learning_reminder_timezone TEXT,
  ADD COLUMN IF NOT EXISTS last_learning_reminder_date DATE,
  ADD COLUMN IF NOT EXISTS last_learning_reminder_dismissed_date DATE;
