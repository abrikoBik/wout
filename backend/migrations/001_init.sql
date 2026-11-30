-- WOUT Database Schema (PostgreSQL 16+)
-- Migration 001: Initial schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users & Authentication
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT NOT NULL UNIQUE,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. User Profiles (1-to-1 with users)
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name               TEXT NOT NULL,
    avatar_url         TEXT,
    avatar_color       VARCHAR(16) NOT NULL DEFAULT '#54f00b',
    badge              TEXT NOT NULL DEFAULT 'Новичок (до 1 года)',
    goal               TEXT NOT NULL DEFAULT 'Набор сухой массы',
    bio                TEXT NOT NULL DEFAULT '',
    gender             TEXT NOT NULL DEFAULT 'Мужской',
    age                SMALLINT NOT NULL DEFAULT 25 CHECK (age BETWEEN 10 AND 120),
    height_cm          NUMERIC(5,1) NOT NULL DEFAULT 178 CHECK (height_cm > 0),
    current_weight_kg  NUMERIC(5,2) NOT NULL DEFAULT 75 CHECK (current_weight_kg > 0),
    start_weight_kg    NUMERIC(5,2) NOT NULL DEFAULT 75 CHECK (start_weight_kg > 0),
    target_weight_kg   NUMERIC(5,2) NOT NULL DEFAULT 75 CHECK (target_weight_kg > 0),
    body_fat_pct       NUMERIC(4,1) NOT NULL DEFAULT 15.0 CHECK (body_fat_pct BETWEEN 1 AND 70),
    total_workouts     INT NOT NULL DEFAULT 0,
    total_tonnage_kg   NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_sets         INT NOT NULL DEFAULT 0,
    training_hours     NUMERIC(8,2) NOT NULL DEFAULT 0,
    current_streak     INT NOT NULL DEFAULT 0,
    joined_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Body Measurements History
