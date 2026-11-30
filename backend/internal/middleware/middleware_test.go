package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/wout/backend/internal/auth"
)

func TestRequireAuth(t *testing.T) {
	secret := "unit-test-secret"
	protected := RequireAuth(secret)(func(w http.ResponseWriter, r *http.Request) {
		claims, ok := ClaimsFromContext(r.Context())
		if !ok || claims.UserID != "u-1" {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusOK)
	})

	reqNoAuth := httptest.NewRequest(http.MethodGet, "/api/v1/profile", nil)
	resNoAuth := httptest.NewRecorder()
	protected.ServeHTTP(resNoAuth, reqNoAuth)
	if resNoAuth.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without header, got %d", resNoAuth.Code)
	}

	tok, err := auth.SignToken(secret, "u-1", "alex", "alex@wout.app", time.Hour)
	if err != nil {
		t.Fatalf("SignToken error: %v", err)
	}
	reqValid := httptest.NewRequest(http.MethodGet, "/api/v1/profile", nil)
	reqValid.Header.Set("Authorization", "Bearer "+tok)
	resValid := httptest.NewRecorder()
	protected.ServeHTTP(resValid, reqValid)
	if resValid.Code != http.StatusOK {
		t.Fatalf("expected 200 with valid bearer token, got %d", resValid.Code)
	}
}
