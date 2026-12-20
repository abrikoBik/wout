package repository

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"

	"github.com/wout/backend/internal/models"
)

type WorkoutRepository struct {
	db *sql.DB
}

func NewWorkoutRepository(db *sql.DB) *WorkoutRepository {
	return &WorkoutRepository{db: db}
}

func (r *WorkoutRepository) ListMuscleGroups(ctx context.Context) ([]models.MuscleGroup, error) {
	rows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT id, label, label_en, view_side
		FROM muscle_groups
		ORDER BY id
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var groups []models.MuscleGroup
	for rows.Next() {
		var mg models.MuscleGroup
		if err := rows.Scan(&mg.ID, &mg.Label, &mg.LabelEn, &mg.ViewSide); err != nil {
			return nil, err
		}
		groups = append(groups, mg)
	}
	return groups, rows.Err()
}

func (r *WorkoutRepository) ListExercises(ctx context.Context, muscleGroup string) ([]models.Exercise, error) {
	query := `
		SELECT id, muscle_group_id, name, default_sets, technique, video_url, is_custom
		FROM exercises
	`
	var args []any
	if muscleGroup != "" {
		query += ` WHERE muscle_group_id = $1`
		args = append(args, muscleGroup)
	}
	query += ` ORDER BY is_custom ASC, name ASC`

	rows, err := session(ctx, r.db).QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []models.Exercise
	for rows.Next() {
		ex, err := scanExercise(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, ex)
	}
	return list, rows.Err()
}

