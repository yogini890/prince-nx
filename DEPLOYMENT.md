# Deploy PRINCE NX on Render + MongoDB Atlas

This prepares the existing React/Vite frontend as a Render Static Site and Express backend as a Render Free Web Service. MongoDB Atlas stores all durable application data. No payment gateway is connected: UPI/Card outcomes remain simulated and COD remains pending.

## Repository layout and prerequisites

The application has its own Git repository at `Stationay/prince-nx`, containing `render.yaml`, `frontend/` and `backend/`. Run all repository-root commands in that **prince-nx** directory. The enclosing Stationay workspace also has a Git repository; do not add prince-nx to that outer repository as an embedded Git link. Push the existing application repository itself. The Blueprint rootDir values are `frontend` and `backend`.

You need GitHub and Render accounts, a MongoDB Atlas project/cluster/database user, Node.js 22, and permission to connect Render to the chosen GitHub repository. No account credentials are supplied in this repository. This change prepares deployment; it does not create accounts, push code, migrate your database or launch hosted services.

## 1. Create the Atlas demo database

1. In Atlas, create a Free cluster if your account/region offers it. Choose a region near the Render backend. Use a dedicated `prince-nx` demo database, separate from unrelated data.
2. Under Database Access, create a database user with `readWrite` access to that database. Save its password privately. This is a database user, not your Atlas account login.
3. Under Network Access, temporarily allow your current public IP for migration/seeding. Later add **all** outbound CIDR ranges from the Render backend's **Connect → Outbound** tab. Use those ranges instead of opening Atlas to every address. If the initial backend deployment fails before these ranges are added, add them and redeploy.
4. From Connect → Drivers, copy the Node.js connection string. Include the database name and URL-encode reserved characters in its username/password:

   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/prince-nx?retryWrites=true&w=majority`

   Keep this full URI private. Atlas TLS is enabled by the SRV connection. Do not disable certificate verification.

## 2. Preserve the current database (recommended if it has edits or orders)

Seeding recreates missing sample products; it cannot transfer existing IDs, owner edits, users, carts, passwords or orders. To retain those, migrate the existing database **before** running the seed.

Install the official MongoDB Database Tools. Keep the local MongoDB service or `npm run demo:db` running while exporting. For an empty Atlas target, in PowerShell:

```powershell
# From the repository root. Enter URIs through masked prompts, not command history.
$sourceUri = Read-Host 'Existing MongoDB URI, including database name' -MaskInput
$atlasUri = Read-Host 'Atlas URI, including the same database name' -MaskInput
New-Item -ItemType Directory -Force .\backups | Out-Null
mongodump --uri="$sourceUri" --archive=".\backups\prince-nx.archive.gz" --gzip
if ($LASTEXITCODE -ne 0) { throw 'Export failed; do not continue' }
mongorestore --uri="$atlasUri" --archive=".\backups\prince-nx.archive.gz" --gzip --nsInclude="prince-nx.*" --stopOnError
if ($LASTEXITCODE -ne 0) { throw 'Restore failed; inspect errors before continuing' }
Remove-Variable sourceUri,atlasUri
```

`Read-Host -MaskInput` requires PowerShell 7.1+. On Windows PowerShell 5.1, use a private local configuration file/credential-aware DB tool instead of putting a URI in shell history. The Database Tools still receive the URI as a process argument; use a trusted local computer and close the session afterwards.

The archive contains private account/order data and stays ignored by Git. Use the actual source database name in `--nsInclude` if it differs. If the target database name differs, add matching `--nsFrom="SOURCE.*" --nsTo="TARGET.*"` rules. Do not add `--drop`. Restore into an empty target: if Atlas already contains records, back it up and review conflicts instead of restoring blindly. `--stopOnError` stops at a duplicate/conflict; it does not roll back prior inserts. BSON restore preserves ObjectIds, references, password hashes, prices and image URLs. No local database files should be copied into Render.

Known local credentials remain valid if you migrate their user records. Before exposing the migrated database through the hosted API, replace the known local demo credentials through your trusted database administration workflow. Creating another admin/customer account does not invalidate the original known credentials. The seed never changes an existing account's password or role.

## 3. Prepare indexes, seed and verify Atlas from your computer

From the repository root:

```powershell
cd backend
npm ci
# Process-level variables override .env. Values apply only to this terminal session.
$env:MONGODB_URI = Read-Host 'Atlas URI' -MaskInput
$env:NODE_ENV = 'production'
npm run db:prepare
if ($LASTEXITCODE -ne 0) { throw 'Index setup failed' }
```

Index setup is idempotent and creates declared indexes without dropping any. If it reports duplicate user emails or checkout keys, resolve the conflicting source data deliberately before continuing.

To seed missing sample records (also safe after a migration):

```powershell
$env:ALLOW_DEMO_SEED = 'true'
$env:DEMO_ADMIN_EMAIL = Read-Host 'Private demo admin email'
$env:DEMO_ADMIN_PASSWORD = Read-Host 'Private demo admin password (12-72 characters)' -MaskInput
$env:DEMO_CUSTOMER_EMAIL = Read-Host 'Demo customer email'
$env:DEMO_CUSTOMER_PASSWORD = Read-Host 'Demo customer password (12-72 characters)' -MaskInput
npm run seed
if ($LASTEXITCODE -ne 0) { throw 'Seed failed; inspect configuration/data conflicts' }
$env:ALLOW_DEMO_SEED = 'false'
node scripts/check-assets.js --database --remote
Remove-Item Env:MONGODB_URI,Env:DEMO_ADMIN_EMAIL,Env:DEMO_ADMIN_PASSWORD,Env:DEMO_CUSTOMER_EMAIL,Env:DEMO_CUSTOMER_PASSWORD
Remove-Item Env:ALLOW_DEMO_SEED,Env:NODE_ENV
```

Use distinct admin/customer email addresses. Existing account credentials and roles remain unchanged; the supplied password is used only for an account that does not already exist. The original known local password is refused for production seeding. The seed inserts missing products by name/category and settings by kind/name, including the existing 30-product catalogue and WELCOME10 coupon. It preserves existing IDs, edited prices, stock, archived state, image references, settings, accounts and orders. Run it serially, not concurrently. Duplicate matching products already in your database are left untouched for owner review. No seed command runs during build/start or every deploy.

If you only want a fresh sample catalogue and have no data to migrate, skip step 2 and seed the empty Atlas database here. For the local-only demo helpers, use NODE_ENV=development and ALLOW_DEMO_SEED=true. These helpers are never used on Render.

`node scripts/check-assets.js --database --remote` is a local deployment check; it needs both frontend/public and backend in the checkout. It verifies preserved database image references against local assets and fetches external HTTPS images. Fix any unavailable owner-provided images before sharing the site. Do not rewrite valid existing URLs just to match the seed.

## 4. Put the project on GitHub

From the existing application Git root (`Stationay/prince-nx`):

```powershell
git status --short
git add .gitignore render.yaml DEPLOYMENT.md README.md backend frontend
git diff --cached --name-only
# Confirm .env, .demo-mongo, node_modules, dist and backups are absent.
git commit -m "Prepare Prince NX client demo for Render"
```

Create an empty GitHub repository. Add its real URL and push your current branch:

```powershell
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git branch --show-current
git push -u origin HEAD
```

If origin already exists, inspect `git remote -v` and use that repository instead of adding another remote. Do not force-push. Both package-lock.json files, public images, SVGs, source CSS and .env.example files belong in Git. Both node_modules directories, actual .env variants, dumps, credentials and build output are ignored. Historical secrets already committed elsewhere require separate removal/rotation; .gitignore is not a history scrubber.

## 5. Deploy the Render Blueprint

1. Open Render → New → Blueprint. Connect the GitHub repository and branch. Use the repository-root `render.yaml` Blueprint path.
2. Review the two services. The backend is `prince-nx-api` with **Free** compute; the frontend is `prince-nx-web` with **Static** runtime. Names must be unique to your workspace; rename in YAML if needed. There is no paid database, disk, worker, cron or pre-deploy command.
3. Render asks for variables marked `sync: false`. Supply MONGODB_URI, CLIENT_ORIGIN and VITE_API_URL using your actual intended service URLs. The examples below are illustrative; Render may assign different hostnames. If the final URLs are not known yet, use your intended public HTTPS URLs for the first sync, then correct them immediately in the two services' Environment tabs once Render displays the assigned URLs. Deployment may need one corrective redeploy. No placeholder hostname is guaranteed to belong to you.
4. The Blueprint generates JWT_SECRET once. Retain it across redeploys. Changing it signs out existing sessions. Do not copy the secret into the frontend.
5. Add the backend's outbound ranges to Atlas as described in step 1. Retry the backend deployment if its first database connection failed.
6. Confirm backend `https://ACTUAL-API.onrender.com/api/health` returns HTTP 200 and `{"status":"ok","database":"connected"}`.
7. Set backend CLIENT_ORIGIN to the **actual frontend origin**, e.g. `https://ACTUAL-WEB.onrender.com`. No path or trailing slash. Set frontend VITE_API_URL to the **actual backend API base**, e.g. `https://ACTUAL-API.onrender.com/api`. Save/deploy the backend and **rebuild** the frontend after URL changes. Vite embeds these values at build time.
8. Once both are live, follow the smoke test below. Repeat CLIENT_ORIGIN/VITE_API_URL changes if you add a custom domain. Do not enable wildcard CORS for preview deployments; explicitly list permitted origins.

