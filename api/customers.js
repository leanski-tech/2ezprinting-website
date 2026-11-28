/* ============================================================
   2EZ Customer Book - shared storage endpoint.

   Stores ONE JSON document (the full book state:
   { customers: [...], settings: {...} }) in Vercel Blob at a
   fixed pathname, so every staff device reads and writes the
   same list through the page.

     GET /api/customers  -> the stored JSON, or null if the
                            book has never been saved yet.
     PUT /api/customers  -> overwrite the stored JSON with the
                            request body (full state).

   The blob is stored with access "private": it is only
   reachable through this function, never by a public URL.
   The SDK reads the store token from the BLOB_READ_WRITE_TOKEN
   env var, which Vercel sets when a Blob store is connected
   to the project (see DEPLOY-NOTES.md).

   Guard: when the BOOK_KEY env var is set, requests must send
   a matching "x-book-key" header (the page sends its page
   password). When BOOK_KEY is NOT set (local/dev), requests
   are allowed through so the page still works end to end -
   BOOK_KEY must be set in production.
   ============================================================ */

const { put, get } = require("@vercel/blob");

const BLOB_PATH = "2ez-customer-book/state.json";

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

module.exports = async function handler(req, res) {
  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: "unauthorized" });
  }

  if (req.method === "GET") {
    try {
      var result = await get(BLOB_PATH, { access: "private" });
      if (!result || !result.stream) {
        return sendJson(res, 200, null);
      }
      var text = await new Response(result.stream).text();
      if (!text) return sendJson(res, 200, null);
      return sendJson(res, 200, JSON.parse(text));
    } catch (err) {
      return sendJson(res, 500, { error: "read_failed" });
    }
  }

  if (req.method === "PUT") {
    var state;
    try {
      state = JSON.parse(await readBody(req));
    } catch (err) {
      return sendJson(res, 400, { error: "invalid_json" });
    }
    if (!state || typeof state !== "object" || !Array.isArray(state.customers)) {
      return sendJson(res, 400, { error: "invalid_state" });
    }
    try {
      await put(BLOB_PATH, JSON.stringify(state), {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json"
      });
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 500, { error: "write_failed" });
    }
  }

  res.setHeader("Allow", "GET, PUT");
  return sendJson(res, 405, { error: "method_not_allowed" });
};
