# PRINCE NX — Books & Stationery

React + Vite + Tailwind CSS + React Router storefront with a separate Express API. The UI, images, animations, customer pages and admin panel are preserved. Payments are simulated; no money is collected.

## Render deployment without a database

Follow [DEPLOYMENT.md](DEPLOYMENT.md). The root [render.yaml](render.yaml) creates a free Express web service and Vite static site. Backend DEMO_MODE=true keeps all data in process memory and automatically loads the existing 30 sample products, six categories, brands, demo users and coupon. It requires no MongoDB, Atlas URI, database process, disk or manual seeding. All orders, registrations, carts, wishlists, addresses and admin edits reset on backend restart/redeploy/free-tier shutdown.

Supply the deployed CLIENT_ORIGIN and VITE_API_URL. Render generates the JWT secret and private demo passwords. See the deployment guide for exact variables, commands and SPA rewrite checks.

## Run locally

Install Node.js 22 and open the prince-nx application folder. In terminal 1:

```powershell
cd backend
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
$env:JWT_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
$env:DEMO_MODE = 'true'
$env:NODE_ENV = 'development'
npm.cmd start
```

Terminal 2:

```powershell
cd frontend
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev
```

Open http://localhost:5173. Backend health: http://localhost:5000/api/health. Empty development VITE_API_URL uses Vite's /api proxy. An existing MongoDB .env entry is ignored in memory mode.

Local development demo accounts: admin@princenx.demo and customer@princenx.demo, both password PrinceDemo123!, unless overridden in the environment. Production requires private credentials; Render generates them. The default passwords are not accepted for production startup.

## Shopping and admin walkthrough

Browse/search/filter → product detail → sign in → add to bag/wishlist → checkout with fictitious details → choose Demo UPI/Card or COD. Demo payment can fail, cancel or succeed; retry uses the same order. Success creates a SIM- transaction ID and paymentMode=demo. COD remains pending. Order history and admin totals reflect actual in-process data until restart.

Admin login is separate. Product add/edit/archive, category/brand/banner/coupon management, customers, order search and valid order status updates all use the same API/store. Cancellation before shipping restores stock. Delivery remains ₹49, or free from ₹499 after discounts. WELCOME10 gives 10% off.

## Checks

Backend: `npm test` runs database-free tests. Frontend: `npm test`; then set an explicit public HTTPS VITE_API_URL and run `npm run build`. See DEPLOYMENT.md for exact PowerShell commands.

Legacy MongoDB models and optional local helpers are retained for local development only; `npm run test:mongodb` runs those optional regressions. No new dependency was added. The existing local database is untouched.

## Sample-data limitations

The catalogue, prices, stock and product photography are illustrative. Source notes remain with assets. Policies require owner review. The art feature remains its original SVG/CSS video fallback. Newsletter signup is the existing browser-local demonstration. Memory data is shared across visitors, is not backed up and resets with the process; sign in/reload after a reset. This client demo does not connect a payment gateway or process real transactions.