A deterministic alternative, if you prefer not to supply tentative URLs, is to create the Free backend manually first with the backend settings below and the frontend origin you intend to use. Obtain its URL, create the static frontend with the actual VITE_API_URL, then replace CLIENT_ORIGIN with the assigned frontend URL and redeploy the backend. The YAML remains the equivalent reviewed configuration.

### Commands and directories

Backend root: `backend`. Build: `npm ci --omit=dev`. Start: `npm start`. Health path: `/api/health`. Node 22. Render supplies PORT; the app listens on `0.0.0.0`.

Frontend root: `frontend`. Build: `npm ci --include=dev && npm run build`. Publish: `dist`. No start command. Rewrite `/*` to `/index.html` with action **Rewrite** (not Redirect). Existing images/static files are served normally. Direct navigation and refresh on `/shop`, `/product/:id`, `/wishlist`, `/cart`, `/checkout`, `/login`, `/register`, `/account`, `/orders/:id` and `/info/about` all use React Router.

### Required environment variables

Backend:

- `NODE_ENV=production` (Blueprint).
- `MONGODB_URI`: private Atlas connection URI with database name (required input).
- `JWT_SECRET`: private random string, at least 32 characters (Blueprint generated).
- `CLIENT_ORIGIN`: exact public frontend HTTPS origin; optional additional permitted origins separated by commas. No wildcard, slash suffix or localhost origin in production.
- `PORT`: supplied by Render; do not pin it to a local port.
- `ALLOW_DEMO_SEED=false` (Blueprint); only set true for a deliberate seed command, never for regular runtime.

