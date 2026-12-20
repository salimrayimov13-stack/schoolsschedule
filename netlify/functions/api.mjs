// api.mjs — серверная функция Netlify для адреса /api/*
import { getDatabase } from "@netlify/database";
import { createApi } from "../lib/core.mjs";
import { createMailer } from "../lib/mailer.mjs";

let handle;

export default async (request) => {
  if (!handle) {
    const db = getDatabase();
    handle = createApi((strings, ...values) => db.sql(strings, ...values), {
      sendMail: createMailer(),
      siteUrl: (process.env.SITE_URL || "").replace(/\/+$/, "")
    });
  }
  return handle(request);
};

export const config = { path: "/api/*" };
