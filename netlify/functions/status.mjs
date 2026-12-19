// Tells the Owner page which money-making connections are switched on (never reveals the keys themselves).
export default async () => Response.json({ openai: !!process.env.OPENAI_API_KEY, hotels: !!process.env.LITEAPI_KEY, flights: !!process.env.DUFFEL_TOKEN, markup: Number(process.env.MARKUP_PERCENT ?? 12), gyg: process.env.GYG_PARTNER_ID || "", site: !!process.env.SITE_URL });
export const config = { path: "/api/status" };
