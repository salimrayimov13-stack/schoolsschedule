# Jadval — расписание с аккаунтами (Netlify)

Сайт: статические страницы в `public/`, сервер: функция `netlify/functions/api.mjs`,
база данных: Netlify Database (Postgres). Таблицы создаёт файл миграции
`netlify/database/migrations/20261219000000_create_tables.sql` при деплое.

## Запуск на Netlify

1. Выложите папку проекта в репозиторий GitHub (все файлы, кроме `node_modules`).
2. На app.netlify.com: Add new project → Import from Git → выберите репозиторий.
   Настройки сборки менять не нужно, всё прописано в `netlify.toml`.
3. Включите базу: в проекте откройте Data & Storage → Database → Create a database.
4. Запустите деплой заново (Deploys → Trigger deploy). Миграция создаст таблицы.

## Локально (по желанию)

```
npm install -g netlify-cli
npm install
netlify dev
netlify database migrations apply
```

Откройте адрес, который покажет `netlify dev`.

## Что где

- `public/` — страницы (`index.html`, `customize.html`, `login.html`), `style.css`, `app.js`, `data.js`
- `data.js` — расписание классов (образец). Правится вручную.
- `netlify/lib/core.mjs` — регистрация, вход, выход, настройки
- `netlify/functions/api.mjs` — подключение к базе и адрес `/api/*`
