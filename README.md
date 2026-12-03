# PRINCE NX — Books & Stationery

## Render deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for GitHub, Atlas migration, safe production seeding, Render service settings and verification. The repository-root render.yaml defines a free backend and static frontend. Production builds require an explicit public HTTPS VITE_API_URL. Backend examples contain no secrets; generate JWT_SECRET before local startup. The demo seed now supports an explicitly enabled production command with private demo credentials and never replaces existing product images, prices, stock or passwords.

A local client demonstration built with React + Vite + Tailwind CSS + React Router and a separate Express + Mongoose REST API. No real payments are connected.

## Run the local demo in VS Code

Open the `prince-nx` folder in VS Code and use two PowerShell terminals. Install Node.js first. The local demo downloads a MongoDB binary on its first run and persists the database in `backend/.demo-mongo`.

**Terminal 1 — MongoDB and API**

```powershell
cd backend
npm.cmd ci
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
    $secret = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
    (Get-Content .env) -replace '^JWT_SECRET=.*$', "JWT_SECRET=$secret" | Set-Content .env
}
$env:NODE_ENV = 'development'
$env:ALLOW_DEMO_SEED = 'true'
npm.cmd run dev:demo
```

Keep it open. The command starts a local MongoDB on 127.0.0.1:27017, adds missing sample records without changing existing records, and starts the API on port 5000 (bound to 0.0.0.0). [Check API and database health](http://127.0.0.1:5000/api/health). If you already run MongoDB as a service or use Atlas, use your configured `MONGODB_URI`, run `npm.cmd run seed` once for a demo database, and start the API with `npm.cmd run dev`.

**Terminal 2 — Storefront**

```powershell
cd frontend
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev
```

Open [the storefront](http://127.0.0.1:5173). If Vite is already running on this port, use its existing terminal or stop that Vite process before starting another. The frontend example leaves VITE_API_URL empty and uses the local Vite /api proxy. An explicit local VITE_API_URL may also be supplied for development. The example backend allows both local Vite origins through `CLIENT_ORIGIN`, a comma-separated list. Restart the relevant process after editing its environment file. `VITE_DEMO_MODE=true` enables read-only homepage previews on network outages in Vite development mode.

## Local demo accounts

Seed is refused without ALLOW_DEMO_SEED=true. Production seeding additionally requires private demo account credentials; follow DEPLOYMENT.md. It creates records only when missing and never resets passwords or deletes existing orders.

- Customer: customer@princenx.demo
- Admin: admin@princenx.demo (use /admin/login)
- Both local-only passwords: PrinceDemo123!

Never seed these known credentials into a public deployment. Set ALLOW_DEMO_SEED=false after setup. Register a fresh account to test registration.

## Walkthrough

1. Browse a category, search and filter by brand/budget; sort and paginate.
2. Open a product, select a variant and quantity, save to wishlist or add to bag. Sign in first to persist these.
3. Update bag quantities and open checkout. Use fictitious delivery details (10-digit phone, 6-digit PIN). Optional coupon WELCOME10 gives 10% off.
4. Select Demo UPI or Demo Card. The branded mock payment screen offers success, failure and cancellation. No banking fields exist.
5. Failure/cancellation saves its payment status; retry from the same order without creating another order. Success stores a SIM- transaction ID and paymentMode=demo in MongoDB. Paid transactions cannot be downgraded.
6. COD creates a confirmed demo order with payment pending. It cannot be marked paid through the mock payment API.
7. Open Account to see order history and save a delivery address. Log in as admin to inspect live metrics, products, customers and orders.
8. Admin order flow: placed → processing → shipped → delivered. Cancellation is allowed before shipping and restores reserved stock. Non-COD orders require successful demo payment to fulfil.

## Admin

Add/edit/archive products, image URLs, variants, prices, category, brand and stock. Settings adds/removes category and brand choices, homepage promotional banners and percentage coupons. No totals are hardcoded. Product image URLs must be HTTPS/HTTP or local public paths. Product images support comma-separated URLs. Settings apply to newly edited products; removing a category does not delete products.

## Validation

```powershell
cd backend
npm test
```

Integration tests use an isolated real MongoDB process through mongodb-memory-server, not fake API data. On first run it downloads MongoDB binaries and needs internet access. Checks cover authentication, role authorization, persisted cart and orders, server totals, duplicate checkout keys, failed/cancelled/successful payments, retry, COD and valid admin transitions.

```powershell
cd frontend
npm run build
```

## Data and production limitations

30 illustrative products across six categories. Names, prices, specifications, stock and brands are demonstration data. Each product has its own illustrative square WebP under frontend/public/images/products. The original demo photos were generated with ImageGen as unbranded stationery studio packshots and individual book covers on white backgrounds. Supplied logo is used unchanged with its aspect ratio preserved. No invented reviews or contact information. Sample policy pages explicitly require owner review.

Delivery is ₹49 or free from ₹499 after discounts. All prices are integer INR; no tax breakdown is represented. Coupon values are capped at 50%. Profile editor stores one delivery address; the API supports up to ten. Failed/cancelled payment attempts keep inventory reserved for retry; cancel the order in admin to release it. Paid order cancellation does not perform a real refund because all transactions are simulated.

This is a local demo, not a production storefront. JWTs use browser localStorage; add secure cookie sessions, email verification/reset, audit logs, payment attempt ledger, shipping integration, database transactions, inventory reservation expiry and production hardening before real commerce. Stock decrements are conditional and compensate on ordinary errors, but multi-document writes are not crash-atomic. Use MongoDB replica-set transactions for production-grade checkout recovery. Admin image management uses URLs, not file uploads. No real gateway, credentials or money collection is implemented.

Backend modules: models in src/models, pricing/status rules in src/controllers, seed data in src/seed, application routes and middleware in src/app.js. Frontend REST client in src/services, persisted shop state in src/context, views in src/pages/App.jsx and reusable image rendering in src/components/Photo.jsx.


## Optional local MongoDB helper

If MongoDB is not installed, run `npm run demo:db` from backend in an extra terminal. This downloads an official MongoDB test binary on first use and runs a real local MongoDB process on port 27017. Data persists in backend/.demo-mongo across helper restarts. Keep it running, then seed and start the backend in another terminal as above. This helper uses a dev dependency and is for local demonstrations only. Standard MongoDB service setup still needs only the two application terminals.

## Verified delivery

Frontend production build passed. All three backend integration tests passed against real isolated MongoDB, covering totals, authentication/authorization, cart persistence, duplicate orders, simulated payment outcomes and retry, COD, order persistence and admin transitions. Both dependency audits reported zero known vulnerabilities after updating Zod. Browser QA verified the homepage and the live 30-product catalogue. Full browser checkout and device-by-device layout testing were not automated; checkout behavior is covered at the API level.

## Colourful storefront update

The storefront now uses a black/gold shell with lavender, mint, peach, sky and yellow accents. Category illustration cards, an original CSS stationery hero, offers banner, pastel collections and rounded product cards share the same design system. Product actions support hover, focus and touch; successful additions show a confirmation, toast and animated cart count. A native keyboard-accessible category dropdown closes on Escape or focus leaving it. Responsive Unsplash image sizes and lazy loading reduce below-the-fold image transfer. The four SVG stationery animations and their replay controls are retained.

Viewport reveals use IntersectionObserver with one-time 500ms transform/opacity motion; content stays visible before observation and without JavaScript animation support. Reduced-motion disables reveals, floating decorations and interaction animations, and leaves stationery artwork completed. No animation dependency was added.

Verification: frontend production build and all existing isolated MongoDB integration tests passed. Browser QA confirmed sign-in, wishlist, Add to Cart, cart total, checkout, simulated payment failure/retry/success on one order, and paid confirmation. Checked mobile homepage and notebook filters at 390px; fixed mobile heading wrapping. No real payments were made. One fictitious QA order remains in the local demo customer's history.

## Homepage reference update

Homepage-only white header with category-aware search, compact red promotion and three sky-blue/yellow/turquoise category cards. Existing sections remain below the promotional area; the home pencil strip is retained below the three cards. Non-home header styling and commerce APIs remain unchanged. Banner photos are served locally; source details are in frontend/public/promo/SOURCES.md. Desktop and mobile layouts were visually checked, along with category links and search routing.

## Tools That Bring Ideas to Life

Reusable ToolsCategoryGrid is placed immediately after the existing category section. GET /api/catalog/collections derives available links from non-archived MongoDB products, using existing category routes where they match and search-backed collections for product types such as Planners and Journals. It never writes categories or products. Empty product types are omitted rather than showing dead links. With the supplied catalogue, Erasers, Sharpeners, Memo Pads, Calendars, Rulers, To-do Lists and Bookmarks have no matching products and are omitted. Matching new catalogue products automatically enable those entries.

Grid uses 9 columns above 1200px, 6 up to 1200px, 4 up to 900px, 3 up to 600px and 2 up to 370px. Product photos are decorative beside readable labels; full-cell links have visible focus rings and reduced-motion styles. Four MongoDB integration checks and the frontend production build pass, including verification that every grid destination is non-empty and categories remain unchanged.

## Art creation feature

No suitable licensed local MP4/WebM was available. ArtCreationSection uses an original, lightweight SVG/CSS botanical drawing that gradually fills with colour; the UI explicitly labels it as an animation/video fallback. The missing “Your Creative Journey Starts Here” heading was added after the tools grid, with the requested media/text feature immediately beneath it. All pre-existing sections remain.

IntersectionObserver pauses the animation offscreen; document visibility pauses it in hidden tabs. A keyboard-accessible play/pause button preserves the user's playback choice. Reduced-motion starts with the completed static illustration and requires an explicit Play action for movement. The 5:3 media area is reserved, with a side-by-side desktop layout and stacked mobile layout. No third-party video, audio, remote media request or animation dependency was introduced.

Verified production build, desktop layout, 390px mobile stacking with no horizontal overflow, playback toggle, automatic offscreen pause and Art & Craft destination. Existing APIs and checkout code are unchanged.

## Shared customer header

CustomerLayout now supplies a single Header component and shared footer for all customer routes, including product pages, wishlist, bag, checkout, login/register, account, order/payment and information pages. Header styling is centralized in components/Header.css using the white homepage design. Admin routes use AdminLayout with the retained dark AdminHeader.

ShopProvider stays above both layouts, preserving login, wishlist and cart state through navigation. Category-aware search and submit buttons work everywhere; category navigation uses active underlines without changing spacing. Mobile menu supports explicit expand/collapse, closes on navigation/outside click/Escape, and its nested category dropdown supports keyboard focus and Escape. Registration is also addressable at /register.

Browser checks covered a single white customer header of identical desktop height across home/listing/login/register/info/product/wishlist/cart/checkout/account, separate admin header, category-aware search from an information page, updated cart count after adding a product, and preserved account/cart state when using mobile navigation. Desktop and mobile layouts show no horizontal overflow; mobile category menu was exercised. Production build passed. No backend or payment logic changed.


