package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/wout/backend/internal/models"
)

type RecipeRepository struct {
	db *sql.DB
}

func NewRecipeRepository(db *sql.DB) *RecipeRepository {
	return &RecipeRepository{db: db}
}

type RecipeFilter struct {
	Category   string
	Difficulty int
	Query      string
}

func (r *RecipeRepository) List(ctx context.Context, f RecipeFilter) ([]models.Recipe, error) {
	query := `
		SELECT r.id, r.author_id, r.author_name, r.title, r.category, r.difficulty, r.prep_time, r.servings,
		       r.image_url, r.description, r.calories, r.proteins_g, r.fats_g, r.carbs_g,
		       COALESCE((SELECT ROUND(AVG(rc.rating)::numeric, 2) FROM recipe_comments rc WHERE rc.recipe_id = r.id), 0) AS rating,
		       r.is_system, r.created_at
		FROM recipes r
		WHERE 1=1
	`
	var args []any
	argIdx := 1

	if f.Category != "" && f.Category != "Все" {
		query += fmt.Sprintf(" AND r.category = $%d", argIdx)
		args = append(args, f.Category)
		argIdx++
	}
	if f.Difficulty >= 1 && f.Difficulty <= 3 {
		query += fmt.Sprintf(" AND r.difficulty = $%d", argIdx)
		args = append(args, f.Difficulty)
		argIdx++
	}
	if q := strings.TrimSpace(f.Query); q != "" {
		query += fmt.Sprintf(" AND (r.title ILIKE $%d OR r.description ILIKE $%d)", argIdx, argIdx)
		args = append(args, "%"+q+"%")
		argIdx++
	}
	query += ` ORDER BY r.is_system DESC, r.created_at DESC`

	rows, err := session(ctx, r.db).QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var recipes []models.Recipe
	for rows.Next() {
		var rec models.Recipe
		if err := rows.Scan(
			&rec.ID, &rec.AuthorID, &rec.AuthorName, &rec.Title, &rec.Category,
			&rec.Difficulty, &rec.PrepTime, &rec.Servings, &rec.ImageURL, &rec.Description,
			&rec.KBZHU.Calories, &rec.KBZHU.ProteinsG, &rec.KBZHU.FatsG, &rec.KBZHU.CarbsG,
			&rec.Rating, &rec.IsSystem, &rec.CreatedAt,
		); err != nil {
			return nil, err
		}
		rec.Ingredients = []string{}
		rec.Steps = []string{}
		recipes = append(recipes, rec)
	}
	return recipes, rows.Err()
}

func (r *RecipeRepository) GetByID(ctx context.Context, recipeID string) (*models.Recipe, error) {
	var rec models.Recipe
	rec.Ingredients = []string{}
	rec.Steps = []string{}
	err := session(ctx, r.db).QueryRowContext(ctx, `
		SELECT r.id, r.author_id, r.author_name, r.title, r.category, r.difficulty, r.prep_time, r.servings,
		       r.image_url, r.description, r.calories, r.proteins_g, r.fats_g, r.carbs_g,
		       COALESCE((SELECT ROUND(AVG(rc.rating)::numeric, 2) FROM recipe_comments rc WHERE rc.recipe_id = r.id), 0) AS rating,
		       r.is_system, r.created_at
		FROM recipes r
		WHERE r.id = $1
	`, recipeID).Scan(
		&rec.ID, &rec.AuthorID, &rec.AuthorName, &rec.Title, &rec.Category,
		&rec.Difficulty, &rec.PrepTime, &rec.Servings, &rec.ImageURL, &rec.Description,
		&rec.KBZHU.Calories, &rec.KBZHU.ProteinsG, &rec.KBZHU.FatsG, &rec.KBZHU.CarbsG,
		&rec.Rating, &rec.IsSystem, &rec.CreatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}

	ingRows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT ingredient_text FROM recipe_ingredients WHERE recipe_id = $1 ORDER BY sort_order ASC
	`, recipeID)
	if err != nil {
		return nil, err
	}
	defer ingRows.Close()
	for ingRows.Next() {
		var line string
		if err := ingRows.Scan(&line); err != nil {
			return nil, err
		}
		rec.Ingredients = append(rec.Ingredients, line)
	}

	stepRows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT instruction FROM recipe_steps WHERE recipe_id = $1 ORDER BY step_order ASC
	`, recipeID)
	if err != nil {
		return nil, err
	}
	defer stepRows.Close()
	for stepRows.Next() {
		var step string
		if err := stepRows.Scan(&step); err != nil {
			return nil, err
		}
		rec.Steps = append(rec.Steps, step)
	}

	return &rec, nil
}

