package handler

import (
	"net/http"
	"strings"

	"github.com/wout/backend/internal/middleware"
	"github.com/wout/backend/internal/models"
	"github.com/wout/backend/internal/repository"
)

type WorkoutHandler struct {
	workouts *repository.WorkoutRepository
}

func NewWorkoutHandler(workouts *repository.WorkoutRepository) *WorkoutHandler {
	return &WorkoutHandler{workouts: workouts}
}

func (h *WorkoutHandler) ListMuscleGroups(w http.ResponseWriter, r *http.Request) {
	items, err := h.workouts.ListMuscleGroups(r.Context())
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if items == nil {
		items = []models.MuscleGroup{}
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *WorkoutHandler) ListExercises(w http.ResponseWriter, r *http.Request) {
	muscleGroup := strings.TrimSpace(r.URL.Query().Get("muscleGroup"))
	items, err := h.workouts.ListExercises(r.Context(), muscleGroup)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if items == nil {
		items = []models.Exercise{}
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *WorkoutHandler) GetExercise(w http.ResponseWriter, r *http.Request) {
	exerciseID := r.PathValue("id")
	ex, err := h.workouts.GetExercise(r.Context(), exerciseID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, ex)
}

func (h *WorkoutHandler) ListPlans(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	plans, err := h.workouts.ListPlans(r.Context(), claims.UserID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if plans == nil {
		plans = []models.WorkoutPlan{}
	}
	writeJSON(w, http.StatusOK, plans)
}

func (h *WorkoutHandler) GetPlan(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	planID := r.PathValue("id")
	plan, err := h.workouts.GetPlan(r.Context(), claims.UserID, planID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, plan)
}

func (h *WorkoutHandler) CreatePlan(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	var req repository.SavePlanInput
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	req.Title = strings.TrimSpace(req.Title)
	if req.Title == "" {
		req.Title = "Мой тренировочный план"
	}
	if len(req.Days) == 0 {
		req.Days = []repository.SavePlanDayInput{{Name: "День 1"}}
	}
	if len(req.Days) > 7 {
		writeError(w, http.StatusBadRequest, "workout plan cannot exceed 7 days")
		return
	}

	plan, err := h.workouts.UpsertPlan(r.Context(), claims.UserID, "", req)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, plan)
}

func (h *WorkoutHandler) UpdatePlan(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	planID := r.PathValue("id")

	var req repository.SavePlanInput
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	req.Title = strings.TrimSpace(req.Title)
	if req.Title == "" {
		writeError(w, http.StatusBadRequest, "plan title is required")
		return
	}
	if len(req.Days) == 0 || len(req.Days) > 7 {
		writeError(w, http.StatusBadRequest, "workout plan must have between 1 and 7 days")
		return
	}

	plan, err := h.workouts.UpsertPlan(r.Context(), claims.UserID, planID, req)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, plan)
}

func (h *WorkoutHandler) DeletePlan(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	planID := r.PathValue("id")
	if err := h.workouts.DeletePlan(r.Context(), claims.UserID, planID); err != nil {
		handleRepoError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
