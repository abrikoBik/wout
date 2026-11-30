# WOUT Backend (Go)

REST API сервер для фитнес-приложения **WOUT** на Go (`net/http`, Go 1.22+) + PostgreSQL 16.

## Структура проекта

```text
backend/
├── cmd/api/main.go                 # Точка входа, роутинг, graceful shutdown
├── internal/
│   ├── auth/                       # bcrypt + HS256 JWT
│   ├── config/                     # Чтение env-переменных
│   ├── database/                   # Подключение к PostgreSQL + автомиграции
│   ├── handler/                    # HTTP-хендлеры (auth, profile, workouts, nutrition, recipes)
│   ├── middleware/                 # Recover, Logger, CORS, RequireAuth
│   ├── models/                     # Структуры домена и JSON DTO
│   └── repository/                 # SQL-репозитории (транзакции, запросы)
├── migrations/
│   ├── 001_init.sql                # DDL-схема БД (18 таблиц)
│   └── 002_seed.sql                # Базовые мышцы, упражнения, продукты, рецепты и отзывы
├── docs/database_schema.md         # Подробная схема БД + ER-диаграмма
├── docker-compose.yml
├── Dockerfile
├── Makefile
└── .env.example
```

## Быстрый старт

### Вариант 1: Docker Compose
```bash
cd backend
docker compose up --build
```

### Вариант 2: Локально
1. Скопируйте `.env.example` в `.env` и укажите строку подключения PostgreSQL.
2. Установите зависимости и запустите сервер:
```bash
cd backend
go mod tidy
go run ./cmd/api
```

## Основные эндпоинты

- `GET /health` — проверка состояния БД и сервера
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login` — регистрация и вход (JWT)
- `GET / PATCH /api/v1/profile` — профиль атлета
- `GET / POST /api/v1/profile/measurements` — история замеров тела
- `GET / POST / DELETE /api/v1/profile/records` — личные рекорды (1RM по формуле Эпли)
- `GET / POST /api/v1/profile/activity...` — календарь активности
- `GET /api/v1/muscles`, `GET /api/v1/exercises` — справочник групп мышц и упражнений
- `GET / POST / PUT / DELETE /api/v1/plans...` — конструктор тренировочных планов (дни → упражнения → подходы)
- `GET / PUT /api/v1/nutrition/goals`, `GET / POST / DELETE /api/v1/nutrition/...` — дневник КБЖУ и приемы пищи
- `GET / POST /api/v1/recipes`, `GET / POST / DELETE /api/v1/recipes/{id}/comments` — каталог рецептов и отзывы
