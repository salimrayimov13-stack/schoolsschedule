// core.mjs — логика API «Jadval»: регистрация, вход, выход, настройки.
// Не зависит от Netlify: принимает функцию sql (tagged template), поэтому её можно проверять отдельно.

import crypto from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(crypto.scrypt);

const SESSION_DAYS = 30;
const THEMES = new Set(["light", "dark"]);
const ACCENTS = new Set(["blue", "red", "green", "purple", "orange", "teal"]);
const LANGS = new Set(["uz", "ru"]);
const DEFAULTS = { theme: "light", accent: "blue", lang: "uz", last_class: null };

const NAME_RE = /^\p{L}[\p{L}\p{M}'’ .-]{0,49}$/u; // буквы любого языка (лотин, кирилл), пробел, дефис, апостроф
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const CLASS_RE = /^\d{1,2}-[A-Za-z]{2,20}$/;
const DUMMY_SALT = "00".repeat(16);

/* ---------- Вспомогательные функции ---------- */

async function hashPassword(password, saltHex) {
  const key = await scrypt(password, Buffer.from(saltHex, "hex"), 64);
  return key.toString("hex");
}

function safeEqualHex(a, b) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

const cleanName = (s) => (typeof s === "string" ? s.trim().replace(/\s+/g, " ") : "");
const cleanEmail = (s) => (typeof s === "string" ? s.trim().toLowerCase() : "");

function pick(value, allowed, fallback) {
  return typeof value === "string" && allowed.has(value) ? value : fallback;
}

function cleanSettings(data) {
  const d = data && typeof data === "object" ? data : {};
  return {
    theme: pick(d.theme, THEMES, DEFAULTS.theme),
    accent: pick(d.accent, ACCENTS, DEFAULTS.accent),
    lang: pick(d.lang, LANGS, DEFAULTS.lang),
    last_class: typeof d.last_class === "string" && CLASS_RE.test(d.last_class) ? d.last_class : null
  };
}

function sessionCookie(token, maxAge = SESSION_DAYS * 86400) {
  return `session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function json(status, payload, cookie) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(JSON.stringify(payload), { status, headers });
}

const fail = (status, code) => json(status, { error: code });

function readCookie(request, name) {
  const raw = request.headers.get("cookie");
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

async function readJson(request) {
  if (!(request.headers.get("content-type") || "").includes("application/json")) throw new Error("bad_request");
  const text = await request.text();
  if (!text || text.length > 10000) throw new Error("bad_request");
  const data = JSON.parse(text);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad_request");
  return data;
}

const publicUser = (u) => ({ first_name: u.first_name, last_name: u.last_name, email: u.email });

/* ---------- API ---------- */

export function createApi(sql) {
  async function currentUser(request) {
    const token = readCookie(request, "session");
    if (!token || token.length > 200) return null;
    const rows = await sql`
      SELECT u.id, u.first_name, u.last_name, u.email
      FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ${sha256(token)} AND s.expires_at > now()`;
    return rows[0] || null;
  }

  async function readSettings(userId) {
    const rows = await sql`SELECT theme, accent, lang, last_class FROM settings WHERE user_id = ${userId}`;
    return rows[0] ? cleanSettings(rows[0]) : { ...DEFAULTS };
  }

  async function saveSettings(userId, s) {
    await sql`
      INSERT INTO settings (user_id, theme, accent, lang, last_class)
      VALUES (${userId}, ${s.theme}, ${s.accent}, ${s.lang}, ${s.last_class})
      ON CONFLICT (user_id) DO UPDATE SET
        theme = EXCLUDED.theme, accent = EXCLUDED.accent,
        lang = EXCLUDED.lang, last_class = EXCLUDED.last_class`;
  }

  async function startSession(userId) {
    await sql`DELETE FROM sessions WHERE expires_at <= now()`;
    const token = crypto.randomBytes(32).toString("base64url");
    await sql`
      INSERT INTO sessions (token_hash, user_id, expires_at)
      VALUES (${sha256(token)}, ${userId}, now() + interval '30 days')`;
    return token;
  }

  const routes = {
    "GET /api/me": async (request) => {
      const user = await currentUser(request);
      if (!user) return json(200, { user: null });
      return json(200, { user: publicUser(user), settings: await readSettings(user.id) });
    },

    "POST /api/register": async (request) => {
      const data = await readJson(request);
      const first = cleanName(data.first_name);
      const last = cleanName(data.last_name);
      const email = cleanEmail(data.email);
      const password = data.password;
      if (!NAME_RE.test(first) || !NAME_RE.test(last)) return fail(400, "invalid_name");
      if (email.length > 254 || !EMAIL_RE.test(email)) return fail(400, "invalid_email");
      if (typeof password !== "string" || password.length < 8 || password.length > 128) return fail(400, "weak_password");

      const salt = crypto.randomBytes(16).toString("hex");
      const hash = await hashPassword(password, salt);
      const rows = await sql`
        INSERT INTO users (first_name, last_name, email, pw_salt, pw_hash)
        VALUES (${first}, ${last}, ${email}, ${salt}, ${hash})
        ON CONFLICT (email) DO NOTHING
        RETURNING id`;
      if (!rows.length) return fail(409, "user_exists");

      const userId = rows[0].id;
      const settings = cleanSettings(data.settings);
      await saveSettings(userId, settings);
      const token = await startSession(userId);
      return json(200, { user: { first_name: first, last_name: last, email }, settings }, sessionCookie(token));
    },

    "POST /api/login": async (request) => {
      const data = await readJson(request);
      const email = cleanEmail(data.email);
      const password = data.password;
      if (!email || email.length > 254 || typeof password !== "string" || password.length > 128) {
        return fail(401, "bad_credentials");
      }
      const rows = await sql`SELECT id, first_name, last_name, email, pw_salt, pw_hash FROM users WHERE email = ${email}`;
      const user = rows[0];
      // Хэш считаем всегда, чтобы время ответа не выдавало, есть ли такой email.
      const hash = await hashPassword(password, user ? user.pw_salt : DUMMY_SALT);
      if (!user || !safeEqualHex(hash, user.pw_hash)) return fail(401, "bad_credentials");

      const token = await startSession(user.id);
      return json(200, { user: publicUser(user), settings: await readSettings(user.id) }, sessionCookie(token));
    },

    "POST /api/logout": async (request) => {
      const token = readCookie(request, "session");
      if (token && token.length <= 200) await sql`DELETE FROM sessions WHERE token_hash = ${sha256(token)}`;
      return json(200, { ok: true }, sessionCookie("", 0));
    },

    "POST /api/settings": async (request) => {
      const user = await currentUser(request);
      if (!user) return fail(401, "unauthorized");
      const settings = cleanSettings(await readJson(request));
      await saveSettings(user.id, settings);
      return json(200, { settings });
    }
  };

  return async function handle(request) {
    const path = new URL(request.url).pathname.replace(/\/+$/, "");
    const route = routes[`${request.method} ${path}`];
    if (!route) return fail(404, "not_found");
    try {
      return await route(request);
    } catch (err) {
      if (err instanceof SyntaxError || err.message === "bad_request") return fail(400, "bad_request");
      console.error("API error:", err);
      return fail(500, "server");
    }
  };
}
