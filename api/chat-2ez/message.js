// Vercel serverless function — replaces dead Replit chat backend.
// Path: api/chat-2ez/message.js  -> served at /api/chat-2ez/message
// Mirrors the streaming "data: {content, done}" protocol the 2ez frontend expects.
// No external AI key required. Answers DTF / gang-sheet FAQs and links to JotForm.

const JF_GANG_SHEET = "https://form.jotform.com/232633564794162"; // GangSheet Builder Transfer Sheets
const CONTACT = "https://www.2ezdtf.com/#contact";

const KB = [
  {
    k: ["gang sheet", "gangsheet", "gang-sheet", "build a sheet", "layout"],
    a: "A gang sheet packs multiple designs onto ONE DTF sheet — logos, names, numbers, repeat art — to save money. Build yours here: " + JF_GANG_SHEET + " . Tip: lay art out at final print size with breathing room between graphics, transparent PNGs.",
  },
  {
    k: ["dtf", "direct to film", "transfer", "print"],
    a: "DTF (direct-to-film) prints your art onto film with a white-ink layer, then heat-presses onto apparel — cotton, polyester, blends. Full color, no minimums, fast turnaround.",
  },
  {
    k: ["heat transfer", "heat press", "apply", "press", "peel"],
    a: "To apply: pre-press the garment to remove moisture, position the transfer, cover with the recommended sheet, press at the recommended temp/pressure/time, peel per film type, then finish-press. Full guide: " + CONTACT,
  },
  {
    k: ["file", "format", "png", "transparent", "upload", "artwork"],
    a: "Send a transparent PNG sized at final print dimensions. For gang sheets, lay out designs at actual print size with spacing. Need help? Email 2ezdtf@gmail.com.",
  },
  {
    k: ["minimum", "moq", "how many", "one"],
    a: "No minimums — order one transfer or a full gang sheet. Same flow either way.",
  },
  {
    k: ["price", "cost", "pricing", "quote", "how much"],
    a: "Pricing depends on size, qty, and sheet layout. Build a gang sheet for an instant layout, or contact the shop for a quote: 2ezdtf@gmail.com / (401) 688-9989.",
  },
  {
    k: ["wholesale", "bulk", "brand", "shop", "decorator", "reorder"],
    a: "Wholesale + bulk orders for brands, print shops, and repeat buyers — consistent quality, simple reorders. Reach the shop: " + CONTACT,
  },
  {
    k: ["location", "where", "address", "rhode island", "johnston", "ship"],
    a: "Real shop at 767 Hartford Ave, Johnston, RI 02919. Local pickup or nationwide shipping.",
  },
  {
    k: ["order", "buy", "contact", "talk", "human", "phone", "call"],
    a: "Order or ask a human: email 2ezdtf@gmail.com, call (401) 688-9989, or use the contact form: " + CONTACT,
  },
  {
    k: ["turnaround", "time", "fast", "ship"],
    a: "Fast turnaround, nationwide shipping from Johnston RI. For event deadlines, call (401) 688-9989 so we can prioritize.",
  },
];

const FALLBACK = "I can help with DTF transfers, gang sheets, file setup, pricing, and applying transfers. You can also build a gang sheet here: " + JF_GANG_SHEET + " or contact the shop at 2ezdtf@gmail.com / (401) 688-9989.";

function answer(msg) {
  const m = (msg || "").toLowerCase();
  for (const item of KB) {
    if (item.k.some((kw) => m.includes(kw))) return item.a;
  }
  return FALLBACK;
}

function sseFrame(obj) {
  return "data: " + JSON.stringify(obj) + "\n";
}

export default async function handler(req, res) {
  // CORS (site is on 2ezdtf.com / 2ezprinting.com)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).end();

  let body = {};
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {}; } catch {}
  const message = (body.message || "").toString().slice(0, 1000);
  const reply = answer(message);

  // Stream the reply word-by-word to mimic the original typing behavior.
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const words = reply.split(" ");
  for (const w of words) {
    res.write(sseFrame({ content: (w + " ") }));
    await new Promise((r) => setTimeout(r, 18));
  }
  res.write(sseFrame({ content: "", done: true }));
  res.end();
}
