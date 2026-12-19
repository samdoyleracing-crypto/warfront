// Wayfront live hotel rates via LiteAPI (https://www.liteapi.travel). Not yet tested against a live key.
// Env vars on Netlify: LITEAPI_KEY (use the sandbox key first), MARKUP_PERCENT (default 15).
// The front end applies MARKUP to the "net" price we return, so customers see net × (1 + markup).
const API = "https://api.liteapi.travel/v3.0";
const MARKUP = Number(process.env.MARKUP_PERCENT ?? 12);
export default async (req) => {
  const u = new URL(req.url), key = process.env.LITEAPI_KEY;
  if (u.searchParams.get("ping")) return Response.json({ ok: !!key, markup: MARKUP });
  if (!key) return Response.json({ error: "not configured" }, { status: 503 });
  const hid = u.searchParams.get("id");
  if (hid){ // one hotel's own photos, description and facilities
    try { const j = await fetch(`${API}/data/hotel?hotelId=${encodeURIComponent(hid)}`, { headers: { "X-API-Key": key, accept: "application/json" } }).then(r => r.json()); const h = j.data || {};
      const photos = (h.hotelImages || []).map(i => i.urlHd || i.url).filter(Boolean).slice(0, 12);
      const rooms = (h.rooms || []).slice(0, 12).map(r => ({ name: r.roomName, size: r.roomSizeSquare ? r.roomSizeSquare + " " + (r.roomSizeUnit || "m²") : "", sleeps: r.maxOccupancy || r.maxAdults || null, beds: (r.bedTypes || []).map(b => (b.quantity > 1 ? b.quantity + " × " : "") + (b.bedType || b.bedSize || "")).filter(Boolean).join(", "), amen: (r.roomAmenities || []).map(x => x.name).filter(Boolean).slice(0, 20), photos: (r.photos || []).map(x => x.hd_url || x.url).filter(Boolean).slice(0, 6), desc: String(r.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400) }));
      return Response.json({ photos, rooms, desc: String(h.hotelDescription || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 900), facilities: (h.hotelFacilities || []).slice(0, 24) });
    } catch { return Response.json({ error: "supplier error" }, { status: 502 }); } }
  const city = u.searchParams.get("city"), cc = u.searchParams.get("cc"), checkin = u.searchParams.get("checkin"), checkout = u.searchParams.get("checkout"), adults = Math.max(1, Math.min(6, +u.searchParams.get("adults") || 2));
  if (!city || !cc || !checkin || !checkout) return Response.json({ error: "missing params" }, { status: 400 });
  const H = { "X-API-Key": key, accept: "application/json", "content-type": "application/json" };
  try {
    const list = await fetch(`${API}/data/hotels?countryCode=${encodeURIComponent(cc)}&cityName=${encodeURIComponent(city)}&limit=40`, { headers: H }).then(r => r.json());
    const hotels = (list.data || []).slice(0, 40), byId = Object.fromEntries(hotels.map(h => [h.id, h]));
    if (!hotels.length) return Response.json({ hotels: [] });
    const rates = await fetch(`${API}/hotels/rates`, { method: "POST", headers: H, body: JSON.stringify({ hotelIds: hotels.map(h => h.id), checkin, checkout, currency: "GBP", guestNationality: "GB", occupancies: [{ adults }], margin: 0 }) }).then(r => r.json());
    const nights = Math.max(1, Math.round((new Date(checkout) - new Date(checkin)) / 864e5));
    const out = [];
    for (const r of rates.data || []){
      const h = byId[r.hotelId]; if (!h) continue;
      const offers = [];
      for (const rt of r.roomTypes || []) for (const rate of rt.rates || []){
        const total = rate.retailRate?.total?.[0]?.amount ?? rt.offerRetailRate?.amount; if (!total) continue;
        offers.push({ name: rate.name || "Room", board: rate.boardName || "Room only", perNight: total / nights, refundable: rate.cancellationPolicies?.refundableTag === "RFN", offerId: rt.offerId });
      }
      if (!offers.length) continue;
      offers.sort((a, b) => a.perNight - b.perNight); const base = offers[0].perNight;
      const byRoom = new Map(); offers.forEach(o => { if (!byRoom.has(o.name)) byRoom.set(o.name, o.perNight); });
      const roomList = [...byRoom.entries()].slice(0, 6).map(([name, pn]) => ({ name, k: pn / base }));
      const boardKey = b => /all/i.test(b) ? "AI" : /half/i.test(b) ? "HB" : /breakfast|bed and/i.test(b) ? "BB" : "RO";
      const boards = [...new Map(offers.map(o => [boardKey(o.board), [boardKey(o.board), o.board, o.perNight / base - 1]])).values()];
      out.push({ id: "lite-" + h.id, name: h.name, stars: Math.round(h.stars || 3), net: Math.round(base), area: h.address || city, score: h.rating ? +(+h.rating).toFixed(1) : 8, reviews: h.reviewCount || 0, photo: h.main_photo || h.thumbnail || null,
        feat: { pool: false, wifi: true, freeCancel: offers[0].refundable, beach: null }, boards: boards.length ? boards : [["RO", "Room only", 0]], rooms: roomList, offerId: offers[0].offerId, lat: h.latitude, lon: h.longitude });
    }
    return Response.json({ hotels: out });
  } catch (e) { return Response.json({ error: "supplier error" }, { status: 502 }); }
};
export const config = { path: "/api/hotels" };
