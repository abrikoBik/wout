package handler

import (
	"net/http"
	"strings"
	"time"

	"github.com/wout/backend/internal/auth"
	"github.com/wout/backend/internal/repository"
)

type AuthHandler struct {
	users     *repository.UserRepository
	jwtSecret string
	tokenTTL  time.Duration
}

func NewAuthHandler(users *repository.UserRepository, jwtSecret string) *AuthHandler {
	return &AuthHandler{
		users:     users,
		jwtSecret: jwtSecret,
		tokenTTL:  7 * 24 * time.Hour,
	}
}

type registerRequest struct {
	Name          string  `json:"name"`
	Username      string  `json:"username"`
	Email         string  `json:"email"`
	Password      string  `json:"password"`
	AvatarURL     *string `json:"avatarUrl"`
	Goal          string  `json:"goal"`
	Height        float64 `json:"height"`
	CurrentWeight float64 `json:"currentWeight"`
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	req.Username = strings.TrimSpace(req.Username)

	if req.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}
	if !strings.Contains(req.Email, "@") {
		writeError(w, http.StatusBadRequest, "valid email is required")
		return
	}
	if len(req.Password) < 4 {
		writeError(w, http.StatusBadRequest, "password must be at least 4 characters")
		return
	}
	if req.Username == "" {
		req.Username = strings.Split(req.Email, "@")[0]
	}
	if req.Goal == "" {
		req.Goal = "Набор сухой массы"
	}
	if req.Height <= 0 {
		req.Height = 178
	}
	if req.CurrentWeight <= 0 {
		req.CurrentWeight = 75
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to hash password")
		return
	}

	user, profile, err := h.users.CreateUserWithDefaults(r.Context(), repository.CreateUserParams{
		Email:           req.Email,
		Username:        req.Username,
		PasswordHash:    hash,
		Name:            req.Name,
		AvatarURL:       req.AvatarURL,
		Goal:            req.Goal,
		HeightCm:        req.Height,
		CurrentWeightKg: req.CurrentWeight,
	})
	if err != nil {
		handleRepoError(w, err)
		return
	}

	token, err := auth.SignToken(h.jwtSecret, user.ID, user.Username, user.Email, h.tokenTTL)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to sign token")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"token":   token,
		"profile": profile,
	})
}

type loginRequest struct {
	Identifier string `json:"identifier"`
	Password   string `json:"password"`
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}

	if strings.TrimSpace(req.Identifier) == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "identifier and password are required")
		return
	}

	user, err := h.users.FindByIdentifier(r.Context(), req.Identifier)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "invalid credentials")
		return
	}

	if !auth.CheckPassword(req.Password, user.PasswordHash) {
		writeError(w, http.StatusUnauthorized, "invalid credentials")
		return
	}

	profile, err := h.users.GetProfile(r.Context(), user.ID)
	if err != nil {
		handleRepoError(w, err)
		return
	}

	token, err := auth.SignToken(h.jwtSecret, user.ID, user.Username, user.Email, h.tokenTTL)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to sign token")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"token":   token,
		"profile": profile,
	})
}

func (h *AuthHandler) DemoLogin(w http.ResponseWriter, r *http.Request) {
	hash, err := auth.HashPassword("demo1234")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to prepare demo account")
		return
	}

	user, profile, err := h.users.EnsureDemoUser(r.Context(), hash)
	if err != nil {
		handleRepoError(w, err)
		return
	}

	token, err := auth.SignToken(h.jwtSecret, user.ID, user.Username, user.Email, h.tokenTTL)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to sign token")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"token":   token,
		"profile": profile,
	})
}
