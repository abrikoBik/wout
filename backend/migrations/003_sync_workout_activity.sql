-- Migration 003: Sync existing workout days between nutrition_days and workout_activity_logs

INSERT INTO workout_activity_logs (user_id, activity_date, workouts_count)
SELECT user_id, log_date, 1
FROM nutrition_days
WHERE is_workout = TRUE
ON CONFLICT (user_id, activity_date) DO UPDATE SET workouts_count = 1;

INSERT INTO nutrition_days (user_id, log_date, is_workout)
SELECT user_id, activity_date, TRUE
FROM workout_activity_logs
WHERE workouts_count > 0
ON CONFLICT (user_id, log_date) DO UPDATE SET is_workout = TRUE;
