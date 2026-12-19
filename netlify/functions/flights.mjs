// Live flight search via Duffel (https://duffel.com). Env: DUFFEL_TOKEN (start with a test token: duffel_test_...).
// Returns offers at NET price in GBP; the site adds your markup (MARKUP_PERCENT) on top. Not yet tested against a live token.
const H = t => ({ Authorization: `Bearer ${t}`, "Duffel-Version": "v2", Accept: "application/json", "Content-Type": "application/json" });
const isoMin = s => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(s || ""); return m ? (+(m[1] || 0)) * 1440 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) : 0; };
const minOfDay = s => { const d = new Date(s); return d.getUTCHours() * 60 + d.getUTCMinutes(); }; // Duffel times are local airport times without zone
export default async (req) => {
  const u = new URL(req.url), t = process.env.DUFFEL_TOKEN;
  if (u.searchParams.get("ping")) return Response.json({ ok: !!t });
  if (!t) return Response.json({ error: "not configured" }, { status: 503 });
  const g = k => u.searchParams.get(k) || "", from = g("from") === "LON" ? "LON" : g("from"), to = g("to"), dep = g("dep"), ret = g("ret");
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || !/^\d{4}-\d{2}-\d{2}$/.test(dep)) return Response.json({ error: "bad params" }, { status: 400 });
  const pax = [...Array(Math.min(9, +g("ad") || 1)).fill({ type: "adult" }), ...Array(Math.min(8, +g("ch") || 0)).fill({ age: 8 }), ...Array(Math.min(4, +g("inf") || 0)).fill({ age: 1 })];
  const slices = [{ origin: from, destination: to, departure_date: dep }]; if (ret) slices.push({ origin: to, destination: from, departure_date: ret });
  try {
    const r = await fetch("https://api.duffel.com/air/offer_requests?return_offers=true&supplier_timeout=15000", { method: "POST", headers: H(t), body: JSON.stringify({ data: { slices, passengers: pax, cabin_class: g("cabin") || "economy", max_connections: 1 } }) });
    const j = await r.json(); if (!r.ok) return Response.json({ error: "supplier", detail: j.errors?.[0]?.message }, { status: 502 });
    let fx = 1; const cur = j.data.offers?.[0]?.total_currency || "GBP";
    if (cur !== "GBP"){ try { const x = await fetch("https://open.er-api.com/v6/latest/GBP").then(r => r.json()); fx = 1 / (x.rates[cur] || 1); } catch {} }
    const offers = (j.data.offers || []).slice(0, 40).map((o, i) => ({ id: "d" + i, offerId: o.id, code: o.owner.iata_code, airline: o.owner.name, net: +o.total_amount * fx,
      bag: o.slices?.[0]?.segments?.[0]?.passengers?.[0]?.baggages?.some(b => b.type === "checked" && b.quantity > 0) ? "Checked bag included" : "Cabin bag only",
      legs: o.slices.map(s => { const a = s.segments[0], b = s.segments[s.segments.length - 1], dm = minOfDay(a.departing_at), dur = isoMin(s.duration), am = minOfDay(b.arriving_at) + (new Date(b.arriving_at.slice(0, 10)) - new Date(a.departing_at.slice(0, 10))) / 6e4;
        return { from: a.origin.iata_code, to: b.destination.iata_code, dep: dm, arr: am, dur, stops: s.segments.length - 1, via: s.segments.length > 1 ? a.destination.iata_code : null }; }) }));
    return Response.json({ offers });
  } catch (e) { return Response.json({ error: "supplier error" }, { status: 502 }); }
};
export const config = { path: "/api/flights" };
