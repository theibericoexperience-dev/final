E2E helper: Playwright + Stripe

What this does
- `scripts/e2e_playwright.js` will run `scripts/debug_e2e.js` to create a Checkout session and then open the returned Stripe Checkout URL in a headless Playwright browser. It waits for the success redirect.

Caveats
- Stripe Checkout is cross-origin hosted by Stripe and may prevent autofill of card fields from a headless browser. On some environments Playwright may not be able to complete the payment flow without user interaction.
- Playwright requires system libraries on many Linux hosts (libicudata, libjpeg, libwebp, libffi, etc.). If you see errors, install the missing packages.

Quick run
1) Install Playwright and browsers:

```bash
npm i -D playwright@1.38.0
npx playwright install
```

2) Ensure `.env.local` has your test Stripe secret and Supabase keys. Start Next dev:

```bash
export STRIPE_WEBHOOK_SECRET="whsec_..."
npm run dev
```

3) Start stripe listen in another terminal:

```bash
stripe listen --forward-to http://localhost:3000/api/payments/webhook
```

4) Run the helper (may need Playwright system deps):

```bash
node scripts/e2e_playwright.js
```