func (r *RecipeRepository) Create(ctx context.Context, userID, authorName string, rec models.Recipe) (*models.Recipe, error) {
	tx, err := begin(ctx, r.db)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	if rec.ID == "" {
		rec.ID = "custom-" + uuid.NewString()[:8]
	}
	if rec.ImageURL != nil && strings.TrimSpace(*rec.ImageURL) == "" {
		rec.ImageURL = nil
	}

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO recipes (
			id, author_id, author_name, title, category, difficulty, prep_time, servings,
			image_url, description, calories, proteins_g, fats_g, carbs_g, base_rating, is_system
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,0.00,FALSE)
	`, rec.ID, userID, authorName, rec.Title, rec.Category, rec.Difficulty, rec.PrepTime,
		rec.Servings, rec.ImageURL, rec.Description, rec.KBZHU.Calories,
		rec.KBZHU.ProteinsG, rec.KBZHU.FatsG, rec.KBZHU.CarbsG); err != nil {
		return nil, err
	}

	for i, ing := range rec.Ingredients {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO recipe_ingredients (recipe_id, sort_order, ingredient_text)
			VALUES ($1, $2, $3)
		`, rec.ID, i+1, ing); err != nil {
			return nil, err
		}
	}

	for i, step := range rec.Steps {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO recipe_steps (recipe_id, step_order, instruction)
			VALUES ($1, $2, $3)
		`, rec.ID, i+1, step); err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return r.GetByID(ctx, rec.ID)
}

func (r *RecipeRepository) UpdateImage(ctx context.Context, userID, recipeID string, imageURL *string) (*models.Recipe, error) {
	var authorID sql.NullString
	var isSystem bool
	err := session(ctx, r.db).QueryRowContext(ctx, `
		SELECT author_id, is_system
		FROM recipes
		WHERE id = $1
	`, recipeID).Scan(&authorID, &isSystem)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	if isSystem || !authorID.Valid || authorID.String != userID {
		return nil, ErrForbidden
	}

	if _, err := session(ctx, r.db).ExecContext(ctx, `
		UPDATE recipes SET image_url = $2 WHERE id = $1
	`, recipeID, imageURL); err != nil {
		return nil, err
	}
	return r.GetByID(ctx, recipeID)
}

func (r *RecipeRepository) ListComments(ctx context.Context, recipeID string) ([]models.RecipeComment, error) {
	rows, err := session(ctx, r.db).QueryContext(ctx, `
		SELECT id, recipe_id, user_id, author_name, username, avatar_url, rating, comment_text, is_seed, created_at
		FROM recipe_comments
		WHERE recipe_id = $1
		ORDER BY is_seed ASC, created_at DESC
	`, recipeID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var comments []models.RecipeComment
	for rows.Next() {
		var c models.RecipeComment
		if err := rows.Scan(
			&c.ID, &c.RecipeID, &c.UserID, &c.AuthorName, &c.Username,
			&c.AvatarURL, &c.Rating, &c.Text, &c.IsSeed, &c.CreatedAt,
		); err != nil {
			return nil, err
		}
		comments = append(comments, c)
	}
	return comments, rows.Err()
}

func (r *RecipeRepository) AddComment(ctx context.Context, c models.RecipeComment) (*models.RecipeComment, error) {
	var created models.RecipeComment
	err := session(ctx, r.db).QueryRowContext(ctx, `
		INSERT INTO recipe_comments (recipe_id, user_id, author_name, username, avatar_url, rating, comment_text, is_seed)
		VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE)
		RETURNING id, recipe_id, user_id, author_name, username, avatar_url, rating, comment_text, is_seed, created_at
	`, c.RecipeID, c.UserID, c.AuthorName, c.Username, c.AvatarURL, c.Rating, c.Text).Scan(
		&created.ID, &created.RecipeID, &created.UserID, &created.AuthorName, &created.Username,
		&created.AvatarURL, &created.Rating, &created.Text, &created.IsSeed, &created.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &created, nil
}

func (r *RecipeRepository) DeleteComment(ctx context.Context, userID, recipeID, commentID string) error {
	res, err := session(ctx, r.db).ExecContext(ctx, `
		DELETE FROM recipe_comments
		WHERE id = $1 AND recipe_id = $2 AND user_id = $3 AND is_seed = FALSE
	`, commentID, recipeID, userID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return ErrNotFound
	}
	return nil
}
