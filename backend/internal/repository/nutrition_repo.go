package repository

import (
	"context"
	"database/sql"
	"errors"

	"github.com/wout/backend/internal/models"
)

type NutritionRepository struct {
	db *sql.DB
}

func NewNutritionRepository(db *sql.DB) *NutritionRepository {
	return &NutritionRepository{db: db}
}

func (r *NutritionRepository) GetGoals(ctx context.Context, userID string) (*models.NutritionGoals, error) {
	var g models.NutritionGoals
	err := session(ctx, r.db).QueryRowContext(ctx, `
		SELECT calories, proteins_g, fats_g, carbs_g
		FROM nutrition_goals
		WHERE user_id = $1
	`, userID).Scan(&g.Calories, &g.ProteinsG, &g.FatsG, &g.CarbsG)
	if errors.Is(err, sql.ErrNoRows) {
		return &models.NutritionGoals{Calories: 2200, ProteinsG: 140, FatsG: 50, CarbsG: 200}, nil
	}
	if err != nil {
		return nil, err
	}
	return &g, nil
}

func (r *NutritionRepository) UpsertGoals(ctx context.Context, userID string, g models.NutritionGoals) (*models.NutritionGoals, error) {
	var out models.NutritionGoals
	err := session(ctx, r.db).QueryRowContext(ctx, `
		INSERT INTO nutrition_goals (user_id, calories, proteins_g, fats_g, carbs_g, updated_at)
		VALUES ($1, $2, $3, $4, $5, NOW())
		ON CONFLICT (user_id) DO UPDATE
		SET calories = EXCLUDED.calories,
		    proteins_g = EXCLUDED.proteins_g,
		    fats_g = EXCLUDED.fats_g,
		    carbs_g = EXCLUDED.carbs_g,
		    updated_at = NOW()
		RETURNING calories, proteins_g, fats_g, carbs_g
	`, userID, g.Calories, g.ProteinsG, g.FatsG, g.CarbsG).Scan(&out.Calories, &out.ProteinsG, &out.FatsG, &out.CarbsG)
	if err != nil {
		return nil, err
	}
	return &out, nil
}

func (r *NutritionRepository) ListPresets(ctx context.Context, userID string) ([]models.FoodPreset, error) {
	var rows *sql.Rows
	var err error
	if userID == "" {
		rows, err = session(ctx, r.db).QueryContext(ctx, `
			SELECT id, name, proteins_g, fats_g, carbs_g, calories, is_system
			FROM food_presets
			WHERE is_system = TRUE
			ORDER BY name ASC
		`)
	} else {
		rows, err = session(ctx, r.db).QueryContext(ctx, `
			SELECT id, name, proteins_g, fats_g, carbs_g, calories, is_system
			FROM food_presets
			WHERE is_system = TRUE OR user_id = $1
			ORDER BY is_system DESC, name ASC
		`, userID)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var presets []models.FoodPreset
	for rows.Next() {
		var fp models.FoodPreset
		if err := rows.Scan(&fp.ID, &fp.Name, &fp.ProteinsG, &fp.FatsG, &fp.CarbsG, &fp.Calories, &fp.IsSystem); err != nil {
			return nil, err
		}
		presets = append(presets, fp)
	}
	return presets, rows.Err()
}

func (r *NutritionRepository) ListDays(ctx context.Context, userID, fromDate, toDate string) ([]models.NutritionDay, error) {
	rows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT nd.id, TO_CHAR(nd.log_date, 'YYYY-MM-DD'), nd.is_workout
		FROM nutrition_days nd
		WHERE nd.user_id = $1
		  AND nd.log_date >= $2::date
		  AND nd.log_date <= $3::date
		ORDER BY nd.log_date ASC
	`, userID, fromDate, toDate)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	type dayRow struct {
		id  string
		day models.NutritionDay
	}
	var dayRows []dayRow
	for rows.Next() {
		var dr dayRow
		dr.day.Meals = map[string][]models.MealEntry{
			"breakfast": {},
			"lunch":     {},
			"dinner":    {},
			"other":     {},
		}
		if err := rows.Scan(&dr.id, &dr.day.Date, &dr.day.IsWorkout); err != nil {
			return nil, err
		}
		dayRows = append(dayRows, dr)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	result := make([]models.NutritionDay, 0, len(dayRows))
	for i := range dayRows {
		mRows, err := session(ctx, r.db).QueryContext(ctx, `
			SELECT id, meal_type, food_name, proteins_g, fats_g, carbs_g, calories, created_at
			FROM meal_entries
			WHERE nutrition_day_id = $1
			ORDER BY created_at ASC
		`, dayRows[i].id)
		if err != nil {
			return nil, err
		}
		for mRows.Next() {
			var e models.MealEntry
			if err := mRows.Scan(&e.ID, &e.MealType, &e.Name, &e.ProteinsG, &e.FatsG, &e.CarbsG, &e.Calories, &e.CreatedAt); err != nil {
				_ = mRows.Close()
				return nil, err
			}
			dayRows[i].day.Meals[e.MealType] = append(dayRows[i].day.Meals[e.MealType], e)
		}
		_ = mRows.Close()
		result = append(result, dayRows[i].day)
	}
	return result, nil
}

func (r *NutritionRepository) GetDay(ctx context.Context, userID, dateStr string) (*models.NutritionDay, error) {
	day := &models.NutritionDay{
		Date:      dateStr,
		IsWorkout: false,
		Meals: map[string][]models.MealEntry{
			"breakfast": {},
			"lunch":     {},
			"dinner":    {},
			"other":     {},
		},
	}

	var dayID string
	err := session(ctx, r.db).QueryRowContext(ctx, `
		SELECT id, is_workout
		FROM nutrition_days
		WHERE user_id = $1 AND log_date = $2::date
	`, userID, dateStr).Scan(&dayID, &day.IsWorkout)
	if errors.Is(err, sql.ErrNoRows) {
		return day, nil
	}
	if err != nil {
		return nil, err
	}

	rows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT id, meal_type, food_name, proteins_g, fats_g, carbs_g, calories, created_at
		FROM meal_entries
		WHERE nutrition_day_id = $1
		ORDER BY created_at ASC
	`, dayID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var e models.MealEntry
		if err := rows.Scan(&e.ID, &e.MealType, &e.Name, &e.ProteinsG, &e.FatsG, &e.CarbsG, &e.Calories, &e.CreatedAt); err != nil {
			return nil, err
		}
		day.Meals[e.MealType] = append(day.Meals[e.MealType], e)
	}
	return day, rows.Err()
}

