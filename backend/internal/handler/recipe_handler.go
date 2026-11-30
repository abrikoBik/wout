package handler

import (
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/wout/backend/internal/middleware"
	"github.com/wout/backend/internal/models"
	"github.com/wout/backend/internal/repository"
)

type RecipeHandler struct {
	recipes *repository.RecipeRepository
	users   *repository.UserRepository
}

func NewRecipeHandler(recipes *repository.RecipeRepository, users *repository.UserRepository) *RecipeHandler {
	return &RecipeHandler{recipes: recipes, users: users}
}

func (h *RecipeHandler) List(w http.ResponseWriter, r *http.Request) {
	diff, _ := strconv.Atoi(r.URL.Query().Get("difficulty"))
	items, err := h.recipes.List(r.Context(), repository.RecipeFilter{
		Category:   r.URL.Query().Get("category"),
		Difficulty: diff,
		Query:      r.URL.Query().Get("q"),
	})
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if items == nil {
		items = []models.Recipe{}
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *RecipeHandler) Get(w http.ResponseWriter, r *http.Request) {
	recipeID := r.PathValue("id")
	rec, err := h.recipes.GetByID(r.Context(), recipeID)
	if err != nil {
		handleRepoError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, rec)
}

type createRecipeRequest struct {
	Title       string       `json:"title"`
	Category    string       `json:"category"`
	Difficulty  int          `json:"difficulty"`
	PrepTime    string       `json:"prepTime"`
	Servings    int          `json:"servings"`
	ImageURL    *string      `json:"image"`
	Description string       `json:"description"`
	KBZHU       models.KBZHU `json:"kbzhu"`
	Ingredients []string     `json:"ingredients"`
	Steps       []string     `json:"steps"`
}

func (h *RecipeHandler) Create(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	var req createRecipeRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	req.Title = strings.TrimSpace(req.Title)
	if req.Title == "" {
		writeError(w, http.StatusBadRequest, "title is required")
		return
	}
	if req.Category == "" {
		req.Category = "Основные"
	}
	if req.Difficulty < 1 || req.Difficulty > 3 {
		req.Difficulty = 1
	}
	if req.PrepTime == "" {
		req.PrepTime = "20 мин"
	}
	if req.Servings < 1 {
		req.Servings = 2
	}
	if req.KBZHU.Calories <= 0 {
		req.KBZHU.Calories = int(math.Round(req.KBZHU.ProteinsG*4 + req.KBZHU.FatsG*9 + req.KBZHU.CarbsG*4))
	}
	if !isValidRecipeImage(req.ImageURL) {
		writeError(w, http.StatusBadRequest, "invalid image format")
		return
	}

	rec := models.Recipe{
		Title:       req.Title,
		Category:    req.Category,
		Difficulty:  req.Difficulty,
		PrepTime:    req.PrepTime,
		Servings:    req.Servings,
		ImageURL:    req.ImageURL,
		Description: req.Description,
		KBZHU:       req.KBZHU,
		Ingredients: req.Ingredients,
		Steps:       req.Steps,
	}

	created, err := h.recipes.Create(r.Context(), claims.UserID, strings.ToUpper(claims.Username), rec)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

type updateRecipeImageRequest struct {
	Image *string `json:"image"`
}

func (h *RecipeHandler) UpdateImage(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	recipeID := r.PathValue("id")

	var req updateRecipeImageRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	if !isValidRecipeImage(req.Image) {
		writeError(w, http.StatusBadRequest, "invalid image format")
		return
	}

	updated, err := h.recipes.UpdateImage(r.Context(), claims.UserID, recipeID, req.Image)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func isValidRecipeImage(img *string) bool {
	if img == nil || *img == "" {
		return true
	}
	val := strings.TrimSpace(*img)
	return strings.HasPrefix(val, "data:image/") ||
		strings.HasPrefix(val, "/recipes/") ||
		strings.HasPrefix(val, "https://") ||
		strings.HasPrefix(val, "http://")
}

func (h *RecipeHandler) ListComments(w http.ResponseWriter, r *http.Request) {
	recipeID := r.PathValue("id")
	comments, err := h.recipes.ListComments(r.Context(), recipeID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if comments == nil {
		comments = []models.RecipeComment{}
	}
	writeJSON(w, http.StatusOK, comments)
}

type addCommentRequest struct {
	Rating int    `json:"rating"`
	Text   string `json:"text"`
}

func (h *RecipeHandler) AddComment(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	recipeID := r.PathValue("id")

	var req addCommentRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	req.Text = strings.TrimSpace(req.Text)
	if req.Text == "" {
		writeError(w, http.StatusBadRequest, "comment text is required")
		return
	}
	if req.Rating < 1 || req.Rating > 5 {
		req.Rating = 5
	}

	profile, err := h.users.GetProfile(r.Context(), claims.UserID)
	if err != nil {
		handleRepoError(w, err)
		return
	}

	userID := claims.UserID
	created, err := h.recipes.AddComment(r.Context(), models.RecipeComment{
		RecipeID:   recipeID,
		UserID:     &userID,
		AuthorName: profile.Name,
		Username:   profile.Username,
		AvatarURL:  profile.AvatarUrl,
		Rating:     req.Rating,
		Text:       req.Text,
	})
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *RecipeHandler) DeleteComment(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	recipeID := r.PathValue("id")
	commentID := r.PathValue("commentId")
	if err := h.recipes.DeleteComment(r.Context(), claims.UserID, recipeID, commentID); err != nil {
		handleRepoError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
