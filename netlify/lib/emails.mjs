// emails.mjs — текст письма с подтверждением (узбекский и русский)

const T = {
  uz: {
    subject: "Jadval: emailni tasdiqlang",
    hi: (n) => `Salom, ${n}!`,
    body: "Jadval saytida ro'yxatdan o'tganingiz uchun rahmat. Emailingizni tasdiqlash uchun quyidagi tugmani bosing.",
    button: "Emailni tasdiqlash",
    fallback: "Tugma ishlamasa, havolani brauzerga nusxalab qo'ying:",
    ignore: "Havola 24 soat amal qiladi. Agar siz ro'yxatdan o'tmagan bo'lsangiz, bu xatni e'tiborsiz qoldiring."
  },
  ru: {
    subject: "Jadval: подтвердите email",
    hi: (n) => `Здравствуйте, ${n}!`,
    body: "Спасибо за регистрацию на сайте Jadval. Чтобы подтвердить email, нажмите на кнопку ниже.",
    button: "Подтвердить email",
    fallback: "Если кнопка не работает, скопируйте ссылку в браузер:",
    ignore: "Ссылка действует 24 часа. Если вы не регистрировались, просто проигнорируйте это письмо."
  }
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

export function verificationEmail({ lang, firstName, link }) {
  const t = T[lang] || T.uz;
  const text = [t.hi(firstName), "", t.body, "", link, "", t.ignore, "", "Jadval by Error404"].join("\n");
  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1b2333">' +
      '<h2 style="margin:0 0 4px;color:#2563eb">Jadval</h2>' +
      '<div style="font-size:12px;color:#64708a;margin-bottom:20px">by Error404</div>' +
      `<p style="font-size:16px">${esc(t.hi(firstName))}</p>` +
      `<p style="font-size:15px;line-height:1.5">${esc(t.body)}</p>` +
      `<p style="margin:24px 0"><a href="${esc(link)}" style="background:#2563eb;color:#ffffff;text-decoration:none;` +
        `padding:12px 22px;border-radius:8px;font-weight:bold;display:inline-block">${esc(t.button)}</a></p>` +
      `<p style="font-size:13px;color:#64708a">${esc(t.fallback)}<br>` +
        `<a href="${esc(link)}" style="color:#2563eb;word-break:break-all">${esc(link)}</a></p>` +
      `<p style="font-size:13px;color:#64708a;margin-top:24px">${esc(t.ignore)}</p>` +
    "</div>";
  return { subject: t.subject, text, html };
}
