// Moore Electric — intake form endpoint.
// Cloudflare Worker (free tier) + MailChannels (free, no API key).
//
//   POST /submit  — multipart/form-data from /intake (EN/ES/VI)
//   GET  /health  — { ok: true } — deploy check, sends no mail
//
// What it does, in order:
//   1. Validates the submission (honeypot, required fields, photo size/type).
//   2. Logs it to D1 `submissions` if the LEDGER binding exists (best-effort:
//      a ledger failure never blocks the email — the email is the backup).
//   3. Emails it to 228mooreelectric@gmail.com via MailChannels, photo attached.
//   4. Auto-replies to the customer IF they gave an email address — in Dev's
//      voice, no ticket-queue language; emergency + after-hours variants.
//   5. Emergency submissions also ping Slack IF SLACK_WEBHOOK_URL is set;
//      otherwise the [EMERGENCY] subject line on the email is the ping.
//
// BLOCKER (known, Nov 29 2026): MailChannels returns HTTP 401 for this
// sending domain until two TXT records exist in GoDaddy DNS:
//   TXT @             v=spf1 include:relay.mailchannels.net -all
//   TXT _mailchannels v=mc1 cfid=dvnmr7.workers.dev
// Until those land, /submit returns 502 { error: "mail_declined", status: 401 }
// and nothing is delivered. That is the honest signal — not a silent drop.

const RECIPIENT = "228mooreelectric@gmail.com";
const FROM_EMAIL = "noreply@228mooreelectric.com";
const FROM_NAME = "Moore Electric Intake";
const SITE_ORIGIN = "https://228mooreelectric.com";
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

const TOWNS = [
  "biloxi", "gulfport", "ocean-springs", "diberville", "long-beach",
  "pass-christian", "bay-st-louis", "waveland", "pascagoula", "gautier",
  "other",
];
const WORK_TYPES = [
  "troubleshooting", "panel-upgrade", "ev-charger", "generator",
  "surge-protection", "lighting", "smart-home", "ceiling-fan",
  "switches-outlets", "other",
];
const BEST_TIMES = ["asap", "morning", "afternoon", "evening"];

const TOWN_LABEL = {
  "biloxi": "Biloxi", "gulfport": "Gulfport", "ocean-springs": "Ocean Springs",
  "diberville": "D'Iberville", "long-beach": "Long Beach",
  "pass-christian": "Pass Christian", "bay-st-louis": "Bay St. Louis",
  "waveland": "Waveland", "pascagoula": "Pascagoula", "gautier": "Gautier",
  "other": "Other / elsewhere",
};
const WORK_LABEL = {
  "troubleshooting": "Troubleshooting / repair",
  "panel-upgrade": "Panel upgrade",
  "ev-charger": "EV charger install",
  "generator": "Generator / backup power",
  "surge-protection": "Whole-home surge protection",
  "lighting": "Lighting",
  "smart-home": "Smart home",
  "ceiling-fan": "Ceiling fan",
  "switches-outlets": "Switches, dimmers & outlets",
  "other": "Something else",
};

