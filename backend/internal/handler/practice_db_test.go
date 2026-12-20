//go:build integration

package handler

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/wout/backend/internal/auth"
	"github.com/wout/backend/internal/middleware"
	"github.com/wout/backend/internal/models"
	"github.com/wout/backend/internal/repository"
)

type fixture struct {
	db              *sql.DB
	id, token, date string
}

func setup(t *testing.T) fixture {
	t.Helper()
	dsn := os.Getenv("WOUT_TEST_DSN")
	if dsn == "" {
		t.Fatal("set WOUT_TEST_DSN for isolated wout_test")
	}
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	var name string
	if err = db.QueryRow("SELECT current_database()").Scan(&name); err != nil {
		t.Fatal(err)
	}
	if name != "wout_test" {
		t.Fatal("expected wout_test")
	}
	id := uuid.NewString()
	email := id + "@example.org"
	_, err = db.Exec(`INSERT INTO users (id,email,username,password_hash)
 VALUES ($1,$2,$3,'unused')`, id, email, id)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if _, err := db.Exec("DELETE FROM users WHERE id=$1", id); err != nil {
			t.Error(err)
		}
	})
	token, err := auth.SignToken("qa", id, id, email, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	return fixture{db, id, "Bearer " + token, time.Now().Format(time.DateOnly)}
}

func (f fixture) post(t *testing.T, fn http.HandlerFunc, path, body string,
	status int, message string) []byte {
	t.Helper()
	url := strings.Replace(path, "{date}", f.date, 1)
	r := httptest.NewRequest("POST", url, strings.NewReader(body))
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Authorization", f.token)
	handler := middleware.RequireAuth("qa")(fn)
	w := httptest.NewRecorder()
	if f.date == "" && strings.Contains(path, "{date}") {
		// A missing path parameter is only reachable by direct invocation.
		handler(w, r)
	} else {
		mux := http.NewServeMux()
		mux.HandleFunc("POST "+path, handler)
		mux.ServeHTTP(w, r)
	}
	var result struct{ Error string }
	err := json.Unmarshal(w.Body.Bytes(), &result)
	t.Logf("POST %s -> %d %s", url, w.Code, w.Body.String())
	if err != nil || w.Code != status || result.Error != message {
		t.Fatalf("want %d %q, got %d %s", status, message, w.Code, w.Body)
	}
	return w.Body.Bytes()
}

func TestProfileDB(t *testing.T)   { checkActivityDB(t, "P") }
func TestNutritionDB(t *testing.T) { checkActivityDB(t, "N") }

func checkActivityDB(t *testing.T, p string) {
	f := setup(t)
	path := "/api/v1/profile/activity/{date}/toggle"
	fn := NewProfileHandler(repository.NewUserRepository(f.db)).ToggleActivity
	if p == "N" {
		path = "/api/v1/nutrition/days/{date}/toggle-workout"
		repo := repository.NewNutritionRepository(f.db)
		fn = NewNutritionHandler(repo).ToggleWorkoutDay
	}
	for i, want := range []int{1, 0, 1, 1} {
		t.Run(fmt.Sprintf("%s%d", p, i+5), func(t *testing.T) {
			q := setup(t)
			for step := 0; step < i && i < 3; step++ {
				q.post(t, fn, path, "", 200, "")
			}
			if i == 3 {
				q.date = time.Now().AddDate(0, 0, -1).Format(time.DateOnly)
			}
			b := q.post(t, fn, path, "", 200, "")
			var got struct {
				Date          string
				WorkoutsCount *int
				IsWorkout     *bool
			}
			if err := json.Unmarshal(b, &got); err != nil || got.Date != q.date {
				t.Fatal("wrong response date", err)
			}
			if p == "P" && (got.WorkoutsCount == nil || *got.WorkoutsCount != want) {
				t.Fatal("wrong count")
			}
			if p == "N" && (got.IsWorkout == nil || *got.IsWorkout != (want == 1)) {
				t.Fatal("wrong flag")
			}
			var count int
			var flag bool
			err := f.db.QueryRow(`SELECT a.workouts_count,n.is_workout
    FROM workout_activity_logs a JOIN nutrition_days n
    ON a.user_id=n.user_id AND a.activity_date=n.log_date
    WHERE a.user_id=$1 AND n.log_date=$2`, q.id, q.date).Scan(&count, &flag)
			t.Logf("SQL count=%d flag=%t", count, flag)
			if err != nil || count != want || flag != (want == 1) {
				t.Fatal("sync", err)
			}
		})
	}
	t.Run(p+"9", func(t *testing.T) {
		q := f
		q.date = ""
		msg := "invalid date format (YYYY-MM-DD)"
		if p == "P" {
			msg = "date path parameter is required (YYYY-MM-DD)"
		}
		q.post(t, fn, path, "", 400, msg)
	})
	t.Run(p+"10", func(t *testing.T) {
		q := f
		q.token = missingUser(t)
		q.post(t, fn, path, "", 500, "internal server error")
	})
}

