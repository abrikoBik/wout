package config

import (
	"errors"
	"os"
	"strconv"
	"strings"
)

// Config holds runtime settings loaded from environment variables.
type Config struct {
	AppEnv             string
	Port               string
	DatabaseURL        string
	JWTSecret          string
	CORSAllowedOrigins []string
	AutoMigrate        bool
	MigrationsDir      string
}

// Load reads environment variables and applies defaults.
func Load() Config {
	originsRaw := getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:3000")
	var origins []string
	for _, o := range strings.Split(originsRaw, ",") {
		if trimmed := strings.TrimSpace(o); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	autoMigrate, err := strconv.ParseBool(getEnv("AUTO_MIGRATE", "true"))
	if err != nil {
		autoMigrate = true
	}

	return Config{
		AppEnv:             getEnv("APP_ENV", "production"),
		Port:               getEnv("PORT", "8080"),
		DatabaseURL:        strings.TrimSpace(os.Getenv("DATABASE_URL")),
		JWTSecret:          strings.TrimSpace(os.Getenv("JWT_SECRET")),
		CORSAllowedOrigins: origins,
		AutoMigrate:        autoMigrate,
		MigrationsDir:      getEnv("MIGRATIONS_DIR", "migrations"),
	}
}

// Validate enforces required production security settings.
func (c Config) Validate() error {
	if c.DatabaseURL == "" {
		return errors.New("DATABASE_URL is required")
	}
	if len(c.JWTSecret) < 32 {
		return errors.New("JWT_SECRET must be at least 32 characters")
	}
	if strings.Contains(c.JWTSecret, "dev-jwt-secret") || strings.Contains(c.JWTSecret, "change-me") {
		return errors.New("JWT_SECRET must not use a placeholder value")
	}
	return nil
}

func getEnv(key, fallback string) string {
	if val := strings.TrimSpace(os.Getenv(key)); val != "" {
		return val
	}
	return fallback
}
