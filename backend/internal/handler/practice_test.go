package handler

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/wout/backend/internal/auth"
	"github.com/wout/backend/internal/middleware"
)

func TestWorkoutDate(t *testing.T) {
	today := time.Now()
	day := func(n int) string {
		return today.AddDate(0, 0, n).Format(time.DateOnly)
	}
	for _, c := range []struct {
		id, date        string
		future, invalid bool
	}{
		{"D1", day(-1), false, false},
		{"D2", day(0), false, false},
		{"D3", day(1), true, false},
		{"D4", "2026-02-29", false, true},
		{"D5", "17.12.2026", false, true},
		{"D6", "", false, true},
	} {
		t.Run(c.id, func(t *testing.T) {
			got, err := isFutureDate(c.date)
			t.Logf("date=%q future=%t invalid=%t", c.date, got, err != nil)
			if got != c.future || (err != nil) != c.invalid {
				t.Errorf("want future=%t invalid=%t", c.future, c.invalid)
			}
		})
	}
}

func TestRecipeImage(t *testing.T) {
	str := func(s string) *string { return &s }
	for _, c := range []struct {
		id    string
		image *string
		want  bool
	}{
		{"I1", nil, true},
		{"I2", str(""), true},
		{"I3", str("data:image/jpeg;base64,AA=="), true},
		{"I4", str("/recipes/soup.jpg"), true},
		{"I5", str(" https://example.org/a.png "), true},
		{"I6", str("http://example.org/a.png"), true},
		{"I7", str("/other/a.png"), false},
		{"I8", str("   "), false},
		{"I9", str("data:text/plain,abc"), false},
	} {
		t.Run(c.id, func(t *testing.T) {
			got := isValidRecipeImage(c.image)
			t.Logf("accepted=%t", got)
			if got != c.want {
				t.Errorf("want %t", c.want)
			}
		})
	}
}

func TestProfileActivity(t *testing.T) {
	checkToggle(t, "P", "/api/v1/profile/activity/{date}/toggle",
		NewProfileHandler(nil).ToggleActivity)
}

func TestNutritionWorkout(t *testing.T) {
	checkToggle(t, "N", "/api/v1/nutrition/days/{date}/toggle-workout",
		NewNutritionHandler(nil).ToggleWorkoutDay)
}

func checkToggle(t *testing.T, prefix, path string, next http.HandlerFunc) {
	const key = "test-only"
	token, err := auth.SignToken(key, "u1", "alex", "a@example.org", time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	mux.HandleFunc("POST "+path, middleware.RequireAuth(key)(next))
	tomorrow := time.Now().AddDate(0, 0, 1).Format(time.DateOnly)
	for _, c := range []struct {
		id, date, header string
		status           int
		message          string
	}{
		{"1", tomorrow, "", 401, "missing or invalid authorization header"},
		{"2", tomorrow, "Bearer bad", 401, "invalid or expired token"},
		{"3", "2026-02-29", "Bearer " + token, 400, "invalid date format (YYYY-MM-DD)"},
		{"4", tomorrow, "Bearer " + token, 400, "cannot mark workout for a future date"},
	} {
		t.Run(prefix+c.id, func(t *testing.T) {
			url := strings.Replace(path, "{date}", c.date, 1)
			req := httptest.NewRequest("POST", url, nil)
			if c.header != "" {
				req.Header.Set("Authorization", c.header)
			}
			w := httptest.NewRecorder()
			mux.ServeHTTP(w, req)
			var body struct{ Error string }
			err := json.Unmarshal(w.Body.Bytes(), &body)
			t.Logf("%s %d %s", url, w.Code, body.Error)
			if err != nil || w.Code != c.status || body.Error != c.message {
				t.Errorf("want %d %q, got %d %s", c.status, c.message, w.Code, w.Body)
			}
		})
	}
}
