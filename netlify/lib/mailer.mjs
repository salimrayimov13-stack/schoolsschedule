// mailer.mjs — отправка писем через SMTP (по умолчанию Gmail).
// Настройки берутся из переменных окружения Netlify:
//   SMTP_USER  — адрес отправителя (например, ваш Gmail)
//   SMTP_PASS  — пароль приложения (для Gmail это 16-символьный «пароль приложения», не обычный пароль)
//   SMTP_HOST  — необязательно, по умолчанию smtp.gmail.com
//   SMTP_PORT  — необязательно, по умолчанию 465
//   MAIL_FROM_NAME — необязательно, имя отправителя (по умолчанию «Jadval by Error404»)

import nodemailer from "nodemailer";

export function createMailer(env = process.env) {
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASS;
  if (!user || !pass) return null;

  const port = Number(env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user, pass }
  });
  const fromName = (env.MAIL_FROM_NAME || "Jadval by Error404").replace(/["\r\n<>]/g, "");

  return ({ to, subject, text, html }) =>
    transport.sendMail({ from: `"${fromName}" <${user}>`, to, subject, text, html });
}
