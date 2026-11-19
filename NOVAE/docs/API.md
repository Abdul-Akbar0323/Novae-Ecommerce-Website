# REST API

Base: `/api/v1`. Same-origin cookies; JSON requests/responses except raw image upload. Money is integer PKR minor units in quotes, orders and admin writes (100 minor units = PKR 1). Product `price` is a display-only PKR amount for compatibility with the supplied frontend. The server always uses its own integer `Product.price`.

First call `GET /session`. Retain the HttpOnly cookie and send returned `csrf` as `X-CSRF-Token` on mutations. Login/register rotate the cookie; fetch `/session` again. A browser Origin, when supplied, must equal `APP_ORIGIN`. Errors use `{ "error": "Explanation", "requestId": "..." }`; validation errors are 400, auth 401/403, unavailable resources 404, conflicts 409, throttling 429. Cookies must be retained for guest checkout and confirmation.

## Customer routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/session`, `/config` | Session/CSRF and public business settings |
| POST | `/auth/register` | `{name,email,password,rememberMe?}`; password 12–128 chars |
| POST | `/auth/login` | `{email,password,rememberMe?}`; remember-me enables a 30-day persistent session |
| POST | `/auth/logout` | Invalidate session |
| POST | `/auth/reset-request` | `{email}`; generic response, queued email |
| POST | `/auth/verify-request` | Signed-in verification email |
| POST | `/auth/token` | `{token,kind:"verify"}` or `{token,kind:"reset",password}` |
| PATCH | `/account` | `{name,preferences?:{marketing:boolean}}` |
| POST | `/account/password` | `{currentPassword,newPassword}`; verifies the current password and invalidates other sessions |
| GET/POST | `/addresses` | List/create owned saved addresses |
| PUT/DELETE | `/addresses/:id` | Update/delete owned address |
| GET | `/catalogue` | Compatibility bootstrap: active products, categories, collections, approved reviews |
| GET | `/products?q=&category=&collection=&filter=&sort=&page=&limit=` | Search/filter, default 24 items, maximum 100 |
| GET | `/products/:slug` | Product detail with valid variant IDs/options/stock |
| GET | `/cart` | Server-priced cart with availability |
| POST/PUT | `/cart/items` | Add/set `{productId,color,size,quantity}` |
| DELETE | `/cart/items/:id` | Remove owned cart line |
| POST | `/cart/import` | One-time array of identifier-based legacy lines |
| GET | `/wishlist` | Signed-in persisted wishlist |
| PUT/DELETE | `/wishlist/:productId` | Add/remove owned wishlist item |
| POST | `/checkout/quote` | Validate and calculate checkout |
| POST | `/orders` | Persist COD order; UUID `Idempotency-Key` header required |
| GET | `/orders` | Signed-in order history |
| GET | `/orders/:id` | Owned account or scoped browser-session order |
| GET | `/orders/by-key/:key` | Recover owned order after a lost response |
| POST | `/reviews` | `{productId,rating,title,content}`; signed in, moderation required |
| POST | `/contact` | `{name,email,subject,message,website?:""}` |
| POST | `/newsletter` | `{email,website?:""}` |

Administrator password recovery is separate from customer account recovery:

| Method | Path | Purpose |
|---|---|---|
| POST | `/admin/auth/reset-request` | `{email}`; only queues email for an administrator and always returns the same generic response |
| POST | `/admin/auth/reset` | `{token,password}`; consumes a one-hour, one-time administrator reset token and signs out existing sessions |

Reset messages are delivered through the configured SMTP-backed email outbox. The token table stores only a hash of the one-time token.

`filter`: `new`, `bestsellers`, `featured`, `sale`. `sort`: `name`, `price-asc`, `price-desc`, `newest`.

Address shape:
```json
{"fullName":"Test Customer","email":"test@example.com","phone":"1234567890","address":"123 Test Street","city":"Test City","province":"Test State","postalCode":"12345","country":"United States"}
```

