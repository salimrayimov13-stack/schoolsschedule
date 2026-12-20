-- Подтверждение email: отметка о подтверждении и одноразовые токены из писем.

ALTER TABLE users ADD COLUMN email_verified_at TIMESTAMPTZ;

-- Аккаунты, созданные до этой миграции, считаем подтверждёнными, чтобы их владельцы не потеряли доступ.
UPDATE users SET email_verified_at = now();

CREATE TABLE email_tokens (
  token_hash TEXT PRIMARY KEY,              -- SHA-256 от токена из ссылки в письме
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX email_tokens_user_id_idx ON email_tokens (user_id);
