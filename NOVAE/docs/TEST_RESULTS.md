# Cart and checkout correction — 19 October 2026

Latest update: both production builds pass. `npm test` reports **18 passed, 0 failed, 1 skipped** (the count includes a parent test). The added regression coverage uses controlled API responses and async helpers: it does not prove live PostgreSQL/browser checkout.

Fixed confirmed code defects:
- Buy Now previously only added to cart; it now awaits a successful server save before navigating to checkout.
- The header drawer contained a placeholder; it now renders saved lines, quantity controls, subtotal, View Cart and Proceed to Checkout.
- Catalogue bootstrap now shares session initialization with cart calls, preventing parallel initial anonymous requests from overwriting cookies.
- Explicit pre-route CSRF rejection refreshes the token once. Network failures and generic authorization errors are never blindly replayed.
- Reads and writes are serialized; busy state remains active until all queued operations finish.
- Checkout errors are shown instead of being misrepresented as an empty cart. Phone is visibly required, matching backend validation.
- Checkout UUID generation works on HTTP LAN addresses without crypto.randomUUID.

Regression tests prove navigation waits for success, failures do not navigate, queue order/busy state survive failures, bootstrap is deduplicated, CSRF refresh is scoped, and uncertain network failures are not replayed. Optional Playwright tests now cover the real cart drawer and Buy Now paths, but have not been executed here.

See `CART_CHECKOUT_FIX.md` for updating and restarting your local application. The original environment limitations below still apply.

---

# Actual verification report — 19 October 2026

This report distinguishes executed checks from supplied but unverified tests. No production-readiness claim is made.

| Check | Actual result |
|---|---|
| Archive inspection and extraction | Passed; 96 products, 8 categories, 6 collections |
| Local product image references | Passed; zero missing referenced product images; electronics category image retained |
| Prisma 6.19 client generation | Passed |
| Initial SQL generation from relational schema | Passed; includes foreign keys, indexes and added CHECK constraints |
| Backend TypeScript build | Passed |
| Frontend TypeScript + Vite production build | Passed; 1,682 modules; output JS about 411 kB / 122 kB gzip |
| Focused backend tests | 8 passed, 0 failed |
| Default database integration suite | Explicitly skipped without RUN_DB_TESTS=1 |
| Explicit RUN_DB_TESTS=1 execution | Failed at setup: Prisma could not reach PostgreSQL at 127.0.0.1:5432; scenario assertions were not reached |
| Prisma migration deployment | Attempted; failed because there is no database runtime available |
| Seed execution against database | Not verified; blocked by absent PostgreSQL |
| Docker Compose startup | Not run; Docker is unavailable in this environment |
| Live browser/end-to-end checkout | Not run; supported browser QA integration unavailable |
| SMTP delivery | Not run; mail runtime unavailable |
| Online payment/webhooks | Not implemented; methods disabled pending merchant/provider configuration |

## Eight executed focused tests

1. Password hashes use unique salts and verify only the correct password.
2. Browser-submitted prices, totals, user IDs and payment status are rejected.
3. Delivery and contact details are validated.
4. Quote calculations use integer cents and the specified rounding rule.
5. Insufficient inventory rejects a quote.
6. Coupon rounding produces expected totals without adding tax.
7. Invalid, expired and exhausted coupons reject a quote.
8. Unsupported countries reject checkout.

These tests use controlled checkout fixtures, not a live PostgreSQL database. They do not establish transaction/concurrency correctness.

## Supplied database integration suite (not passed)

`backend/tests/integration.test.ts` covers guest cart persistence, variant validation, registration, session rotation, guest cart merge, protected account access, price tampering, disabled card payments, COD persistence, duplicate submissions, conflicting idempotency payloads, confirmation reload, account order history, order/address ownership, unauthorized administration, cancellation restoring stock once, concurrent final-unit purchases and failed checkout preserving the losing cart. It creates synthetic data and is intended only for a disposable seeded database. The CI workflow provisions PostgreSQL and executes this suite; CI has not run here.

## Browser suite and manual acceptance

`frontend/tests/checkout.spec.ts` supplies a Playwright guest COD flow with confirmation reload and cross-session access denial. It has not been executed. To run on a machine with the store running, from frontend install the optional runner `npm install --no-save @playwright/test@1.56.1`, then `npx playwright install chromium` and `npx playwright test tests/checkout.spec.ts`. Set STORE_URL if not using port 8080. Use a disposable database with seeded stock.

Also verify manually:

- Desktop/mobile home, shop, collections, search, product options and image gallery.
- Cart editing and refresh, invalid quantity, exhausted stock, server errors and retry.
- Registration, verification email, logout/login, reset email and single-use expiry.
- Saved-address selection, profile changes and persisted wishlist.
- Checkout review, coupons, unavailable online methods and lost-response recovery.
- Orders in the admin dashboard, permitted status changes, tracking, cash collection and cancellation.
- Partial/full cash refunds and receipt reference; never report a cash return before it happened.
- Image uploads, SKU inventory movements, category/collection/product updates, contact messages and review moderation.

## Environment limitations

The environment had neither PostgreSQL nor Docker. Installing PostgreSQL was denied by its process sandbox. An attempted temporary PGlite socket runtime download did not complete under the restricted network, so it was not used. PGlite would not by itself be proof of multi-connection PostgreSQL concurrency semantics anyway. Native PostgreSQL verification remains a release gate.
