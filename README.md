# Wout

Приложение для планирования тренировок и ведения дневника питания. Интерфейс на React обращается к API на Go, данные хранятся в PostgreSQL.

## Первый запуск

В корне проекта создайте файл настроек командой `cp -n .env.example .env`. В файле `.env` задайте свой `POSTGRES_PASSWORD` и случайный `JWT_SECRET` длиной от 32 символов. Значение для каждого параметра можно сгенерировать отдельным вызовом `openssl rand -hex 32`.

Запустите все три сервиса и проверьте состояние API:

```sh
docker compose up -d --build
docker compose ps
curl -f http://localhost:8080/health
```

По умолчанию интерфейс доступен по адресу [localhost:3000](http://localhost:3000). Команда `docker compose down` остановит сервисы и сохранит данные PostgreSQL в именованном томе.

[Разработка интерфейса](frontend/README.md) · [Документация API](backend/README.md)
