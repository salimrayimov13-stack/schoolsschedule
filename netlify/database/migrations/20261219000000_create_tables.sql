-- Таблицы проекта «Jadval»: пользователи, сессии входа, настройки.

CREATE TABLE users (
  id         BIGSERIAL PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name  TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,          -- хранится в нижнем регистре
  pw_salt    TEXT NOT NULL,
  pw_hash    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,              -- SHA-256 от токена в cookie
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX sessions_user_id_idx ON sessions (user_id);

CREATE TABLE settings (
  user_id    BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme      TEXT NOT NULL DEFAULT 'light',
  accent     TEXT NOT NULL DEFAULT 'blue',
  lang       TEXT NOT NULL DEFAULT 'uz',
  last_class TEXT
);
