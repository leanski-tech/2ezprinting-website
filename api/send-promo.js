/* ============================================================
   2EZ Customer Book - promo email endpoint.

     POST /api/send-promo
     Body (JSON): { subject, message,
                    recipients: [{ name, email }, ...],
                    flyer: { filename, contentBase64 }  (optional) }

   With a flyer, the picture rides along as a Resend inline
   attachment (content_id "flyerimg") and shows in the HTML body
   under the message. JPG/PNG/WebP, at most ~2.5 MB decoded.

   Sends ONE individual email per recipient through the Resend
   API (https://api.resend.com/emails), so no customer ever sees
   another customer's address. Sends run one at a time and the
   response reports how many went out plus any failures:

     200 -> { sent: n, failed: [{ email, error }, ...] }

   The {name} token in the subject or message is replaced with
   the customer's first name for each recipient.

   Env vars:
     RESEND_API_KEY  - required. Without it the endpoint answers
                       500 and nothing sends.
     PROMO_FROM      - optional From header
                       (default "2EZ Printing <hello@2ezdtf.com>").
     PROMO_REPLY_TO  - optional Reply-To
                       (default "2ezdtf@gmail.com").
   The sending domain (2ezdtf.com) must be verified in Resend
   (DKIM/SPF records at GoDaddy) or Resend will reject the sends.

   Guard: same as /api/customers - when the BOOK_KEY env var is
   set, requests must send a matching "x-book-key" header (the
   page sends its page password). When BOOK_KEY is NOT set
   (local/dev), requests are allowed through; BOOK_KEY must be
   set in production.
   ============================================================ */

const RESEND_URL = "https://api.resend.com/emails";
const FOOTER_TEXT = "2EZ Printing, 767 Hartford Ave, Johnston, RI 02919, (401) 688-9989\nDon't want promo emails? Reply to this email and we'll take you off the list.";
const MAX_RECIPIENTS = 100;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FLYER_NAME_RE = /\.(jpe?g|png|webp)$/i;
const FLYER_MAX_BYTES = Math.floor(2.5 * 1024 * 1024);
const FLYER_IMG_HTML = '<p><img src="cid:flyerimg" alt="2EZ Printing flyer" style="max-width:100%;height:auto"></p>';

function isAuthorized(req) {
  var key = process.env.BOOK_KEY;
  // No BOOK_KEY configured (local/dev): allow. See note above.
  if (!key) return true;
  return req.headers["x-book-key"] === key;
}

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(value === undefined ? null : value));
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [];
    req.on("data", function (chunk) { chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))); });
    req.on("end", function () { resolve(Buffer.concat(chunks).toString("utf8")); });
    req.on("error", reject);
  });
}

function firstName(name) {
  var n = String(name || "").trim();
  if (!n) return "there";
  return n.split(/\s+/)[0];
}

function fillNameToken(text, name) {
  return String(text).split("{name}").join(firstName(name));
}

function escHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* Plain message -> simple HTML: blank lines split paragraphs,
   single line breaks become <br>. */
function messageToHtml(message) {
  return String(message).split(/\n\s*\n/).map(function (para) {
    return "<p>" + escHtml(para).replace(/\n/g, "<br>") + "</p>";
  }).join("\n");
}

module.exports = async function handler(req, res) {
  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: "unauthorized" });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "method_not_allowed" });
  }

  var apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return sendJson(res, 500, { error: "Email sending is not set up yet (missing RESEND_API_KEY)." });
  }

  var body;
  try {
    body = JSON.parse(await readBody(req));
  } catch (err) {
    return sendJson(res, 400, { error: "Request body was not valid JSON." });
  }

  var subject = body && typeof body.subject === "string" ? body.subject.trim() : "";
  var message = body && typeof body.message === "string" ? body.message.trim() : "";
  var recipients = body && Array.isArray(body.recipients) ? body.recipients : null;

  if (!subject) {
    return sendJson(res, 400, { error: "Add a subject line first." });
  }
  if (!message) {
    return sendJson(res, 400, { error: "Write the message first." });
  }
  if (!recipients || recipients.length === 0) {
    return sendJson(res, 400, { error: "Pick at least one recipient." });
  }
  if (recipients.length > MAX_RECIPIENTS) {
    return sendJson(res, 400, { error: "Too many recipients: send to at most " + MAX_RECIPIENTS + " customers at a time." });
  }
  for (var i = 0; i < recipients.length; i++) {
    var check = recipients[i] || {};
    if (!EMAIL_RE.test(String(check.email || "").trim())) {
      return sendJson(res, 400, { error: "One recipient has an invalid email address: " + String(check.email || "(blank)") });
    }
  }

  /* Optional flyer picture: { filename, contentBase64 }. */
  var flyer = null;
  if (body && body.flyer != null) {
    var fIn = body.flyer || {};
    var fName = typeof fIn.filename === "string" ? fIn.filename.trim() : "";
    var fB64 = typeof fIn.contentBase64 === "string" ? fIn.contentBase64.replace(/\s+/g, "") : "";
    if (!FLYER_NAME_RE.test(fName)) {
      return sendJson(res, 400, { error: "The flyer picture must be a JPG, PNG or WebP file." });
    }
    var fBuf = fB64 ? Buffer.from(fB64, "base64") : Buffer.alloc(0);
    if (fBuf.length === 0) {
      return sendJson(res, 400, { error: "The flyer picture could not be read. Try adding it again." });
    }
    if (fBuf.length > FLYER_MAX_BYTES) {
      return sendJson(res, 400, { error: "The flyer picture is too big. Keep it under 2 MB." });
    }
    flyer = { filename: fName, contentBase64: fB64 };
  }

  var from = process.env.PROMO_FROM || "2EZ Printing <hello@2ezdtf.com>";
  var replyTo = process.env.PROMO_REPLY_TO || "2ezdtf@gmail.com";

  var sent = 0;
  var failed = [];
  for (var j = 0; j < recipients.length; j++) {
    var rec = recipients[j];
    var email = String(rec.email).trim();
    var name = String(rec.name || "").trim();
    var text = fillNameToken(message, name) + "\n\n--\n" + FOOTER_TEXT;
    var html = messageToHtml(fillNameToken(message, name));
    if (flyer) html += "\n" + FLYER_IMG_HTML;
    html += '\n<p style="color:#6B6256; font-size:12px;">' + escHtml(FOOTER_TEXT).replace(/\n/g, "<br>") + "</p>";
    var payload = {
      from: from,
      to: [email],
      reply_to: replyTo,
      subject: fillNameToken(subject, name),
      text: text,
      html: html
    };
    if (flyer) {
      payload.attachments = [{ filename: flyer.filename, content: flyer.contentBase64, content_id: "flyerimg" }];
    }
    try {
      var resp = await fetch(RESEND_URL, {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      if (resp.ok) {
        sent++;
      } else {
        var detail = "";
        try {
          var data = await resp.json();
          detail = (data && data.message) || "";
        } catch (e) { /* keep the status-based message below */ }
        failed.push({ email: email, error: detail || ("Resend returned status " + resp.status) });
      }
    } catch (err) {
      failed.push({ email: email, error: String(err && err.message ? err.message : err) });
    }
  }

  return sendJson(res, 200, { sent: sent, failed: failed });
};
