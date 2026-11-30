package models

import "time"

// User represents an authenticated account.
type User struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	Username     string    `json:"username"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

// ProfileStats aggregates athlete training metrics.
type ProfileStats struct {
	TotalWorkouts  int     `json:"totalWorkouts"`
	TotalTonnageKg float64 `json:"totalTonnageKg"`
	TotalSets      int     `json:"totalSets"`
	TrainingHours  float64 `json:"trainingHours"`
	CurrentStreak  int     `json:"currentStreak"`
}

// UserProfile represents the athlete's profile and metrics.
type UserProfile struct {
	UserID          string       `json:"id"`
	Name            string       `json:"name"`
	Username        string       `json:"username"`
	Email           string       `json:"email"`
	AvatarUrl       *string      `json:"avatarUrl"`
	AvatarColor     string       `json:"avatarColor"`
	Badge           string       `json:"badge"`
	Goal            string       `json:"goal"`
	Bio             string       `json:"bio"`
	Gender          string       `json:"gender"`
	Age             int          `json:"age"`
	HeightCm        float64      `json:"height"`
	CurrentWeightKg float64      `json:"currentWeight"`
	StartWeightKg   float64      `json:"startWeight"`
	TargetWeightKg  float64      `json:"targetWeight"`
	BodyFatPct      float64      `json:"bodyFat"`
	Stats           ProfileStats `json:"stats"`
	JoinedAt        time.Time    `json:"joinedAt"`
	UpdatedAt       time.Time    `json:"updatedAt"`
}

// BodyMeasurement stores one anthropometry snapshot.
type BodyMeasurement struct {
	ID          string    `json:"id"`
	UserID      string    `json:"userId"`
	WeightKg    float64   `json:"weight"`
	ChestCm     *float64  `json:"chest,omitempty"`
	BicepsCm    *float64  `json:"biceps,omitempty"`
	WaistCm     *float64  `json:"waist,omitempty"`
	HipsCm      *float64  `json:"hips,omitempty"`
	ShouldersCm *float64  `json:"shoulders,omitempty"`
	NeckCm      *float64  `json:"neck,omitempty"`
	CalvesCm    *float64  `json:"calves,omitempty"`
	MeasuredAt  time.Time `json:"measuredAt"`
}

// PersonalRecord stores a 1RM strength record.
type PersonalRecord struct {
	ID           string    `json:"id"`
	UserID       string    `json:"userId"`
	ExerciseID   *string   `json:"exerciseId,omitempty"`
	ExerciseName string    `json:"exercise"`
	Category     string    `json:"category"`
	WeightKg     float64   `json:"weight"`
	Reps         int       `json:"reps"`
	Estimated1RM float64   `json:"estimated1rm"`
	RecordedAt   time.Time `json:"recordedAt"`
}

// ActivityLog marks workout counts for a specific date.
type ActivityLog struct {
	Date          string `json:"date"`
	WorkoutsCount int    `json:"workoutsCount"`
}

// MuscleGroup represents an anatomical muscle group.
type MuscleGroup struct {
	ID       string `json:"id"`
	Label    string `json:"label"`
	LabelEn  string `json:"labelEn"`
	ViewSide string `json:"view"`
}

// ExerciseSet defines reps and weight for a single set.
type ExerciseSet struct {
	Reps   int     `json:"reps"`
	Weight float64 `json:"weight"`
}

// TechniqueStep describes one step of exercise execution.
type TechniqueStep struct {
	Title       string `json:"title"`
	Description string `json:"description"`
}

// Exercise represents an exercise from the catalog.
type Exercise struct {
	ID            string          `json:"id"`
	MuscleGroupID string          `json:"muscleGroup"`
	Name          string          `json:"name"`
	DefaultSets   []ExerciseSet   `json:"defaultSets"`
	Technique     []TechniqueStep `json:"technique"`
	VideoURL      *string         `json:"videoUrl,omitempty"`
	IsCustom      bool            `json:"isCustom"`
}

// WorkoutPlan is a user's multi-day training program.
type WorkoutPlan struct {
	ID        string           `json:"id"`
	UserID    string           `json:"userId"`
	Title     string           `json:"title"`
	IsActive  bool             `json:"isActive"`
	Days      []WorkoutPlanDay `json:"days"`
	CreatedAt time.Time        `json:"createdAt"`
	UpdatedAt time.Time        `json:"updatedAt"`
}

// WorkoutPlanDay represents one training day inside a plan.
type WorkoutPlanDay struct {
	ID        string                `json:"id"`
	DayOrder  int                   `json:"dayOrder"`
	Name      string                `json:"name"`
	Exercises []WorkoutPlanExercise `json:"exercises"`
}

// WorkoutPlanExercise is an exercise entry inside a training day.
type WorkoutPlanExercise struct {
	ID            string           `json:"id"`
	ExerciseID    string           `json:"exerciseId"`
	MuscleGroupID string           `json:"muscleGroup"`
	Name          string           `json:"name"`
	SortOrder     int              `json:"sortOrder"`
	Sets          []WorkoutPlanSet `json:"sets"`
}

// WorkoutPlanSet is a specific set inside a plan exercise.
type WorkoutPlanSet struct {
	ID       string  `json:"id"`
	SetOrder int     `json:"setOrder"`
	Reps     int     `json:"reps"`
	Weight   float64 `json:"weight"`
}

// NutritionGoals holds daily KBZHU targets.
type NutritionGoals struct {
	Calories  int     `json:"calories"`
	ProteinsG float64 `json:"proteins"`
	FatsG     float64 `json:"fats"`
	CarbsG    float64 `json:"carbs"`
}

// FoodPreset represents a reusable food item template.
type FoodPreset struct {
	ID        string  `json:"id"`
	Name      string  `json:"name"`
	ProteinsG float64 `json:"proteins"`
	FatsG     float64 `json:"fats"`
	CarbsG    float64 `json:"carbs"`
	Calories  int     `json:"calories"`
	IsSystem  bool    `json:"isSystem"`
}

// MealEntry represents one logged food item on a day.
type MealEntry struct {
	ID        string    `json:"id"`
	MealType  string    `json:"mealType"`
	Name      string    `json:"name"`
	ProteinsG float64   `json:"proteins"`
	FatsG     float64   `json:"fats"`
	CarbsG    float64   `json:"carbs"`
	Calories  int       `json:"calories"`
	CreatedAt time.Time `json:"createdAt"`
}

// NutritionDay aggregates meals and workout flag for a calendar date.
type NutritionDay struct {
	Date      string                 `json:"date"`
	IsWorkout bool                   `json:"isWorkout"`
	Meals     map[string][]MealEntry `json:"meals"`
}

// KBZHU holds macro values for a recipe.
type KBZHU struct {
	Calories  int     `json:"calories"`
	ProteinsG float64 `json:"proteins"`
	FatsG     float64 `json:"fats"`
	CarbsG    float64 `json:"carbs"`
}

// Recipe represents a dish in the recipe catalog.
type Recipe struct {
	ID          string    `json:"id"`
	AuthorID    *string   `json:"authorId,omitempty"`
	AuthorName  string    `json:"author"`
	Title       string    `json:"title"`
	Category    string    `json:"category"`
	Difficulty  int       `json:"difficulty"`
	PrepTime    string    `json:"prepTime"`
	Servings    int       `json:"servings"`
	ImageURL    *string   `json:"image"`
	Description string    `json:"description"`
	KBZHU       KBZHU     `json:"kbzhu"`
	Rating      float64   `json:"rating"`
	IsSystem    bool      `json:"isSystem"`
	Ingredients []string  `json:"ingredients"`
	Steps       []string  `json:"steps"`
	CreatedAt   time.Time `json:"createdAt"`
}

// RecipeComment represents a user review/comment on a recipe.
type RecipeComment struct {
	ID         string    `json:"id"`
	RecipeID   string    `json:"recipeId"`
	UserID     *string   `json:"userId,omitempty"`
	AuthorName string    `json:"authorName"`
	Username   string    `json:"username"`
	AvatarURL  *string   `json:"avatarUrl"`
	Rating     int       `json:"rating"`
	Text       string    `json:"text"`
	IsSeed     bool      `json:"isSeed"`
	CreatedAt  time.Time `json:"createdAt"`
}
