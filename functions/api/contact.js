// Contact-form endpoint for Lead-Free Generation (Cloudflare Pages Function).
//
// Receives the form POST, validates it, and sends the message via Resend to
// contact@leadfreegeneration.org (reply-to: the visitor's email).
// The Resend API key lives in the RESEND_API_KEY Pages secret — it is never
// hardcoded here and never logged.
//
// Routing: functions/api/contact.js  ->  POST /api/contact
// Deploy: committed to the repo; Cloudflare Pages deploys functions/
// automatically on push to main. No build step needed.

const TO = "contact@leadfreegeneration.org";
const FROM = "Lead-Free Generation <contact@leadfreegeneration.org>";
const MAX_MESSAGE = 1500;

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function wantsJson(request) {
  const accept = request.headers.get("Accept") || "";
  return accept.indexOf("application/json") !== -1;
}

function redirectBack(request, ok) {
  // No-JS plain POST: send the visitor back to the page they came from.
  let url;
  try {
    url = new URL(request.headers.get("Referer") || "https://leadfreegeneration.org/contact/");
  } catch (e) {
    url = new URL("https://leadfreegeneration.org/contact/");
  }
  url.searchParams.set(ok ? "sent" : "send", ok ? "1" : "failed");
  url.hash = "";
  return Response.redirect(url.toString(), 303);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function onRequestPost(context) {
  const request = context.request;
  const env = context.env || {};

  let form;
  try {
    form = await request.formData();
  } catch (e) {
    return wantsJson(request)
      ? json({ ok: false, error: "invalid_form" }, 400)
      : redirectBack(request, false);
  }
  const get = function (name) {
    const v = form.get(name);
    return typeof v === "string" ? v.trim() : "";
  };

  // Honeypot (spam trap): must stay empty. Pretend success so bots learn nothing.
  if (get("_honeypot")) {
    return wantsJson(request) ? json({ ok: true }, 200) : redirectBack(request, true);
  }

  const category = get("I am writing as");
  const language = get("Preferred language");
  const name = get("Name & organisation");
  const email = get("email");
  const country = get("Country");
  const message = get("Message");

  if (!name || !email || !country || !message) {
    return wantsJson(request)
      ? json({ ok: false, error: "missing_fields" }, 400)
      : redirectBack(request, false);
  }
  if (!isValidEmail(email)) {
    return wantsJson(request)
      ? json({ ok: false, error: "invalid_email" }, 400)
      : redirectBack(request, false);
  }
  if (message.length > MAX_MESSAGE) {
    return wantsJson(request)
      ? json({ ok: false, error: "message_too_long" }, 400)
      : redirectBack(request, false);
  }

  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    // Secret not configured yet — clean failure, not a crash.
    return wantsJson(request)
      ? json({ ok: false, error: "not_configured" }, 503)
      : redirectBack(request, false);
  }

  const subject = "New message via leadfreegeneration.org contact form"
    + (category ? " — " + category : "");
  const text = [
    "I am writing as: " + category,
    "Preferred language for our reply: " + language,
    "Name & organisation: " + name,
    "Email: " + email,
    "Country: " + country,
    "",
    message,
  ].join("\n");
  const html = "<p><strong>I am writing as:</strong> " + esc(category) + "</p>"
    + "<p><strong>Preferred language for our reply:</strong> " + esc(language) + "</p>"
    + "<p><strong>Name &amp; organisation:</strong> " + esc(name) + "</p>"
    + "<p><strong>Email:</strong> " + esc(email) + "</p>"
    + "<p><strong>Country:</strong> " + esc(country) + "</p>"
    + "<hr /><p>" + esc(message).replace(/\n/g, "<br />") + "</p>";

  let res;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        // Resend rejects requests without a User-Agent (403).
        "User-Agent": "lead-free-generation-contact-form/1.0",
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        // Resend expects reply_to as an array of strings.
        reply_to: [email],
        subject: subject,
        text: text,
        html: html,
      }),
    });
  } catch (e) {
    return wantsJson(request)
      ? json({ ok: false, error: "send_failed" }, 502)
      : redirectBack(request, false);
  }
  if (!res.ok) {
    return wantsJson(request)
      ? json({ ok: false, error: "send_failed" }, 502)
      : redirectBack(request, false);
  }
  return wantsJson(request) ? json({ ok: true }, 200) : redirectBack(request, true);
}

export async function onRequest(context) {
  if (context.request.method === "POST") {
    return onRequestPost(context);
  }
  return json({ ok: false, error: "method_not_allowed" }, 405);
}
