package handler

import (
	"math"
	"net/http"
	"strings"

	"github.com/wout/backend/internal/middleware"
	"github.com/wout/backend/internal/models"
	"github.com/wout/backend/internal/repository"
)

type NutritionHandler struct {
	nutrition *repository.NutritionRepository
}

func NewNutritionHandler(nutrition *repository.NutritionRepository) *NutritionHandler {
	return &NutritionHandler{nutrition: nutrition}
}

func (h *NutritionHandler) GetGoals(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	goals, err := h.nutrition.GetGoals(r.Context(), claims.UserID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, goals)
}

func (h *NutritionHandler) UpdateGoals(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	var req models.NutritionGoals
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	if req.Calories <= 0 || req.ProteinsG < 0 || req.FatsG < 0 || req.CarbsG < 0 {
		writeError(w, http.StatusBadRequest, "invalid nutrition goal values")
		return
	}
	updated, err := h.nutrition.UpsertGoals(r.Context(), claims.UserID, req)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *NutritionHandler) ListPresets(w http.ResponseWriter, r *http.Request) {
	userID := ""
	if claims, ok := middleware.ClaimsFromContext(r.Context()); ok {
		userID = claims.UserID
	}
	presets, err := h.nutrition.ListPresets(r.Context(), userID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if presets == nil {
		presets = []models.FoodPreset{}
	}
	writeJSON(w, http.StatusOK, presets)
}

func (h *NutritionHandler) ListDays(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	from := strings.TrimSpace(r.URL.Query().Get("from"))
	to := strings.TrimSpace(r.URL.Query().Get("to"))
	if from == "" || to == "" {
		writeError(w, http.StatusBadRequest, "from and to query params are required (YYYY-MM-DD)")
		return
	}
	days, err := h.nutrition.ListDays(r.Context(), claims.UserID, from, to)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if days == nil {
		days = []models.NutritionDay{}
	}
	writeJSON(w, http.StatusOK, days)
}

func (h *NutritionHandler) GetDay(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	dateStr := r.PathValue("date")
	day, err := h.nutrition.GetDay(r.Context(), claims.UserID, dateStr)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, day)
}

func (h *NutritionHandler) ToggleWorkoutDay(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	dateStr := r.PathValue("date")
	future, err := isFutureDate(dateStr)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid date format (YYYY-MM-DD)")
		return
	}
	if future {
		writeError(w, http.StatusBadRequest, "cannot mark workout for a future date")
		return
	}
	day, err := h.nutrition.ToggleWorkoutDay(r.Context(), claims.UserID, dateStr)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, day)
}

func (h *NutritionHandler) AddMealEntry(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	dateStr := r.PathValue("date")

	var req models.MealEntry
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		writeError(w, http.StatusBadRequest, "food name is required")
		return
	}
	switch req.MealType {
	case "breakfast", "lunch", "dinner", "other":
	default:
		writeError(w, http.StatusBadRequest, "mealType must be one of breakfast, lunch, dinner, other")
		return
	}
	if req.Calories <= 0 {
		req.Calories = int(math.Round(req.ProteinsG*4 + req.FatsG*9 + req.CarbsG*4))
	}

	created, err := h.nutrition.AddMealEntry(r.Context(), claims.UserID, dateStr, req)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *NutritionHandler) DeleteMealEntry(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	entryID := r.PathValue("entryId")
	if err := h.nutrition.DeleteMealEntry(r.Context(), claims.UserID, entryID); err != nil {
		handleRepoError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