func (r *WorkoutRepository) GetExercise(ctx context.Context, exerciseID string) (*models.Exercise, error) {
	row := session(ctx, r.db).QueryRowContext(ctx, `
		SELECT id, muscle_group_id, name, default_sets, technique, video_url, is_custom
		FROM exercises
		WHERE id = $1
	`, exerciseID)

	ex, err := scanExercise(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &ex, nil
}

type scanner interface {
	Scan(dest ...any) error
}

func scanExercise(s scanner) (models.Exercise, error) {
	var ex models.Exercise
	ex.DefaultSets = []models.ExerciseSet{}
	ex.Technique = []models.TechniqueStep{}
	var defaultSetsRaw, techniqueRaw []byte
	err := s.Scan(
		&ex.ID, &ex.MuscleGroupID, &ex.Name,
		&defaultSetsRaw, &techniqueRaw, &ex.VideoURL, &ex.IsCustom,
	)
	if err != nil {
		return ex, err
	}
	if len(defaultSetsRaw) > 0 {
		_ = json.Unmarshal(defaultSetsRaw, &ex.DefaultSets)
	}
	if len(techniqueRaw) > 0 {
		_ = json.Unmarshal(techniqueRaw, &ex.Technique)
	}
	return ex, nil
}

func (r *WorkoutRepository) ListPlans(ctx context.Context, userID string) ([]models.WorkoutPlan, error) {
	rows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT id, user_id, title, is_active, created_at, updated_at
		FROM workout_plans
		WHERE user_id = $1
		ORDER BY is_active DESC, updated_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var plans []models.WorkoutPlan
	for rows.Next() {
		var p models.WorkoutPlan
		if err := rows.Scan(&p.ID, &p.UserID, &p.Title, &p.IsActive, &p.CreatedAt, &p.UpdatedAt); err != nil {
			return nil, err
		}
		plans = append(plans, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range plans {
		days, err := r.loadPlanDays(ctx, plans[i].ID)
		if err != nil {
			return nil, err
		}
		plans[i].Days = days
	}
	return plans, nil
}

func (r *WorkoutRepository) GetPlan(ctx context.Context, userID, planID string) (*models.WorkoutPlan, error) {
	var p models.WorkoutPlan
	err := session(ctx, r.db).QueryRowContext(ctx, `
		SELECT id, user_id, title, is_active, created_at, updated_at
		FROM workout_plans
		WHERE id = $1 AND user_id = $2
	`, planID, userID).Scan(&p.ID, &p.UserID, &p.Title, &p.IsActive, &p.CreatedAt, &p.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}

	days, err := r.loadPlanDays(ctx, p.ID)
	if err != nil {
		return nil, err
	}
	p.Days = days
	return &p, nil
}

func (r *WorkoutRepository) loadPlanDays(ctx context.Context, planID string) ([]models.WorkoutPlanDay, error) {
	dayRows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT id, day_order, name
		FROM workout_plan_days
		WHERE plan_id = $1
		ORDER BY day_order ASC
	`, planID)
	if err != nil {
		return nil, err
	}
	defer dayRows.Close()

	var days []models.WorkoutPlanDay
	for dayRows.Next() {
		var d models.WorkoutPlanDay
		if err := dayRows.Scan(&d.ID, &d.DayOrder, &d.Name); err != nil {
			return nil, err
		}
		d.Exercises = []models.WorkoutPlanExercise{}
		days = append(days, d)
	}
	if err := dayRows.Err(); err != nil {
		return nil, err
	}

	for i := range days {
		exRows, err := session(ctx, r.db).QueryContext(ctx, `
			SELECT id, exercise_id, muscle_group_id, exercise_name, sort_order
			FROM workout_plan_exercises
			WHERE day_id = $1
			ORDER BY sort_order ASC
		`, days[i].ID)
		if err != nil {
			return nil, err
		}

		var exercises []models.WorkoutPlanExercise
		for exRows.Next() {
			var ex models.WorkoutPlanExercise
			if err := exRows.Scan(&ex.ID, &ex.ExerciseID, &ex.MuscleGroupID, &ex.Name, &ex.SortOrder); err != nil {
				_ = exRows.Close()
				return nil, err
			}
			ex.Sets = []models.WorkoutPlanSet{}
			exercises = append(exercises, ex)
		}
		_ = exRows.Close()
		if err := exRows.Err(); err != nil {
			return nil, err
		}

		for j := range exercises {
			setRows, err := session(ctx, r.db).QueryContext(ctx, `
				SELECT id, set_order, reps, weight_kg
				FROM workout_plan_sets
				WHERE plan_exercise_id = $1
				ORDER BY set_order ASC
			`, exercises[j].ID)
			if err != nil {
				return nil, err
			}
			for setRows.Next() {
				var s models.WorkoutPlanSet
				if err := setRows.Scan(&s.ID, &s.SetOrder, &s.Reps, &s.Weight); err != nil {
					_ = setRows.Close()
					return nil, err
				}
				exercises[j].Sets = append(exercises[j].Sets, s)
			}
			_ = setRows.Close()
		}
		days[i].Exercises = exercises
	}

	return days, nil
}

type SavePlanInput struct {
	Title    string             `json:"title"`
	IsActive bool               `json:"isActive"`
	Days     []SavePlanDayInput `json:"days"`
}

type SavePlanDayInput struct {
	Name      string                  `json:"name"`
	Exercises []SavePlanExerciseInput `json:"exercises"`
}

type SavePlanExerciseInput struct {
	ExerciseID    string               `json:"exerciseId"`
	MuscleGroupID string               `json:"muscleGroup"`
	Name          string               `json:"name"`
	Sets          []models.ExerciseSet `json:"sets"`
}

// UpsertPlan creates a new plan (when planID == "") or replaces the structure of an existing plan.
func (r *WorkoutRepository) UpsertPlan(ctx context.Context, userID, planID string, input SavePlanInput) (*models.WorkoutPlan, error) {
	tx, err := begin(ctx, r.db)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	if input.IsActive {
		if _, err := tx.ExecContext(ctx, `UPDATE workout_plans SET is_active = FALSE WHERE user_id = $1`, userID); err != nil {
			return nil, err
		}
	}

	if planID == "" {
		err = tx.QueryRowContext(ctx, `
			INSERT INTO workout_plans (user_id, title, is_active)
			VALUES ($1, $2, $3)
			RETURNING id
		`, userID, input.Title, input.IsActive).Scan(&planID)
		if err != nil {
			return nil, fmt.Errorf("create plan: %w", err)
		}
	} else {
		res, err := tx.ExecContext(ctx, `
			UPDATE workout_plans SET title = $3, is_active = $4, updated_at = NOW()
			WHERE id = $1 AND user_id = $2
		`, planID, userID, input.Title, input.IsActive)
		if err != nil {
			return nil, err
		}
		n, _ := res.RowsAffected()
		if n == 0 {
			return nil, ErrNotFound
		}
		if _, err := tx.ExecContext(ctx, `DELETE FROM workout_plan_days WHERE plan_id = $1`, planID); err != nil {
			return nil, err
		}
	}

	for dayIdx, day := range input.Days {
		var dayID string
		dayName := day.Name
		if dayName == "" {
			dayName = fmt.Sprintf("День %d", dayIdx+1)
		}
		if err := tx.QueryRowContext(ctx, `
			INSERT INTO workout_plan_days (plan_id, day_order, name)
			VALUES ($1, $2, $3)
			RETURNING id
		`, planID, dayIdx+1, dayName).Scan(&dayID); err != nil {
			return nil, err
		}

		for exIdx, ex := range day.Exercises {
			var planExID string
			if err := tx.QueryRowContext(ctx, `
				INSERT INTO workout_plan_exercises (day_id, exercise_id, muscle_group_id, exercise_name, sort_order)
				VALUES ($1, $2, $3, $4, $5)
				RETURNING id
			`, dayID, ex.ExerciseID, ex.MuscleGroupID, ex.Name, exIdx+1).Scan(&planExID); err != nil {
				return nil, err
			}

			for setIdx, s := range ex.Sets {
				if _, err := tx.ExecContext(ctx, `
					INSERT INTO workout_plan_sets (plan_exercise_id, set_order, reps, weight_kg)
					VALUES ($1, $2, $3, $4)
				`, planExID, setIdx+1, s.Reps, s.Weight); err != nil {
					return nil, err
				}
			}
		}
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return r.GetPlan(ctx, userID, planID)
}

func (r *WorkoutRepository) DeletePlan(ctx context.Context, userID, planID string) error {
	res, err := session(ctx, r.db).ExecContext(ctx, `DELETE FROM workout_plans WHERE id = $1 AND user_id = $2`, planID, userID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return ErrNotFound
	}
	return nil
}
