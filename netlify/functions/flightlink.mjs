// Opens a Duffel Links hosted checkout: Duffel takes payment, issues tickets, emails the traveller, and adds your markup.
// Env: DUFFEL_TOKEN, MARKUP_PERCENT (default 12), SITE_URL (your site address, e.g. https://wayfront.netlify.app). Not yet tested against a live token.
export default async (req) => {
  const t = process.env.DUFFEL_TOKEN; if (!t) return Response.json({ error: "not configured" }, { status: 503 });
  let b = {}; try { b = await req.json(); } catch {}
  const site = process.env.SITE_URL || new URL(req.url).origin, rate = (Number(process.env.MARKUP_PERCENT ?? 12) / 100).toFixed(3);
  const r = await fetch("https://api.duffel.com/links/sessions", { method: "POST", headers: { Authorization: `Bearer ${t}`, "Duffel-Version": "v2", Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ data: { reference: String(b.ref || "WF").slice(0, 40), success_url: site + "/#/trips", failure_url: site + "/#/flights", abandonment_url: site + "/#/flights", primary_color: "#111111", logo_url: site + "/logo.png", checkout_display_text: "Wayfront Protect: we'll warn you about strikes and delays on your route.", traveller_currency: "GBP", markup_rate: rate, flights: { enabled: "true" }, stays: { enabled: "false" } } }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.data?.url) return Response.json({ error: "supplier", detail: j.errors?.[0]?.message }, { status: 502 });
  return Response.json({ url: j.data.url });
};
export const config = { path: "/api/flightlink" };
