WAYFRONT — going live

TONIGHT (demo, works straight away)
  Drag this whole "wayfront-site" folder onto https://app.netlify.com/drop
  Photos, nearby restaurants, satellite close-ups, map and flight/hotel search all work.
  Hotels and flights are SAMPLES and no money is taken.

AUTOPILOT (real bookings that pay you automatically)
  1. Put this folder in a new GitHub repository.
  2. Netlify > Add new site > Import from GitHub (drag-and-drop can't run the server functions).
  3. Site configuration > Environment variables:
       LITEAPI_KEY      hotels: liteapi.travel (start with the sandbox key). Their payment system takes the money; your markup is paid out weekly.
       DUFFEL_TOKEN     flights: duffel.com (start with a duffel_test_ token). Customers pay on Duffel's checkout; tickets issued instantly.
       MARKUP_PERCENT   12
       SITE_URL         your site address, e.g. https://wayfront.netlify.app
       GYG_PARTNER_ID   tours: GetYourGuide partner programme ID
       OPENAI_API_KEY   AI planner: platform.openai.com/api-keys (set a monthly limit)
  4. Redeploy, open the Owner page: the Autopilot lights go green as each one connects.
  5. Test with sandbox/test keys first, then swap to live keys.

Still yours to do: set up the accounts and bank details once, answer the odd customer email, and do your tax return (ask an accountant about VAT on travel margins).
Sell flights and hotels as separate bookings. Selling them together as one package needs an ATOL licence.
