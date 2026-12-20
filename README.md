# Jadval — расписание с аккаунтами (Netlify)

Сайт: статические страницы в `public/`, сервер: функция `netlify/functions/api.mjs`,
база данных: Netlify Database (Postgres). Таблицы создают файлы миграций в
`netlify/database/migrations/` при каждом деплое.

## Запуск на Netlify

1. Выложите папку проекта в репозиторий GitHub.
2. На app.netlify.com: Add new project → Import from Git → выберите репозиторий.
   Настройки сборки менять не нужно, всё прописано в `netlify.toml`.
3. Включите базу: Data & Storage → Database (если она ещё не создана).
4. Добавьте переменные для писем (см. ниже) и запустите деплой.

## Письма с подтверждением email

Письма отправляются через SMTP. Самый простой вариант: свой Gmail.

1. В аккаунте Google включите двухэтапную проверку (Безопасность → Двухэтапная аутентификация).
2. Откройте myaccount.google.com/apppasswords, создайте пароль приложения (название любое, например Jadval).
   Google покажет 16 символов: это и есть `SMTP_PASS` (пробелы можно убрать).
3. В Netlify: Project configuration → Environment variables → Add a variable:

| Переменная | Значение |
|---|---|
| `SMTP_USER` | ваш адрес Gmail |
| `SMTP_PASS` | пароль приложения (16 символов) |
| `MAIL_FROM_NAME` | необязательно, имя отправителя, по умолчанию «Jadval by Error404» |
| `SITE_URL` | необязательно, адрес сайта (https://что-то.netlify.app), если ссылки в письмах нужны с другого домена |

4. Запустите деплой заново (Deploys → Trigger deploy). Переменные подхватываются только при новой сборке.

Без `SMTP_USER` и `SMTP_PASS` регистрация не работает: сайт покажет «почтовый сервис не настроен».
Аккаунты, созданные до появления подтверждения, считаются подтверждёнными.

## Локально (по желанию)

```
npm install -g netlify-cli
npm install
netlify dev
netlify database migrations apply
```

## Что где

- `public/` — страницы, `style.css`, `app.js`, `data.js` (расписание, правится вручную)
- `netlify/lib/core.mjs` — регистрация, подтверждение email, вход, выход, настройки
- `netlify/lib/emails.mjs` — текст письма (узбекский и русский)
- `netlify/lib/mailer.mjs` — отправка писем
- `netlify/functions/api.mjs` — подключение к базе и адрес `/api/*`
