# Интерфейс Wout

Для разработки запустите PostgreSQL и API из корня проекта после [настройки окружения](../README.md):

```sh
docker compose up -d --build postgres api
cd frontend
npm ci
npm run dev
```

Откройте адрес, который напечатает Vite. В режиме разработки Vite пересылает запросы к `/api` и `/health` на `http://localhost:8080`. Если вы изменили порт API, обновите адрес в [настройках прокси](vite.config.js).

## Проверка изменений

Из каталога `frontend` выполните `npm run lint` для проверки кода и `npm run build` для сборки. Готовые файлы появятся в `dist/`.
