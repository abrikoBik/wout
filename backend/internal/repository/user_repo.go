package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/wout/backend/internal/models"
)

type UserRepository struct {
	db *sql.DB
}

func NewUserRepository(db *sql.DB) *UserRepository {
	return &UserRepository{db: db}
}

type CreateUserParams struct {
	Email           string
	Username        string
	PasswordHash    string
	Name            string
	AvatarURL       *string
	Goal            string
	HeightCm        float64
	CurrentWeightKg float64
}

// CreateUserWithDefaults atomically creates a user, profile, initial measurement,
// default nutrition goals, and an empty starter workout plan.
func (r *UserRepository) CreateUserWithDefaults(ctx context.Context, p CreateUserParams) (*models.User, *models.UserProfile, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, nil, err
	}
	defer func() { _ = tx.Rollback() }()

	var exists bool
	err = tx.QueryRowContext(ctx,
		`SELECT EXISTS(SELECT 1 FROM users WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($2))`,
		p.Email, p.Username,
	).Scan(&exists)
	if err != nil {
		return nil, nil, err
	}
	if exists {
		return nil, nil, ErrConflict
	}

	var user models.User
	err = tx.QueryRowContext(ctx, `
		INSERT INTO users (email, username, password_hash)
		VALUES ($1, $2, $3)
		RETURNING id, email, username, password_hash, created_at, updated_at
	`, strings.ToLower(p.Email), p.Username, p.PasswordHash).Scan(
		&user.ID, &user.Email, &user.Username, &user.PasswordHash, &user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("insert user: %w", err)
	}

	var profile models.UserProfile
	err = tx.QueryRowContext(ctx, `
		INSERT INTO user_profiles (
			user_id, name, avatar_url, goal, height_cm,
			current_weight_kg, start_weight_kg, target_weight_kg
		)
		VALUES ($1, $2, $3, $4, $5, $6, $6, $6)
		RETURNING user_id, name, avatar_url, avatar_color, badge, goal, bio, gender, age,
		          height_cm, current_weight_kg, start_weight_kg, target_weight_kg, body_fat_pct,
		          total_workouts, total_tonnage_kg, total_sets, training_hours, current_streak,
		          joined_at, updated_at
	`, user.ID, p.Name, p.AvatarURL, p.Goal, p.HeightCm, p.CurrentWeightKg).Scan(
		&profile.UserID, &profile.Name, &profile.AvatarUrl, &profile.AvatarColor,
		&profile.Badge, &profile.Goal, &profile.Bio, &profile.Gender, &profile.Age,
		&profile.HeightCm, &profile.CurrentWeightKg, &profile.StartWeightKg,
		&profile.TargetWeightKg, &profile.BodyFatPct,
		&profile.Stats.TotalWorkouts, &profile.Stats.TotalTonnageKg,
		&profile.Stats.TotalSets, &profile.Stats.TrainingHours, &profile.Stats.CurrentStreak,
		&profile.JoinedAt, &profile.UpdatedAt,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("insert profile: %w", err)
	}
	profile.Username = user.Username
	profile.Email = user.Email

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO body_measurements (user_id, weight_kg, chest_cm, biceps_cm, waist_cm, hips_cm, shoulders_cm, neck_cm, calves_cm)
		VALUES ($1, $2, 100, 35, 80, 95, 115, 38, 36)
	`, user.ID, p.CurrentWeightKg); err != nil {
		return nil, nil, fmt.Errorf("insert initial measurement: %w", err)
	}

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO nutrition_goals (user_id) VALUES ($1)
	`, user.ID); err != nil {
		return nil, nil, fmt.Errorf("insert nutrition goals: %w", err)
	}

	var planID string
	if err := tx.QueryRowContext(ctx, `
		INSERT INTO workout_plans (user_id, title, is_active)
		VALUES ($1, 'Мой тренировочный план', TRUE)
		RETURNING id
	`, user.ID).Scan(&planID); err != nil {
		return nil, nil, fmt.Errorf("insert default workout plan: %w", err)
	}

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO workout_plan_days (plan_id, day_order, name)
		VALUES ($1, 1, 'День 1')
	`, planID); err != nil {
		return nil, nil, fmt.Errorf("insert default plan day: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, nil, err
	}
	return &user, &profile, nil
}

// EnsureDemoUser returns the demo athlete account (creating it with rich seed data on first call).
func (r *UserRepository) EnsureDemoUser(ctx context.Context, passwordHash string) (*models.User, *models.UserProfile, error) {
	if existing, err := r.FindByIdentifier(ctx, "alex@wout.app"); err == nil {
		profile, err := r.GetProfile(ctx, existing.ID)
		if err != nil {
			return nil, nil, err
		}
		return existing, profile, nil
	}

	user, _, err := r.CreateUserWithDefaults(ctx, CreateUserParams{
		Email:           "alex@wout.app",
		Username:        "alex_wolf",
		PasswordHash:    passwordHash,
		Name:            "Александр Волков",
		Goal:            "Набор сухой массы",
		HeightCm:        182,
		CurrentWeightKg: 78.5,
	})
	if err != nil {
		return nil, nil, err
	}

	_, _ = r.db.ExecContext(ctx, `
		UPDATE user_profiles
		SET badge = 'PRO Атлет',
		    bio = 'Силовые тренировки 4 раза в неделю. Базовый тренинг, строгий контроль КБЖУ и дисциплина.',
		    age = 26,
		    start_weight_kg = 73.0,
		    target_weight_kg = 83.0,
		    body_fat_pct = 13.8,
		    total_workouts = 148,
		    total_tonnage_kg = 52400,
		    total_sets = 1820,
		    training_hours = 96,
		    current_streak = 18
		WHERE user_id = $1
	`, user.ID)

	_, _ = r.db.ExecContext(ctx, `
		UPDATE body_measurements
		SET chest_cm = 108, biceps_cm = 39.5, waist_cm = 79, hips_cm = 59, shoulders_cm = 124, neck_cm = 40.5, calves_cm = 38.5
		WHERE user_id = $1
	`, user.ID)

	_, _ = r.db.ExecContext(ctx, `
		INSERT INTO personal_records (user_id, exercise_id, exercise_name, category, weight_kg, reps, estimated_1rm) VALUES
		($1, 'bench-press', 'Жим штанги лёжа', 'Грудь', 115, 4, 130),
		($1, 'overhead-press', 'Армейский жим стоя', 'Плечи', 75, 5, 88),
		($1, 'pull-ups', 'Подтягивания с весом', 'Спина', 27.5, 6, 33)
	`, user.ID)

	profile, err := r.GetProfile(ctx, user.ID)
	if err != nil {
		return nil, nil, err
	}
	return user, profile, nil
}

// FindByIdentifier looks up a user by email or username (case-insensitive).
func (r *UserRepository) FindByIdentifier(ctx context.Context, identifier string) (*models.User, error) {
	var user models.User
	err := r.db.QueryRowContext(ctx, `
		SELECT id, email, username, password_hash, created_at, updated_at
		FROM users
		WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)
	`, strings.TrimSpace(identifier)).Scan(
		&user.ID, &user.Email, &user.Username, &user.PasswordHash, &user.CreatedAt, &user.UpdatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetProfile fetches the user profile joined with users table.
func (r *UserRepository) GetProfile(ctx context.Context, userID string) (*models.UserProfile, error) {
	var profile models.UserProfile
	err := r.db.QueryRowContext(ctx, `
		SELECT u.id, u.username, u.email,
		       p.name, p.avatar_url, p.avatar_color, p.badge, p.goal, p.bio, p.gender, p.age,
		       p.height_cm, p.current_weight_kg, p.start_weight_kg, p.target_weight_kg, p.body_fat_pct,
		       p.total_workouts, p.total_tonnage_kg, p.total_sets, p.training_hours, p.current_streak,
		       p.joined_at, p.updated_at
		FROM users u
		JOIN user_profiles p ON p.user_id = u.id
		WHERE u.id = $1
	`, userID).Scan(
		&profile.UserID, &profile.Username, &profile.Email,
		&profile.Name, &profile.AvatarUrl, &profile.AvatarColor, &profile.Badge, &profile.Goal,
		&profile.Bio, &profile.Gender, &profile.Age, &profile.HeightCm,
		&profile.CurrentWeightKg, &profile.StartWeightKg, &profile.TargetWeightKg, &profile.BodyFatPct,
		&profile.Stats.TotalWorkouts, &profile.Stats.TotalTonnageKg,
		&profile.Stats.TotalSets, &profile.Stats.TrainingHours, &profile.Stats.CurrentStreak,
		&profile.JoinedAt, &profile.UpdatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	return &profile, err
}

type UpdateProfileParams struct {
	Name            *string  `json:"name"`
	Username        *string  `json:"username"`
	AvatarURL       *string  `json:"avatarUrl"`
	ClearAvatar     bool     `json:"clearAvatar"`
	Badge           *string  `json:"badge"`
	Goal            *string  `json:"goal"`
	Bio             *string  `json:"bio"`
	Gender          *string  `json:"gender"`
	Age             *int     `json:"age"`
	HeightCm        *float64 `json:"height"`
	CurrentWeightKg *float64 `json:"currentWeight"`
	StartWeightKg   *float64 `json:"startWeight"`
	TargetWeightKg  *float64 `json:"targetWeight"`
	BodyFatPct      *float64 `json:"bodyFat"`
}

func (r *UserRepository) UpdateProfile(ctx context.Context, userID string, p UpdateProfileParams) (*models.UserProfile, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	if p.Username != nil && strings.TrimSpace(*p.Username) != "" {
		clean := strings.TrimSpace(*p.Username)
		if _, err := tx.ExecContext(ctx, `UPDATE users SET username = $2, updated_at = NOW() WHERE id = $1`, userID, clean); err != nil {
			return nil, ErrConflict
		}
	}

	if p.ClearAvatar {
		if _, err := tx.ExecContext(ctx, `UPDATE user_profiles SET avatar_url = NULL, updated_at = NOW() WHERE user_id = $1`, userID); err != nil {
			return nil, err
		}
	} else if p.AvatarURL != nil {
		if _, err := tx.ExecContext(ctx, `UPDATE user_profiles SET avatar_url = $2, updated_at = NOW() WHERE user_id = $1`, userID, *p.AvatarURL); err != nil {
			return nil, err
		}
	}

	if _, err := tx.ExecContext(ctx, `
		UPDATE user_profiles
		SET name = COALESCE($2, name),
		    badge = COALESCE($3, badge),
		    goal = COALESCE($4, goal),
		    bio = COALESCE($5, bio),
		    gender = COALESCE($6, gender),
		    age = COALESCE($7, age),
		    height_cm = COALESCE($8, height_cm),
		    current_weight_kg = COALESCE($9, current_weight_kg),
		    start_weight_kg = COALESCE($10, start_weight_kg),
		    target_weight_kg = COALESCE($11, target_weight_kg),
		    body_fat_pct = COALESCE($12, body_fat_pct),
		    updated_at = NOW()
		WHERE user_id = $1
	`, userID, p.Name, p.Badge, p.Goal, p.Bio, p.Gender, p.Age, p.HeightCm,
		p.CurrentWeightKg, p.StartWeightKg, p.TargetWeightKg, p.BodyFatPct); err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return r.GetProfile(ctx, userID)
}

func (r *UserRepository) ListMeasurements(ctx context.Context, userID string) ([]models.BodyMeasurement, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, user_id, weight_kg, chest_cm, biceps_cm, waist_cm, hips_cm, shoulders_cm, neck_cm, calves_cm, measured_at
		FROM body_measurements
		WHERE user_id = $1
		ORDER BY measured_at DESC
		LIMIT 50
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var result []models.BodyMeasurement
	for rows.Next() {
		var m models.BodyMeasurement
		if err := rows.Scan(
			&m.ID, &m.UserID, &m.WeightKg, &m.ChestCm, &m.BicepsCm,
			&m.WaistCm, &m.HipsCm, &m.ShouldersCm, &m.NeckCm, &m.CalvesCm, &m.MeasuredAt,
		); err != nil {
			return nil, err
		}
		result = append(result, m)
	}
	return result, rows.Err()
}

func (r *UserRepository) AddMeasurement(ctx context.Context, userID string, m models.BodyMeasurement) (*models.BodyMeasurement, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	var created models.BodyMeasurement
	err = tx.QueryRowContext(ctx, `
		INSERT INTO body_measurements (user_id, weight_kg, chest_cm, biceps_cm, waist_cm, hips_cm, shoulders_cm, neck_cm, calves_cm)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, user_id, weight_kg, chest_cm, biceps_cm, waist_cm, hips_cm, shoulders_cm, neck_cm, calves_cm, measured_at
	`, userID, m.WeightKg, m.ChestCm, m.BicepsCm, m.WaistCm, m.HipsCm, m.ShouldersCm, m.NeckCm, m.CalvesCm).Scan(
		&created.ID, &created.UserID, &created.WeightKg, &created.ChestCm, &created.BicepsCm,
		&created.WaistCm, &created.HipsCm, &created.ShouldersCm, &created.NeckCm, &created.CalvesCm, &created.MeasuredAt,
	)
	if err != nil {
		return nil, err
	}

	if _, err := tx.ExecContext(ctx, `
		UPDATE user_profiles SET current_weight_kg = $2, updated_at = NOW() WHERE user_id = $1
	`, userID, m.WeightKg); err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &created, nil
}

func (r *UserRepository) ListPersonalRecords(ctx context.Context, userID string) ([]models.PersonalRecord, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, user_id, exercise_id, exercise_name, category, weight_kg, reps, estimated_1rm, recorded_at
		FROM personal_records
		WHERE user_id = $1
		ORDER BY recorded_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []models.PersonalRecord
	for rows.Next() {
		var pr models.PersonalRecord
		if err := rows.Scan(
			&pr.ID, &pr.UserID, &pr.ExerciseID, &pr.ExerciseName,
			&pr.Category, &pr.WeightKg, &pr.Reps, &pr.Estimated1RM, &pr.RecordedAt,
		); err != nil {
			return nil, err
		}
		list = append(list, pr)
	}
	return list, rows.Err()
}

func (r *UserRepository) AddPersonalRecord(ctx context.Context, userID string, pr models.PersonalRecord) (*models.PersonalRecord, error) {
	// Epley formula: 1RM = weight * (1 + reps/30)
	est1RM := pr.WeightKg
	if pr.Reps > 1 && pr.WeightKg > 0 {
		est1RM = math.Round(pr.WeightKg * (1 + float64(pr.Reps)/30.0))
	}

	var created models.PersonalRecord
	err := r.db.QueryRowContext(ctx, `
		INSERT INTO personal_records (user_id, exercise_id, exercise_name, category, weight_kg, reps, estimated_1rm)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, user_id, exercise_id, exercise_name, category, weight_kg, reps, estimated_1rm, recorded_at
	`, userID, pr.ExerciseID, pr.ExerciseName, pr.Category, pr.WeightKg, pr.Reps, est1RM).Scan(
		&created.ID, &created.UserID, &created.ExerciseID, &created.ExerciseName,
		&created.Category, &created.WeightKg, &created.Reps, &created.Estimated1RM, &created.RecordedAt,
	)
	if err != nil {
		return nil, err
	}
	return &created, nil
}

func (r *UserRepository) DeletePersonalRecord(ctx context.Context, userID, recordID string) error {
	res, err := r.db.ExecContext(ctx, `
		DELETE FROM personal_records WHERE id = $1 AND user_id = $2
	`, recordID, userID)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *UserRepository) ListActivity(ctx context.Context, userID string, daysBack int) ([]models.ActivityLog, error) {
	since := time.Now().UTC().AddDate(0, 0, -daysBack).Format("2006-01-02")
	rows, err := r.db.QueryContext(ctx, `
		SELECT TO_CHAR(activity_date, 'YYYY-MM-DD'), workouts_count
		FROM workout_activity_logs
		WHERE user_id = $1 AND activity_date >= $2::date
		ORDER BY activity_date ASC
	`, userID, since)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var logs []models.ActivityLog
	for rows.Next() {
		var l models.ActivityLog
		if err := rows.Scan(&l.Date, &l.WorkoutsCount); err != nil {
			return nil, err
		}
		logs = append(logs, l)
	}
	return logs, rows.Err()
}

func (r *UserRepository) ToggleActivity(ctx context.Context, userID, dateStr string) (*models.ActivityLog, error) {
	var count int
	err := r.db.QueryRowContext(ctx, `
		INSERT INTO workout_activity_logs (user_id, activity_date, workouts_count)
		VALUES ($1, $2::date, 1)
		ON CONFLICT (user_id, activity_date)
		DO UPDATE SET workouts_count = CASE
			WHEN workout_activity_logs.workouts_count > 0 THEN 0
			ELSE 1
		END
		RETURNING workouts_count
	`, userID, dateStr).Scan(&count)
	if err != nil {
		return nil, err
	}
	return &models.ActivityLog{Date: dateStr, WorkoutsCount: count}, nil
}