CREATE TABLE IF NOT EXISTS body_measurements (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    weight_kg    NUMERIC(5,2) NOT NULL CHECK (weight_kg > 0),
    chest_cm     NUMERIC(5,1),
    biceps_cm    NUMERIC(5,1),
    waist_cm     NUMERIC(5,1),
    hips_cm      NUMERIC(5,1),
    shoulders_cm NUMERIC(5,1),
    neck_cm      NUMERIC(5,1),
    calves_cm    NUMERIC(5,1),
    measured_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_body_measurements_user_date
    ON body_measurements (user_id, measured_at DESC);

-- 4. Muscle Groups Reference
CREATE TABLE IF NOT EXISTS muscle_groups (
    id        VARCHAR(32) PRIMARY KEY,
    label     TEXT NOT NULL,
    label_en  TEXT NOT NULL,
    view_side VARCHAR(16) NOT NULL CHECK (view_side IN ('front', 'back'))
);

-- 5. Exercises Catalog
CREATE TABLE IF NOT EXISTS exercises (
    id              VARCHAR(64) PRIMARY KEY,
    muscle_group_id VARCHAR(32) NOT NULL REFERENCES muscle_groups(id) ON DELETE RESTRICT,
    name            TEXT NOT NULL,
    default_sets    JSONB NOT NULL DEFAULT '[]'::jsonb,
    technique       JSONB NOT NULL DEFAULT '[]'::jsonb,
    video_url       TEXT,
    is_custom       BOOLEAN NOT NULL DEFAULT FALSE,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exercises_muscle_group
    ON exercises (muscle_group_id);

-- 6. Personal Records (1RM)
CREATE TABLE IF NOT EXISTS personal_records (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id   VARCHAR(64) REFERENCES exercises(id) ON DELETE SET NULL,
    exercise_name TEXT NOT NULL,
    category      TEXT NOT NULL,
    weight_kg     NUMERIC(6,2) NOT NULL CHECK (weight_kg >= 0),
    reps          INT NOT NULL CHECK (reps >= 1),
    estimated_1rm NUMERIC(6,2) NOT NULL,
    recorded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_personal_records_user_date
    ON personal_records (user_id, recorded_at DESC);

-- 7. Workout Activity Heatmap Logs
CREATE TABLE IF NOT EXISTS workout_activity_logs (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_date  DATE NOT NULL,
    workouts_count SMALLINT NOT NULL DEFAULT 1 CHECK (workouts_count >= 0),
    UNIQUE (user_id, activity_date)
);

-- 8. Workout Plans & Structure
CREATE TABLE IF NOT EXISTS workout_plans (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    is_active  BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workout_plans_user
    ON workout_plans (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS workout_plan_days (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id   UUID NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
    day_order INT NOT NULL CHECK (day_order >= 1 AND day_order <= 7),
    name      TEXT NOT NULL,
    UNIQUE (plan_id, day_order)
);

CREATE TABLE IF NOT EXISTS workout_plan_exercises (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    day_id          UUID NOT NULL REFERENCES workout_plan_days(id) ON DELETE CASCADE,
    exercise_id     VARCHAR(64) NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
    muscle_group_id VARCHAR(32) NOT NULL REFERENCES muscle_groups(id) ON DELETE RESTRICT,
    exercise_name   TEXT NOT NULL,
    sort_order      INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_plan_exercises_day
    ON workout_plan_exercises (day_id, sort_order);

CREATE TABLE IF NOT EXISTS workout_plan_sets (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_exercise_id UUID NOT NULL REFERENCES workout_plan_exercises(id) ON DELETE CASCADE,
    set_order        INT NOT NULL DEFAULT 0,
    reps             INT NOT NULL CHECK (reps >= 0),
    weight_kg        NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (weight_kg >= 0)
);

CREATE INDEX IF NOT EXISTS idx_plan_sets_exercise
    ON workout_plan_sets (plan_exercise_id, set_order);

-- 9. Nutrition & KBZHU Tracking
CREATE TABLE IF NOT EXISTS nutrition_goals (
    user_id    UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    calories   INT NOT NULL DEFAULT 2200 CHECK (calories > 0),
    proteins_g NUMERIC(6,1) NOT NULL DEFAULT 140 CHECK (proteins_g >= 0),
    fats_g     NUMERIC(6,1) NOT NULL DEFAULT 50 CHECK (fats_g >= 0),
    carbs_g    NUMERIC(6,1) NOT NULL DEFAULT 200 CHECK (carbs_g >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS food_presets (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    proteins_g NUMERIC(6,2) NOT NULL DEFAULT 0,
    fats_g     NUMERIC(6,2) NOT NULL DEFAULT 0,
    carbs_g    NUMERIC(6,2) NOT NULL DEFAULT 0,
    calories   INT NOT NULL DEFAULT 0,
    is_system  BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS nutrition_days (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date   DATE NOT NULL,
    is_workout BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (user_id, log_date)
);

CREATE TABLE IF NOT EXISTS meal_entries (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nutrition_day_id UUID NOT NULL REFERENCES nutrition_days(id) ON DELETE CASCADE,
    meal_type        VARCHAR(16) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'other')),
    food_name        TEXT NOT NULL,
    proteins_g       NUMERIC(6,2) NOT NULL DEFAULT 0,
    fats_g           NUMERIC(6,2) NOT NULL DEFAULT 0,
    carbs_g          NUMERIC(6,2) NOT NULL DEFAULT 0,
    calories         INT NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meal_entries_day
    ON meal_entries (nutrition_day_id, meal_type, created_at);

-- 10. Recipes & Comments
CREATE TABLE IF NOT EXISTS recipes (
    id          VARCHAR(64) PRIMARY KEY,
    author_id   UUID REFERENCES users(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL,
    title       TEXT NOT NULL,
    category    TEXT NOT NULL,
    difficulty  SMALLINT NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
    prep_time   TEXT NOT NULL,
    servings    INT NOT NULL DEFAULT 1 CHECK (servings >= 1),
    image_url   TEXT,
    description TEXT NOT NULL,
    calories    INT NOT NULL DEFAULT 0,
    proteins_g  NUMERIC(6,2) NOT NULL DEFAULT 0,
    fats_g      NUMERIC(6,2) NOT NULL DEFAULT 0,
    carbs_g     NUMERIC(6,2) NOT NULL DEFAULT 0,
    base_rating NUMERIC(3,2) NOT NULL DEFAULT 5.00,
    is_system   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recipes_category_difficulty
    ON recipes (category, difficulty);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id       VARCHAR(64) NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    sort_order      INT NOT NULL,
    ingredient_text TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipe_steps (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id   VARCHAR(64) NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    step_order  INT NOT NULL,
    instruction TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipe_comments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id    VARCHAR(64) NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    author_name  TEXT NOT NULL,
    username     TEXT NOT NULL,
    avatar_url   TEXT,
    rating       SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment_text TEXT NOT NULL,
    is_seed      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recipe_comments_recipe_date
    ON recipe_comments (recipe_id, created_at DESC);
