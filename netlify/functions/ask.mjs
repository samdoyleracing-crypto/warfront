// Wayfront "Ask AI": sends the visitor's question plus the place's live context to ChatGPT.
// The OpenAI key stays here on the server (Netlify env var OPENAI_API_KEY), never in the page.
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const SYSTEM = `You are Wayfront's travel assistant. Wayfront is a live map of travel disruption (strikes, storms, airport delays, protests, border queues) plus weather, flights, hotels and local info.
Answer in plain, calm UK English. Be practical and specific: what's happening, what it means for the traveller, and what to do.
Keep answers short (under 180 words) and use a few bullet points where it helps.
Use the Wayfront context you're given. Note that alerts on the site may be demo examples.
For safety, legal or visa questions, point people to official sources (e.g. GOV.UK travel advice, their airline).
Never make up live facts such as exact prices or flight statuses. Say when something should be checked.`;

const hits = new Map(); // simple per-IP rate limit: 20 questions per 10 minutes
export default async (req, context) => {
  if (req.method === "GET") return Response.json({ ok: !!process.env.OPENAI_API_KEY });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: "not configured" }, { status: 503 });
  const ip = context.ip || "x", now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 6e5);
  if (list.length >= 20) return Response.json({ error: "Too many questions, try again in a few minutes." }, { status: 429 });
  list.push(now); hits.set(ip, list);
  let body; try { body = await req.json(); } catch { return Response.json({ error: "bad request" }, { status: 400 }); }
  const q = String(body.question || "").slice(0, 600).trim(), ctx = String(body.context || "").slice(0, 2500);
  if (!q) return Response.json({ error: "empty" }, { status: 400 });
  const hist = Array.isArray(body.history) ? body.history.slice(-8).filter(m => m && (m.role === "user" || m.role === "assistant")).map(m => ({ role: m.role, content: String(m.content).slice(0, 1200) })) : [];
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: MODEL, max_tokens: 450, temperature: 0.4,
      messages: [{ role: "system", content: SYSTEM + "\n\nWayfront context:\n" + ctx }, ...hist, { role: "user", content: q }] })
  });
  if (!r.ok) return Response.json({ error: "upstream " + r.status }, { status: 502 });
  const j = await r.json();
  return Response.json({ answer: j.choices?.[0]?.message?.content?.trim() || "" });
};
export const config = { path: "/api/ask" };
