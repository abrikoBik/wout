package handler

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/wout/backend/internal/middleware"
	"github.com/wout/backend/internal/models"
	"github.com/wout/backend/internal/repository"
)

type ProfileHandler struct {
	users *repository.UserRepository
}

func NewProfileHandler(users *repository.UserRepository) *ProfileHandler {
	return &ProfileHandler{users: users}
}

func (h *ProfileHandler) GetProfile(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	profile, err := h.users.GetProfile(r.Context(), claims.UserID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, profile)
}

func (h *ProfileHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	var req repository.UpdateProfileParams
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}

	profile, err := h.users.UpdateProfile(r.Context(), claims.UserID, req)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, profile)
}

func (h *ProfileHandler) ListMeasurements(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	items, err := h.users.ListMeasurements(r.Context(), claims.UserID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if items == nil {
		items = []models.BodyMeasurement{}
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *ProfileHandler) AddMeasurement(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	var req models.BodyMeasurement
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	if req.WeightKg <= 0 {
		writeError(w, http.StatusBadRequest, "weight must be greater than 0")
		return
	}

	created, err := h.users.AddMeasurement(r.Context(), claims.UserID, req)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *ProfileHandler) ListPersonalRecords(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	items, err := h.users.ListPersonalRecords(r.Context(), claims.UserID)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if items == nil {
		items = []models.PersonalRecord{}
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *ProfileHandler) AddPersonalRecord(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	var req models.PersonalRecord
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}
	req.ExerciseName = strings.TrimSpace(req.ExerciseName)
	if req.ExerciseName == "" || req.Reps < 1 || req.WeightKg < 0 {
		writeError(w, http.StatusBadRequest, "exercise, reps >= 1, and weight >= 0 are required")
		return
	}
	if req.Category == "" {
		req.Category = "Общее"
	}

	created, err := h.users.AddPersonalRecord(r.Context(), claims.UserID, req)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *ProfileHandler) DeletePersonalRecord(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	recordID := r.PathValue("id")
	if err := h.users.DeletePersonalRecord(r.Context(), claims.UserID, recordID); err != nil {
		handleRepoError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *ProfileHandler) ListActivity(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	days := 28
	if raw := r.URL.Query().Get("days"); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed > 0 && parsed <= 365 {
			days = parsed
		}
	}

	logs, err := h.users.ListActivity(r.Context(), claims.UserID, days)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	if logs == nil {
		logs = []models.ActivityLog{}
	}
	writeJSON(w, http.StatusOK, logs)
}

func (h *ProfileHandler) ToggleActivity(w http.ResponseWriter, r *http.Request) {
	claims, _ := middleware.ClaimsFromContext(r.Context())
	dateStr := r.PathValue("date")
	if dateStr == "" {
		writeError(w, http.StatusBadRequest, "date path parameter is required (YYYY-MM-DD)")
		return
	}
	future, err := isFutureDate(dateStr)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid date format (YYYY-MM-DD)")
		return
	}
	if future {
		writeError(w, http.StatusBadRequest, "cannot mark workout for a future date")
		return
	}
	logItem, err := h.users.ToggleActivity(r.Context(), claims.UserID, dateStr)
	if err != nil {
		handleRepoError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, logItem)
}
