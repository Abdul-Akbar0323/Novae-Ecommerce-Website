# NOVAÉ — integrated ecommerce application

React storefront + Express/TypeScript API + PostgreSQL/Prisma. The supplied 96 products, eight categories, six collections, IDs, descriptions and local product images are retained, including the electronics category image. No sample customers, orders or reviews are imported.

**Verification status:** both TypeScript projects compile; 18 test checks pass (including the parent regression test). Database migration, seeding, integration/concurrency tests and browser checkout could not be verified in the delivery environment. Read `docs/TEST_RESULTS.md` before using the application. This is not a verified production deployment.

For the Add to Cart / Buy Now correction and update instructions, read `docs/CART_CHECKOUT_FIX.md`.

## Start on Windows with Docker Desktop (recommended)

1. Install Docker Desktop with its WSL2 backend, then start Docker Desktop.
2. Extract this ZIP to a normal folder, for example `C:\Projects\novae`. Open PowerShell there.
3. Copy the example configuration:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Edit `.env`. Replace `POSTGRES_PASSWORD` with a long random hexadecimal value. It is used in a URL, so avoid punctuation unless you correctly encode it. Keep `.env` private.
5. Start:
   ```powershell
   docker compose up --build
   ```
   First startup installs dependencies, applies migrations and imports the catalogue. Wait for `NOVAÉ API listening on 3001`.
6. Open http://localhost:3000 (or http://localhost:8080). Development emails appear at http://localhost:8025.
7. Stop with Ctrl+C, then `docker compose down`. Data survives in named volumes. **Do not use `down -v` unless you intend to erase the database and uploads.**

## Create the administrator

There is no default admin account or public password. In another PowerShell window, enter credentials interactively:

```powershell
$env:ADMIN_EMAIL = Read-Host 'Administrator email'
$secret = Read-Host 'Administrator password (12+ characters)' -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
docker compose exec -e ADMIN_EMAIL -e ADMIN_PASSWORD app npm run admin
Remove-Item Env:ADMIN_PASSWORD
Remove-Item Env:ADMIN_EMAIL
```

Sign in at `/account`, then open `/admin`. The bootstrap refuses to overwrite an existing account. Do not put administrator passwords in source files, shell command arguments, or screenshots.

## Admin workspace

The admin route is available only to signed-in users whose database role is `ADMIN`; API authorization is enforced server-side. The dashboard manages live catalogue products and images, categories, collections, coupons, inventory movements, order status and tracking, COD refunds, review moderation, contact messages, and audit history. Its **content** section edits homepage slides, featured images, homepage copy, header/footer text, About, FAQ, Offers, Contact, and page headings/empty states for the shop, product, cart, checkout, account, wishlist, and order views. Uploaded images can be replaced or removed from published content. These updates are stored in PostgreSQL and rendered on the public storefront. Product removal is an archive operation so existing order and inventory history is retained. Product edits preserve stock for matching variants and disable removed options rather than deleting historical variants.

## Place and inspect a test order

- Choose a product, a valid color/size and quantity. Stock is shown for the selected variant.
- Add it to the cart and open checkout. Enter a complete address and phone number.
- Select shipping, choose cash on delivery, optionally enter a valid coupon created by an administrator.
- Continue to review. The server validates the cart and calculates the authoritative PKR total.
- Place the order. It is saved as **unpaid**, with immutable item and address snapshots. Refreshing the confirmation URL reloads the saved record.
- Guest order access is limited to the original secure browser session (30-day expiry). Sign in from that browser to attach its guest orders to the account. Email/number knowledge alone never grants access.
- Sign in as administrator and open Orders. Confirm → ship → deliver. Record COD collection only after funds are actually received.
- Cancellation is allowed before shipment and restores stock exactly once. Refunds are separately recorded through requested → pending → completed/failed states. Completion is a manual attestation of an actual cash refund with a receipt reference, not an online provider simulation.

## Without Docker

Install Node.js 22 LTS and PostgreSQL 16. Create an empty database and application role using pgAdmin or `psql`. Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` with your database credentials. Keep `APP_ORIGIN=http://localhost:5173` for Vite development.

In PowerShell terminal 1:
```powershell
cd backend
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run build
npm start
```
In terminal 2:
```powershell
cd frontend
npm ci
npm run dev
```
Open http://localhost:5173. Vite proxies `/api` to port 3001. To preview a built same-origin installation, run `npm run build` in frontend, set backend `APP_ORIGIN=http://localhost:3001`, and open port 3001. No frontend API secret is needed.

Install/run Mailpit locally on SMTP 1025/UI 8025, or configure SMTP in backend `.env`. Email delivery is queued and retried; an unavailable SMTP server does not undo an order. Administrator password recovery is available from the Forgot Password link at `/admin` and uses this configured email delivery. For non-Docker administrator creation, set the same environment variables shown above and run `npm run admin` from backend.

## Tests

```powershell
cd backend
npm test
```
This runs focused tests and explicitly skips the database suite by default. To run the integration suite, use a **disposable seeded database**, set `DATABASE_URL`, then:
```powershell
$env:NODE_ENV = 'test'
$env:RUN_DB_TESTS = '1'
npm run db:migrate
npm run db:seed
npm test
Remove-Item Env:RUN_DB_TESTS
```
The database suite creates synthetic accounts, carts, orders and inventory adjustments. Never run it against real customer data. `.github/workflows/test.yml` provisions PostgreSQL and runs it in CI. That workflow is supplied, not a claim that CI has run.

## Where things live

- `frontend/src/lib/api.ts`: API requests, CSRF/session coordination and shared order types.
- `frontend/src/context`: API-backed cart and wishlist plus persisted storefront content.
- `frontend/src/pages`: integrated checkout, account, persisted order details and protected admin UI.
- `backend/src/app.ts`: shared HTTP/session middleware; `backend/src/modules/`: accounts, catalogue, cart, orders, support and administration routes.
- `backend/src/core.ts`: security helpers, transactions, projections and checkout calculations.
- `backend/src/server.ts`: web server and retrying email outbox worker.
- `backend/src/catalogue.json`, `seed.ts`: original catalogue import; repeat runs leave existing records alone.
- `backend/prisma`: relational schema and versioned SQL migration, including CHECK constraints.
- `docs`: API reference, architecture/ER diagram, operations, assumptions and actual verification report.

## Important business defaults

Product and order prices use PKR minor units. Standard delivery costs PKR 300, with free standard delivery at the configured threshold after discounts. Express delivery is not offered. The store does not calculate or add tax.

The catalogue's product stock is divided evenly across color × size variants, with the remainder allocated in catalogue order. Some variants can have zero stock. This is a seed-only assumption, not measured SKU inventory. Verify it before accepting real orders. Re-seeding never replenishes sold stock or overwrites admin edits.

Online payment providers remain disabled because merchant country, supported settlement currency and credentials were not supplied. No raw card input, fake payment success, webhook or online refund processing is provided. Guest wishlists require sign-in; existing browser wishlists are not automatically imported. Existing local carts are imported once by identifiers, with prices reloaded from the database; an invalid legacy line leaves the legacy data intact and shows an error.

Product, category, collection, and site-content changes require the latest Prisma migrations to be applied (`npm run db:migrate` from `backend`; Docker startup applies them automatically). See `docs/OPERATIONS.md` for remaining deployment requirements.
