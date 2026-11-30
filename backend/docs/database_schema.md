# Схема базы данных WOUT (PostgreSQL 16)

База данных состоит из 18 нормализованных таблиц, разбитых на 5 доменов:
1. **Пользователи и профиль** (`users`, `user_profiles`, `body_measurements`, `personal_records`, `workout_activity_logs`)
2. **Каталог упражнений** (`muscle_groups`, `exercises`)
3. **Тренировочные планы** (`workout_plans`, `workout_plan_days`, `workout_plan_exercises`, `workout_plan_sets`)
4. **КБЖУ и питание** (`nutrition_goals`, `food_presets`, `nutrition_days`, `meal_entries`)
5. **Рецепты и комментарии** (`recipes`, `recipe_ingredients`, `recipe_steps`, `recipe_comments`)

## ER-диаграмма

```mermaid
erDiagram
    users ||--|| user_profiles : "has profile"
    users ||--o{ body_measurements : "logs"
    users ||--o{ personal_records : "sets"
    users ||--o{ workout_activity_logs : "tracks"
    users ||--o{ workout_plans : "owns"
    users ||--|| nutrition_goals : "has"
    users ||--o{ food_presets : "creates"
    users ||--o{ nutrition_days : "logs"
    users ||--o{ recipes : "authors"
    users ||--o{ recipe_comments : "writes"

    muscle_groups ||--o{ exercises : "contains"
    exercises ||--o{ personal_records : "referenced by"

    workout_plans ||--o{ workout_plan_days : "has days"
    workout_plan_days ||--o{ workout_plan_exercises : "includes"
    exercises ||--o{ workout_plan_exercises : "template"
    muscle_groups ||--o{ workout_plan_exercises : "targets"
    workout_plan_exercises ||--o{ workout_plan_sets : "has sets"

    nutrition_days ||--o{ meal_entries : "contains"

    recipes ||--o{ recipe_ingredients : "requires"
    recipes ||--o{ recipe_steps : "explains"
    recipes ||--o{ recipe_comments : "receives"
```

Полный SQL-скрипт создания таблиц, ограничений и индексов находится в [001_init.sql](file:///home/popa/Projects/WEB/wout/backend/migrations/001_init.sql).