func (r *NutritionRepository) ToggleWorkoutDay(ctx context.Context, userID, dateStr string) (*models.NutritionDay, error) {
	tx, err := begin(ctx, r.db)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	var isWorkout bool
	if err := tx.QueryRowContext(ctx, `
		INSERT INTO nutrition_days (user_id, log_date, is_workout)
		VALUES ($1, $2::date, TRUE)
		ON CONFLICT (user_id, log_date)
		DO UPDATE SET is_workout = NOT nutrition_days.is_workout
		RETURNING is_workout
	`, userID, dateStr).Scan(&isWorkout); err != nil {
		return nil, err
	}

	count := 0
	if isWorkout {
		count = 1
	}
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO workout_activity_logs (user_id, activity_date, workouts_count)
		VALUES ($1, $2::date, $3)
		ON CONFLICT (user_id, activity_date)
		DO UPDATE SET workouts_count = EXCLUDED.workouts_count
	`, userID, dateStr, count); err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return r.GetDay(ctx, userID, dateStr)
}

func (r *NutritionRepository) AddMealEntry(ctx context.Context, userID, dateStr string, entry models.MealEntry) (*models.MealEntry, error) {
	tx, err := begin(ctx, r.db)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	var dayID string
	err = tx.QueryRowContext(ctx, `
		INSERT INTO nutrition_days (user_id, log_date)
		VALUES ($1, $2::date)
		ON CONFLICT (user_id, log_date) DO UPDATE SET log_date = EXCLUDED.log_date
		RETURNING id
	`, userID, dateStr).Scan(&dayID)
	if err != nil {
		return nil, err
	}

	var created models.MealEntry
	err = tx.QueryRowContext(ctx, `
		INSERT INTO meal_entries (nutrition_day_id, meal_type, food_name, proteins_g, fats_g, carbs_g, calories)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, meal_type, food_name, proteins_g, fats_g, carbs_g, calories, created_at
	`, dayID, entry.MealType, entry.Name, entry.ProteinsG, entry.FatsG, entry.CarbsG, entry.Calories).Scan(
		&created.ID, &created.MealType, &created.Name, &created.ProteinsG,
		&created.FatsG, &created.CarbsG, &created.Calories, &created.CreatedAt,
	)
	if err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &created, nil
}

func (r *NutritionRepository) DeleteMealEntry(ctx context.Context, userID, entryID string) error {
	res, err := session(ctx, r.db).ExecContext(ctx, `
		DELETE FROM meal_entries me
		USING nutrition_days nd
		WHERE me.nutrition_day_id = nd.id
		  AND me.id = $1
		  AND nd.user_id = $2
	`, entryID, userID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return ErrNotFound
	}
	return nil
}
