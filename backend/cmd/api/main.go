package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
	_ "time/tzdata"

	"github.com/wout/backend/internal/config"
	"github.com/wout/backend/internal/database"
	"github.com/wout/backend/internal/handler"
	"github.com/wout/backend/internal/middleware"
	"github.com/wout/backend/internal/repository"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	cfg := config.Load()
	if err := cfg.Validate(); err != nil {
		logger.Error("invalid configuration", "err", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	db, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("failed to connect to database", "err", err)
		os.Exit(1)
	}
	defer func() { _ = db.Close() }()

	if cfg.AutoMigrate {
		if err := database.RunMigrations(ctx, db, cfg.MigrationsDir); err != nil {
			logger.Error("failed to run migrations", "err", err)
			os.Exit(1)
		}
		logger.Info("database migrations applied")
	}

	userRepo := repository.NewUserRepository(db)
	workoutRepo := repository.NewWorkoutRepository(db)
	nutritionRepo := repository.NewNutritionRepository(db)
	recipeRepo := repository.NewRecipeRepository(db)

	authHandler := handler.NewAuthHandler(userRepo, cfg.JWTSecret)
	profileHandler := handler.NewProfileHandler(userRepo)
	workoutHandler := handler.NewWorkoutHandler(workoutRepo)
	nutritionHandler := handler.NewNutritionHandler(nutritionRepo)
	recipeHandler := handler.NewRecipeHandler(recipeRepo, userRepo)

	authenticate := middleware.RequireAuth(cfg.JWTSecret)
	requireAuth := func(next http.HandlerFunc) http.HandlerFunc {
		return authenticate(middleware.OfflineWrite(db, next))
	}

	mux := http.NewServeMux()

	// Healthcheck
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		if err := db.PingContext(r.Context()); err != nil {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusServiceUnavailable)
			_, _ = w.Write([]byte(`{"status":"degraded"}`))
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"ok"}`))
	})

	// Auth
	mux.HandleFunc("POST /api/v1/auth/register", authHandler.Register)
	mux.HandleFunc("POST /api/v1/auth/login", authHandler.Login)

	// Profile, Measurements, Personal Records & Activity
	mux.HandleFunc("GET /api/v1/profile", requireAuth(profileHandler.GetProfile))
	mux.HandleFunc("PATCH /api/v1/profile", requireAuth(profileHandler.UpdateProfile))
	mux.HandleFunc("GET /api/v1/profile/measurements", requireAuth(profileHandler.ListMeasurements))
	mux.HandleFunc("POST /api/v1/profile/measurements", requireAuth(profileHandler.AddMeasurement))
	mux.HandleFunc("GET /api/v1/profile/records", requireAuth(profileHandler.ListPersonalRecords))
	mux.HandleFunc("POST /api/v1/profile/records", requireAuth(profileHandler.AddPersonalRecord))
	mux.HandleFunc("DELETE /api/v1/profile/records/{id}", requireAuth(profileHandler.DeletePersonalRecord))
	mux.HandleFunc("GET /api/v1/profile/activity", requireAuth(profileHandler.ListActivity))
	mux.HandleFunc("POST /api/v1/profile/activity/{date}/toggle", requireAuth(profileHandler.ToggleActivity))

	// Exercises & Muscle Groups (public catalog)
	mux.HandleFunc("GET /api/v1/muscles", workoutHandler.ListMuscleGroups)
	mux.HandleFunc("GET /api/v1/exercises", workoutHandler.ListExercises)
	mux.HandleFunc("GET /api/v1/exercises/{id}", workoutHandler.GetExercise)

	// Workout Plans (authenticated)
	mux.HandleFunc("GET /api/v1/plans", requireAuth(workoutHandler.ListPlans))
	mux.HandleFunc("POST /api/v1/plans", requireAuth(workoutHandler.CreatePlan))
	mux.HandleFunc("GET /api/v1/plans/{id}", requireAuth(workoutHandler.GetPlan))
	mux.HandleFunc("PUT /api/v1/plans/{id}", requireAuth(workoutHandler.UpdatePlan))
	mux.HandleFunc("DELETE /api/v1/plans/{id}", requireAuth(workoutHandler.DeletePlan))

	// Nutrition / KBZHU
	mux.HandleFunc("GET /api/v1/nutrition/goals", requireAuth(nutritionHandler.GetGoals))
	mux.HandleFunc("PUT /api/v1/nutrition/goals", requireAuth(nutritionHandler.UpdateGoals))
	mux.HandleFunc("GET /api/v1/nutrition/presets", nutritionHandler.ListPresets)
	mux.HandleFunc("GET /api/v1/nutrition/days", requireAuth(nutritionHandler.ListDays))
	mux.HandleFunc("GET /api/v1/nutrition/days/{date}", requireAuth(nutritionHandler.GetDay))
	mux.HandleFunc("POST /api/v1/nutrition/days/{date}/toggle-workout", requireAuth(nutritionHandler.ToggleWorkoutDay))
	mux.HandleFunc("POST /api/v1/nutrition/days/{date}/meals", requireAuth(nutritionHandler.AddMealEntry))
	mux.HandleFunc("DELETE /api/v1/nutrition/meals/{entryId}", requireAuth(nutritionHandler.DeleteMealEntry))

	// Recipes & Comments
	mux.HandleFunc("GET /api/v1/recipes", recipeHandler.List)
	mux.HandleFunc("GET /api/v1/recipes/{id}", recipeHandler.Get)
	mux.HandleFunc("POST /api/v1/recipes", requireAuth(recipeHandler.Create))
	mux.HandleFunc("PATCH /api/v1/recipes/{id}/image", requireAuth(recipeHandler.UpdateImage))
	mux.HandleFunc("GET /api/v1/recipes/{id}/comments", recipeHandler.ListComments)
	mux.HandleFunc("POST /api/v1/recipes/{id}/comments", requireAuth(recipeHandler.AddComment))
	mux.HandleFunc("DELETE /api/v1/recipes/{id}/comments/{commentId}", requireAuth(recipeHandler.DeleteComment))

	rootHandler := middleware.Recover(logger)(
		middleware.SecurityHeaders()(
			middleware.LimitBody(2 << 20)(
				middleware.Logger(logger)(
					middleware.CORS(cfg.CORSAllowedOrigins)(mux),
				),
			),
		),
	)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           rootHandler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		logger.Info("wout backend server listening", "port", cfg.Port, "env", cfg.AppEnv)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("http server error", "err", err)
			os.Exit(1)
		}
	}()

	<-ctx.Done()
	logger.Info("shutting down server")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("graceful shutdown failed", "err", err)
	}
}
