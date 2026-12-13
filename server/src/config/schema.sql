
-- =========================================
-- QUERYCRAFT DATABASE SCHEMA
-- =========================================

-- 1. USERS
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    profile_image TEXT,
    bio TEXT,
    theme_preference VARCHAR(5) NOT NULL DEFAULT 'light'
        CHECK (theme_preference IN ('light', 'dark')),
    learning_reminders_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    learning_reminder_time TIME NOT NULL DEFAULT TIME '18:00',
    learning_reminder_timezone TEXT,
    last_learning_reminder_date DATE,
    last_learning_reminder_dismissed_date DATE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 1a. AI ASSISTANT CONVERSATIONS
CREATE TABLE assistant_conversations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE assistant_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id BIGINT NOT NULL REFERENCES assistant_conversations(id) ON DELETE CASCADE,
    role VARCHAR(10) NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. COURSES
CREATE TABLE courses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    difficulty VARCHAR(20) NOT NULL
        CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    estimated_hours NUMERIC(5,2) DEFAULT 0,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. LESSONS
CREATE TABLE lessons (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    lesson_order INTEGER NOT NULL,
    estimated_minutes INTEGER DEFAULT 10,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(course_id, lesson_order)
);

-- 4. COURSE ENROLLMENTS
CREATE TABLE course_enrollments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    UNIQUE(user_id, course_id)
);

-- 5. QUESTIONS
CREATE TABLE questions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT,
    difficulty VARCHAR(20) NOT NULL
        CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    topic VARCHAR(100),
    points INTEGER DEFAULT 10 CHECK (points >= 0),
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. SUBMISSIONS
CREATE TABLE submissions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    submitted_query TEXT NOT NULL,
    is_correct BOOLEAN DEFAULT FALSE,
    score INTEGER DEFAULT 0 CHECK (score >= 0),
    execution_time_ms INTEGER,
    passed_test_cases INTEGER NOT NULL DEFAULT 0 CHECK (passed_test_cases >= 0),
    total_test_cases INTEGER NOT NULL DEFAULT 0 CHECK (total_test_cases >= 0),
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Public samples and private grading fixtures. Only records marked public may
-- be used by question detail and sample execution APIs; hidden outputs remain private.
CREATE TABLE question_test_fixtures (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fixture_key VARCHAR(80) NOT NULL UNIQUE,
    fixture_data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE question_test_cases (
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
);

-- 7. LEARNING ACTIVITY
CREATE TABLE learning_activity (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type VARCHAR(30) NOT NULL
        CHECK (activity_type IN (
            'lesson_completed',
            'question_solved',
            'challenge_completed',
            'quiz_completed'
        )),
    reference_id BIGINT,
    activity_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. ACHIEVEMENTS
CREATE TABLE achievements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(100),
    xp_reward INTEGER DEFAULT 0 CHECK (xp_reward >= 0),
    requirement_type VARCHAR(50) NOT NULL,
    requirement_value INTEGER NOT NULL CHECK (requirement_value > 0)
);

-- 9. USER ACHIEVEMENTS
CREATE TABLE user_achievements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id BIGINT NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
    unlocked_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, achievement_id)
);

-- =========================================
-- INDEXES FOR COMMON QUERIES
-- =========================================

CREATE INDEX idx_lessons_course_id
ON lessons(course_id);

CREATE INDEX idx_enrollments_user_id
ON course_enrollments(user_id);

CREATE INDEX idx_submissions_user_id
ON submissions(user_id);

CREATE INDEX idx_submissions_question_id
ON submissions(question_id);

CREATE INDEX idx_question_test_cases_question_id
ON question_test_cases(question_id, case_order);

CREATE INDEX idx_activity_user_date
ON learning_activity(user_id, activity_date);

CREATE INDEX idx_user_achievements_user
ON user_achievements(user_id);

CREATE INDEX idx_assistant_conversations_user_updated
ON assistant_conversations(user_id, updated_at DESC);

CREATE INDEX idx_assistant_messages_conversation_order
ON assistant_messages(conversation_id, created_at, id);