// Auto-reply copy — Dev's voice, three languages. No ticket numbers, no
// "we'll get back to you in 3-5 business days".
const REPLIES = {
  en: {
    emergency: {
      subject: "Got it — calling you right now | Moore Electric",
      body: (name) =>
        `Hi ${name} — got it. This came in as an emergency, so I'm calling you right now.\n\nIf it's sparking, smoking, or smells like burning: kill the breaker for that circuit if you can do it safely, and stay clear of it until I call.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
    scheduled: {
      subject: "Got it — we'll call you | Moore Electric",
      body: (name) =>
        `Hi ${name} — got it, we'll call you.\n\nA visit & assessment is $75 — I tell you before I drive out, and it's credited toward the job if you hire me. No surprises, no pressure.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
    scheduledAfterHours: {
      subject: "Got it — we'll call you in the morning | Moore Electric",
      body: (name) =>
        `Hi ${name} — got it. It's after hours, so we'll call you first thing in the morning.\n\nA visit & assessment is $75 — I tell you before I drive out, and it's credited toward the job if you hire me.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
  },
  es: {
    emergency: {
      subject: "Recibido — le llamo ahora mismo | Moore Electric",
      body: (name) =>
        `Hola ${name} — recibido. Esto llegó como emergencia, así que le llamo ahora mismo.\n\nSi hay chispas, humo u olor a quemado: apague el interruptor de ese circuito si puede hacerlo con seguridad, y aléjese hasta que le llame.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
    scheduled: {
      subject: "Recibido — le llamaremos | Moore Electric",
      body: (name) =>
        `Hola ${name} — recibido, le llamaremos.\n\nLa visita y evaluación cuestan $75 — se lo indico antes de salir, y se descuentan del trabajo si me contrata. Sin sorpresas, sin presiones.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
    scheduledAfterHours: {
      subject: "Recibido — le llamaremos en la mañana | Moore Electric",
      body: (name) =>
        `Hola ${name} — recibido. Ya es fuera de horario, así que le llamaremos a primera hora de la mañana.\n\nLa visita y evaluación cuestan $75 — se lo indico antes de salir, y se descuentan del trabajo si me contrata.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
  },
  vi: {
    emergency: {
      subject: "Đã nhận — tôi gọi ngay cho quý khách | Moore Electric",
      body: (name) =>
        `Chào ${name} — đã nhận. Đây là trường hợp khẩn cấp, nên tôi sẽ gọi cho quý khách ngay bây giờ.\n\nNếu có tia lửa, khói hoặc mùi khét: hãy ngắt cầu dao của mạch đó nếu quý khách làm được một cách an toàn, và tránh xa nó cho đến khi tôi gọi.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
    scheduled: {
      subject: "Đã nhận — chúng tôi sẽ gọi lại | Moore Electric",
      body: (name) =>
        `Chào ${name} — đã nhận, chúng tôi sẽ gọi lại cho quý khách.\n\nPhí khảo sát & đánh giá là $75 — tôi nói trước khi lái xe tới, và được trừ vào tiền công nếu quý khách thuê tôi. Không bất ngờ, không áp lực.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
    scheduledAfterHours: {
      subject: "Đã nhận — chúng tôi sẽ gọi lại vào sáng mai | Moore Electric",
      body: (name) =>
        `Chào ${name} — đã nhận. Bây giờ đã ngoài giờ làm việc, nên chúng tôi sẽ gọi lại cho quý khách vào sáng mai.\n\nPhí khảo sát & đánh giá là $75 — tôi nói trước khi lái xe tới, và được trừ vào tiền công nếu quý khách thuê tôi.\n\n— Devin Moore, Moore Electric · (228) 224-9150`,
    },
  },
};

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function json(obj, status, origin) {
  const headers = { "content-type": "application/json" };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(obj), { status: status || 200, headers });
}

function corsHeaders(origin) {
  return origin === SITE_ORIGIN
    ? {
        "Access-Control-Allow-Origin": SITE_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "content-type",
      }
    : {};
}

// Central time hour (0-23). Business hours are 7:00-19:00 CT; outside that
// a scheduled request gets the "first thing in the morning" reply.
function ctHour(now) {
  const h = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    hour12: false,
  }).format(now);
  return parseInt(h, 10) % 24;
}

async function mailchannels(payload) {
  const res = await fetch("https://api.mailchannels.net/tx/v1/send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  return { status: res.status, body };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return json(
        { ok: true, service: "moore-electric-intake", ledger: Boolean(env.LEDGER), slack: Boolean(env.SLACK_WEBHOOK_URL) },
        200, origin === SITE_ORIGIN ? SITE_ORIGIN : undefined
      );
    }

    if (request.method !== "POST" || url.pathname !== "/submit") {
      return json({ ok: false, error: "Not found." }, 404);
    }

    // ---- Parse multipart form ----
    let form;
    try {
      form = await request.formData();
    } catch (e) {
      return json({ ok: false, error: "Could not read the form." }, 400);
    }

    const str = (k) => {
      const v = form.get(k);
      return typeof v === "string" ? v.trim().slice(0, 4000) : "";
    };

    // Honeypot: real humans never see this field. Bots fill it.
    if (str("company")) {
      // Pretend success so the bot moves on; log nothing, send nothing.
      return json({ ok: true }, 200, origin === SITE_ORIGIN ? SITE_ORIGIN : undefined);
    }

    const d = {
      name: str("name"),
      phone: str("phone"),
      email: str("email"),
      town: str("town").toLowerCase(),
      work_type: str("work_type"),
      urgency: str("urgency"),
      best_time: str("best_time"),
      details: str("details"),
      lang: ["en", "es", "vi"].includes(str("lang")) ? str("lang") : "en",
    };

    // ---- Validate ----
    const errors = [];
    if (d.name.length < 2) errors.push("name");
    if (d.phone.replace(/\D/g, "").length < 7) errors.push("phone");
    if (!TOWNS.includes(d.town)) errors.push("town");
    if (!WORK_TYPES.includes(d.work_type)) errors.push("work_type");
    if (!["emergency", "scheduled"].includes(d.urgency)) errors.push("urgency");
    if (!BEST_TIMES.includes(d.best_time)) errors.push("best_time");
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) errors.push("email");
    if (errors.length) {
      return json({ ok: false, error: "Missing or invalid fields: " + errors.join(", ") }, 400);
    }

    const photo = form.get("photo");
    let photoInfo = null;
    if (photo && typeof photo !== "string" && photo.size > 0) {
      if (!photo.type.startsWith("image/")) {
        return json({ ok: false, error: "The photo must be an image file." }, 400);
      }
      if (photo.size > MAX_PHOTO_BYTES) {
        return json({ ok: false, error: "The photo must be under 10 MB." }, 400);
      }
      const buf = new Uint8Array(await photo.arrayBuffer());
      let b64 = "";
      const chunk = 8192;
      for (let i = 0; i < buf.length; i += chunk) {
        b64 += String.fromCharCode.apply(null, buf.subarray(i, i + chunk));
      }
      photoInfo = {
        name: photo.name || "photo.jpg",
        type: photo.type || "image/jpeg",
        size: photo.size,
        b64: btoa(b64),
      };
    }

    const isEmergency = d.urgency === "emergency";
    const afterHours = ctHour(new Date()) < 7 || ctHour(new Date()) >= 19;

    // ---- Ledger (best-effort; never blocks the email) ----
    let ledgerOk = false;
    if (env.LEDGER) {
      try {
        await env.LEDGER.prepare(
          "INSERT INTO submissions (created_at, lang, name, phone, email, town, work_type, urgency, best_time, details, photo_name, photo_size, emergency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            new Date().toISOString(), d.lang, d.name, d.phone, d.email,
            d.town, d.work_type, d.urgency, d.best_time, d.details,
            photoInfo ? photoInfo.name : null, photoInfo ? photoInfo.size : null,
            isEmergency ? 1 : 0
          )
          .run();
        ledgerOk = true;
      } catch (e) {
        console.error("Ledger insert failed (continuing):", e && e.message);
      }
    }

    // ---- Submission email to Dev ----
    const fields = [
      ["Name", d.name],
      ["Phone", d.phone],
      ["Email", d.email || "— (not given — call, don't email)"],
      ["Town", TOWN_LABEL[d.town] || d.town],
      ["Kind of work", WORK_LABEL[d.work_type] || d.work_type],
      ["Urgency", isEmergency ? "EMERGENCY" : "Scheduled"],
      ["Best time to call", d.best_time],
      ["What's going on", d.details || "—"],
      ["Photo", photoInfo ? `${photoInfo.name} (${Math.round(photoInfo.size / 1024)} KB, attached)` : "— (none)"],
      ["Language", d.lang],
    ];
    const subject =
      (isEmergency ? "[EMERGENCY] " : "") +
      "New intake — " + d.name + " (" + (TOWN_LABEL[d.town] || d.town) + ")";
    const textLines = [
      isEmergency
        ? "EMERGENCY intake from 228mooreelectric.com — call right away."
        : "New intake from 228mooreelectric.com.",
      "",
      ...fields.map(([k, v]) => `${k}: ${v}`),
      "",
      "Reply by phone: " + d.phone,
    ];
    const htmlRows = fields
      .map(([k, v]) =>
        "<tr><td style=\"padding:6px 10px;border-bottom:1px solid #e5e7eb;font-weight:600;vertical-align:top;white-space:nowrap\">" +
        esc(k) + "</td><td style=\"padding:6px 10px;border-bottom:1px solid #e5e7eb;white-space:pre-wrap\">" +
        esc(v) + "</td></tr>")
      .join("");

    const submission = {
      personalizations: [{ to: [{ email: RECIPIENT, name: "Moore Electric" }] }],
      from: { email: FROM_EMAIL, name: FROM_NAME },
      subject,
      content: [
        { type: "text/plain", value: textLines.join("\n") },
        {
          type: "text/html",
          value:
            "<h2 style=\"font-family:sans-serif\">" + (isEmergency ? "🚨 Emergency intake" : "New intake") + " — " + esc(d.name) + "</h2>" +
            "<table style=\"border-collapse:collapse;font-family:sans-serif;font-size:14px\">" + htmlRows + "</table>" +
            "<p style=\"font-family:sans-serif;font-size:13px;color:#555\">$75 visit &amp; assessment — stated before driving out, credited toward the job.</p>",
        },
      ],
    };
    if (d.email) submission.reply_to = { email: d.email, name: d.name };
    if (photoInfo) {
      submission.attachments = [
        { content: photoInfo.b64, filename: photoInfo.name, type: photoInfo.type },
      ];
    }

    let mc;
    try {
      mc = await mailchannels(submission);
    } catch (e) {
      console.error("MailChannels fetch failed:", e && e.message);
      return json({ ok: false, error: "Could not reach the mail service. Please call (228) 224-9150." }, 502);
    }
    if (mc.status !== 202 && mc.status !== 200) {
      console.error("MailChannels declined the submission:", mc.status, mc.body);
      return json(
        { ok: false, error: "mail_declined", status: mc.status, hint: "The mail service declined the send. Please call (228) 224-9150." },
        502
      );
    }

    // ---- Emergency Slack ping (only if configured) ----
    if (isEmergency && env.SLACK_WEBHOOK_URL) {
      try {
        await fetch(env.SLACK_WEBHOOK_URL, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            text: `🚨 EMERGENCY intake — ${d.name}, ${TOWN_LABEL[d.town] || d.town}, ${d.phone} — ${WORK_LABEL[d.work_type] || d.work_type}. Call right away.`,
          }),
        });
      } catch (e) {
        console.error("Slack ping failed (email already sent):", e && e.message);
      }
    }

    // ---- Auto-reply to the customer (only if they gave an email) ----
    let autoReply = "skipped_no_email";
    if (d.email) {
      const copy = REPLIES[d.lang] || REPLIES.en;
      const variant = isEmergency
        ? copy.emergency
        : afterHours
          ? copy.scheduledAfterHours
          : copy.scheduled;
      try {
        const ar = await mailchannels({
          personalizations: [{ to: [{ email: d.email, name: d.name }] }],
          from: { email: FROM_EMAIL, name: "Moore Electric" },
          reply_to: { email: RECIPIENT, name: "Moore Electric" },
          subject: variant.subject,
          content: [{ type: "text/plain", value: variant.body(d.name) }],
        });
        autoReply = ar.status === 202 || ar.status === 200 ? "sent" : "declined_" + ar.status;
        if (autoReply !== "sent") console.error("Auto-reply declined:", ar.status, ar.body);
      } catch (e) {
        console.error("Auto-reply fetch failed:", e && e.message);
        autoReply = "failed";
      }
    }

    return json(
      { ok: true, ledger: ledgerOk, autoReply },
      200,
      origin === SITE_ORIGIN ? SITE_ORIGIN : undefined
    );
  },
};