// A valid token with no matching database row triggers a foreign key error.
func missingUser(t *testing.T) string {
	token, err := auth.SignToken("qa", uuid.NewString(), "qa", "x@example.org", time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	return "Bearer " + token
}

func TestPlanDB(t *testing.T) {
	f := setup(t)
	fn := NewWorkoutHandler(repository.NewWorkoutRepository(f.db)).CreatePlan
	const path = "/api/v1/plans"
	const invalid = "invalid JSON payload"
	for _, c := range []struct{ id, body, msg string }{
		{"W1", "{", invalid},
		{"W2", `{"extra":1}`, invalid},
		{"W3", `{"days":[{},{},{},{},{},{},{},{}]}`,
			"workout plan cannot exceed 7 days"},
	} {
		t.Run(c.id, func(t *testing.T) { f.post(t, fn, path, c.body, 400, c.msg) })
	}
	for _, c := range []struct {
		id, body, title string
		days            int
		active          bool
	}{
		{"W4", `{"title":"  "}`, "Мой тренировочный план", 1, false},
		{"W5", `{"title":" Неделя ","isActive":true,
    "days":[{},{},{},{},{},{},{}]}`, "Неделя", 7, true},
		{"W6", `{"title":"Жим","isActive":true,"days":[{"name":"А",
   "exercises":[{"exerciseId":"bench-press","muscleGroup":"chest",
   "name":"Жим","sets":[{"reps":8,"weight":40}]}]}]}`, "Жим", 1, true},
	} {
		t.Run(c.id, func(t *testing.T) {
			var v models.WorkoutPlan
			b := f.post(t, fn, path, c.body, 201, "")
			err := json.Unmarshal(b, &v)
			if err != nil || v.Title != c.title || v.UserID != f.id ||
				v.IsActive != c.active || len(v.Days) != c.days {
				t.Fatal("plan", err)
			}
			for i, d := range v.Days {
				name := fmt.Sprintf("День %d", i+1)
				if c.id == "W6" {
					name = "А"
				}
				if d.Name != name || d.DayOrder != i+1 {
					t.Fatal("day", d)
				}
			}
			if c.id == "W6" {
				ex := v.Days[0].Exercises
				if len(ex) != 1 || ex[0].ExerciseID != "bench-press" ||
					len(ex[0].Sets) != 1 || ex[0].Sets[0].Reps != 8 ||
					ex[0].Sets[0].Weight != 40 {
					t.Fatal("exercise", ex)
				}
			}
			var n int
			err = f.db.QueryRow(`SELECT count(*) FROM workout_plans p
    JOIN workout_plan_days d ON d.plan_id=p.id
    WHERE p.id=$1 AND p.user_id=$2 AND p.title=$3 AND p.is_active=$4`,
				v.ID, f.id, c.title, c.active).Scan(&n)
			if err != nil || n != c.days {
				t.Fatal("stored days", n, err)
			}
			t.Logf("SQL days=%d", n)
		})
	}
	t.Run("W8", func(t *testing.T) {
		q := setup(t)
		q.post(t, fn, path, `{"title":"A","isActive":true}`, 201, "")
		q.post(t, fn, path, `{"title":"B","isActive":true}`, 201, "")
		var n int
		err := q.db.QueryRow(`SELECT count(*) FROM workout_plans
   WHERE user_id=$1 AND ((title='A' AND NOT is_active)
   OR (title='B' AND is_active))`, q.id).Scan(&n)
		if err != nil || n != 2 {
			t.Fatal("active plan", err)
		}
		t.Log("SQL A=false B=true")
	})
	t.Run("W7", func(t *testing.T) {
		f := setup(t)
		f.post(t, fn, path, `{"title":"Жим","isActive":true}`, 201, "")
		bad := `{"isActive":true,"days":[{"exercises":[{
   "exerciseId":"unknown","muscleGroup":"chest","name":"X"}]}]}`
		f.post(t, fn, path, bad, 500, "internal server error")
		var n, active int
		var title string
		err := f.db.QueryRow(`SELECT count(*),count(*) FILTER(WHERE is_active),
   max(title) FILTER(WHERE is_active) FROM workout_plans WHERE user_id=$1`,
			f.id).Scan(&n, &active, &title)
		if err != nil || n != 1 || active != 1 || title != "Жим" {
			t.Fatal("rollback", err)
		}
		t.Log("SQL plans=1 active=1 title=Жим")
	})
}

func TestMealDB(t *testing.T) {
	f := setup(t)
	fn := NewNutritionHandler(repository.NewNutritionRepository(f.db)).AddMealEntry
	const path = "/api/v1/nutrition/days/{date}/meals"
	for _, c := range []struct{ id, body, msg string }{
		{"M1", "{", "invalid JSON payload"},
		{"M2", `{"extra":1}`, "invalid JSON payload"},
		{"M3", `{"name":" "}`, "food name is required"},
		{"M4", `{"name":"X","mealType":"x"}`,
			"mealType must be one of breakfast, lunch, dinner, other"},
	} {
		t.Run(c.id, func(t *testing.T) { f.post(t, fn, path, c.body, 400, c.msg) })
	}
	for _, c := range []struct {
		id, kind   string
		kcal, want int
	}{
		{"M5", "breakfast", 0, 46}, {"M6", "lunch", 125, 125},
		{"M7", "dinner", -1, 46}, {"M8", "other", 1, 1},
	} {
		t.Run(c.id, func(t *testing.T) {
			body := fmt.Sprintf(`{"name":" Рис ","mealType":"%s",
    "proteins":2.4,"fats":2,"carbs":4.5,"calories":%d}`, c.kind, c.kcal)
			b := f.post(t, fn, path, body, 201, "")
			var m models.MealEntry
			err := json.Unmarshal(b, &m)
			if err != nil || m.Name != "Рис" || m.MealType != c.kind ||
				m.Calories != c.want || m.ProteinsG != 2.4 || m.FatsG != 2 ||
				m.CarbsG != 4.5 {
				t.Fatal("meal", err)
			}
			var n int
			err = f.db.QueryRow(`SELECT count(*) FROM meal_entries e
    JOIN nutrition_days d ON e.nutrition_day_id=d.id
    WHERE d.user_id=$1 AND d.log_date=$2 AND e.id=$3
    AND e.meal_type=$4 AND e.calories=$5 AND e.food_name='Рис'`,
				f.id, f.date, m.ID, c.kind, c.want).Scan(&n)
			if err != nil || n != 1 {
				t.Fatal("stored meal", err)
			}
			t.Logf("SQL %s kcal=%d", c.kind, c.want)
		})
	}
	t.Run("M9", func(t *testing.T) {
		q := f
		q.token = missingUser(t)
		q.post(t, fn, path, `{"name":"X","mealType":"other"}`,
			500, "internal server error")
	})
}