Frontend build:

- `VITE_API_URL=https://ACTUAL-API.onrender.com/api` (required input). Missing/invalid/local production values deliberately fail the build.
- `VITE_DEMO_MODE=false` (Blueprint). Mock catalogue fallback is development-only; deployed shopping uses the real REST API.
- `NODE_VERSION=22` (both services; Blueprint). Package engines and .node-version also select Node 22.

One-time production seed only: `ALLOW_DEMO_SEED=true`, `NODE_ENV=production`, `MONGODB_URI`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`, `DEMO_CUSTOMER_EMAIL`, `DEMO_CUSTOMER_PASSWORD`. JWT_SECRET and CLIENT_ORIGIN are not needed for the seed command. Never set MONGODB_URI, JWT_SECRET or account passwords as VITE_* variables: Vite variables are public browser configuration.

## 6. Local production verification

```powershell
cd frontend
npm ci
npm test
$env:VITE_API_URL = 'https://ACTUAL-API.onrender.com/api'
$env:VITE_DEMO_MODE = 'false'
npm run build
Remove-Item Env:VITE_API_URL,Env:VITE_DEMO_MODE
cd ..\backend
npm ci
npm test
npm run check:assets
```

Backend tests use an isolated real MongoDB process; the first test run may download an official MongoDB binary. They do not connect to Atlas or modify your existing database. Tests cover login/roles, product APIs, pagination, cart totals/persistence, checkout idempotency, demo payment failure/cancel/retry/success, COD, admin transitions, catalogue collections, health/CORS and production seed preservation.

For local Vite development, leave VITE_API_URL empty to proxy `/api` to the local backend on port 5000, or set an explicit local URL in your private frontend .env. Production builds have no localhost API fallback. Set a random JWT_SECRET in backend .env before local startup and enable ALLOW_DEMO_SEED only when using local seed/demo helpers.

## 7. Hosted smoke test

1. Wake the backend health URL before the client presentation; wait for database-connected status. Open the frontend in a fresh browser session.
2. Check logo, promotional photographs, category photos, product gallery and both animation types. The art section is the existing SVG/CSS video fallback; no video file or player dependency is missing.
3. Refresh a category page, product detail, account and information URL directly. Each must load the SPA, not Render's 404 page.
4. Sign in using the private demo customer account. Save a wishlist item, add a variant/quantity, change cart quantity and verify totals.
5. Checkout with fictitious details. Demo UPI/Card must show the no-money notice. Simulate failure, cancellation and successful retry against the same order. Confirm a SIM- transaction ID and paymentMode=demo in order history. COD must remain payment pending.
6. Reload the page, then redeploy/restart the backend and verify the order still exists in Atlas. This proves persistence outside Render's ephemeral filesystem.
7. Sign into the separate admin area and verify live counts, order search and valid status updates. Do not publish admin credentials in the repository or public demo copy.
8. Verify the frontend is the only allowed browser origin and review both service logs for database/CORS errors.

## Limits and remaining external setup

- No usable GitHub remote, Atlas credentials or real Render URLs were provided during preparation. The frontend had an empty nested Git repository with a placeholder remote; its metadata was preserved in the ignored .deployment-git-backups/frontend.git directory so the application repository can include both services. The code is prepared, but pushing, Atlas migration/seeding, service creation and hosted smoke tests require those account-specific values and have not been performed.
- Free Render web services sleep after inactivity and can take about a minute to wake; cold-start HTML/503 responses may temporarily show the existing API error state. They have ephemeral filesystems and no shell, one-off jobs or pre-deploy commands. Seed Atlas locally, and never run mongodb-memory-server or store orders/uploads on the Render filesystem. Free-tier availability and usage quotas depend on your current account.
- All existing photos and colours are preserved. Public demo photos are illustrative; source/rights notes remain under frontend/public/promo and tools. Review those rights notes and sample owner-review policies before broader public commercial use.
- This is a client demo: checkout remains simulated, with the existing conditional stock writes and in-process checkout lock. Multi-document inventory/order updates are not crash-atomic; they are not a production payment/inventory system. No new real gateway or money collection was introduced.

References: [Render Blueprint specification](https://render.com/docs/blueprint-spec), [Render static SPA rewrites](https://render.com/docs/redirects-rewrites), [Render Free limits](https://render.com/docs/free), [Render outbound addresses](https://render.com/docs/outbound-ip-addresses), [Atlas Network Access](https://www.mongodb.com/docs/atlas/security/ip-access-list/), [MongoDB restore](https://www.mongodb.com/docs/database-tools/mongorestore/).


## Preparation verification (2026-12-03)

- Render Blueprint passed Render's official JSON Schema.
- Frontend production build passed with an explicit HTTPS deployment API base; the exact assigned backend URL is still required before deployment.
- Frontend API configuration test and nine backend tests passed, including a child process running the actual production entrypoint on an environment-selected port.
- All 67 raster images decoded successfully. All 70 files under frontend/public were copied unchanged into dist. Thirty seed products and the existing local database's thirty products have valid local image references.
- Application Git candidate audit passed for 141 files. It excludes actual environment files, local database files, dependencies, output and the preserved nested-Git backup while retaining all public assets and both .env.example files. The backend also imported successfully after a clean production-only npm ci installation in a temporary directory.
- Atlas connectivity and the hosted Render SPA/deep links cannot be certified until the real account-specific environment values and services exist. Use the hosted smoke test above after deployment.