Quote request (replace address with the full shape above):
```json
{"address":{"fullName":"Test Customer","email":"test@example.com","phone":"1234567890","address":"123 Test Street","city":"Test City","province":"Test State","postalCode":"12345","country":"United States"},"shippingMethod":"standard","paymentMethod":"cod","coupon":""}
```
Example quote for merchandise worth PKR 59.97:
```json
{"subtotal":5997,"discount":0,"shipping":30000,"total":35997,"currency":"PKR","items":[{"variantId":"1-0","quantity":3,"unitPrice":1999}],"fingerprint":"<server-generated SHA-256>"}
```

Order request: same quote input plus `quoteFingerprint` from the server. Tax is not calculated or charged. Send a new random UUID in `Idempotency-Key` for a new purchase. Reuse exactly the same key and payload after a transport failure. Do not invent a new key until the earlier result is resolved. Different payload with an existing key returns 409. Fingerprints incorporate cart variants, quantities, prices, shipping and discount. A stale fingerprint returns 409; request a fresh quote and review it.

Response: persisted order with ID, order number, integer totals, `paymentStatus:"unpaid"`, `paymentMethod:"cod"`, immutable items/address, fulfillment state, tracking and history. Internal session/idempotency fields are stripped.

## Administrator routes

All `/admin/*` routes enforce `ADMIN` on the server; frontend visibility is not authorization.

| Method | Path | Body / behavior |
|---|---|---|
| GET | `/admin/dashboard` | Counts and collected revenue |
| GET | `/admin/orders?q=&status=` | Latest 100 matching orders with snapshots/history |
| PATCH | `/admin/orders/:id` | `{status?,tracking?,collectPayment?}` |
| POST | `/admin/orders/:id/refunds` | `{amount}` in cents, paid COD only |
| PATCH | `/admin/refunds/:id` | `{status,reference}`; actual cash refund attestation |
| GET | `/admin/products` | All products, active flags, variants, `priceCents` |
| POST | `/admin/products` | Create a product with its images, category, variants, SKU and starting stock |
| PUT | `/admin/products/:id` | Update a full allowlisted product record; image replacement is atomic |
| DELETE | `/admin/products/:id` | Archive (soft delete), retain order references |
| POST | `/admin/variants` | `{productId,sku,color,size}`; initial stock zero |
| PATCH | `/admin/variants/:id` | `{active}` |
| POST | `/admin/inventory` | `{variantId,delta,reason}`; cannot go negative |
| GET | `/admin/inventory?variantId=` | Last 200 stock movements |
| GET/PUT/DELETE | `/admin/categories`, `/admin/categories/:id` | Category management; deleting a category detaches its products without deleting them |
| GET/PUT/DELETE | `/admin/collections`, `/admin/collections/:id` | Collection management |
| GET/PUT | `/admin/coupons`, `/admin/coupons/:code` | `{percent,minimum,maxUses,expiresAt,active}` |
| GET/PATCH | `/admin/reviews`, `/admin/reviews/:id` | `{approved}` |
| GET/PATCH | `/admin/contacts`, `/admin/contacts/:id` | `{status:"new"|"in-progress"|"closed"}` |
| GET | `/admin/customers?q=` | Limited customer fields, no password hashes |
| GET | `/admin/audit` | Last 200 administrative events |
| POST | `/admin/uploads` | Raw PNG/JPEG/WebP body; declared image Content-Type, max 5 MB |

Product POST/PUT fields: `id,sku,name,slug,category,collection,priceCents,stock,active,description,shortDescription,images,colors,sizes,specifications,whatsIncluded,featured,bestseller,newArrival,badge,originalPrice,discount`. Unknown keys are rejected. Stock is the total quantity across active variants; new stock changes are recorded in inventory movements. Existing variant SKUs are preserved when editing products with color or size options. Historical order snapshots remain unchanged.

Uploads return `{url:"/images/uploads/<random-id>.webp"}`. Raw bodies avoid multipart dependencies. SVG/HTML and unsupported signatures are rejected. Only administrators upload; generated names are used, original filenames are discarded, and responses use `nosniff`.

Health: `GET /health` reports process liveness, `GET /ready` executes a database query.
