# Architecture and data rules

Modular monolith: Express security/session middleware → account, catalogue, cart, order, support and administration route modules → Prisma transactions → PostgreSQL. The existing React/Vite storefront consumes the same-origin REST API. The email outbox worker is separate from the order transaction's delivery attempt, so SMTP failure cannot roll back a purchase.

## Relational model

```mermaid
erDiagram
 User ||--o{ Session : authenticates
 User ||--o{ Token : verifies
 User ||--o{ Address : saves
 User ||--o| Cart : owns
 Session ||--o| Cart : scopes_guest
 Cart ||--o{ CartItem : contains
 CartItem }o--|| Variant : selects
 Category ||--o{ Product : groups
 Product ||--o{ ProductImage : displays
 Product ||--o{ Variant : offers
 Product ||--o{ ProductCollection : joins
 Collection ||--o{ ProductCollection : joins
 Variant ||--o{ StockMovement : records
 User ||--o{ Wishlist : saves
 Product ||--o{ Wishlist : appears
 User ||--o{ Order : places
 Order ||--|{ OrderItem : snapshots
 Product ||--o{ OrderItem : references
 Variant ||--o{ OrderItem : references
 Order ||--o{ OrderHistory : records
 Order ||--o{ PaymentAttempt : tracks
 Order ||--o{ Refund : records
 Coupon ||--o{ Redemption : limits
 Order ||--o| Redemption : applies
 User ||--o{ Review : writes
 Product ||--o{ Review : receives
 User ||--o{ Audit : performs
```

`Contact`, `Newsletter`, `EmailJob` and reserved `PaymentEvent` are independent operational tables. Addresses/preferences and full descriptive metadata use JSON, while identity, relations, prices, inventory, orders and monetary snapshots use explicit columns. The SQL migration adds CHECK constraints not expressible in Prisma schema syntax.

## Purchase safety

- A cart does not reserve stock. Checkout re-reads current database prices, active flags and inventory.
- A serializable transaction validates the quote, conditionally decrements stock (`stock >= requested`), atomically increments coupon use, creates order/snapshots/history/payment attempt, writes stock movements and email job, then removes purchased cart lines.
- Serialization/unique conflicts retry up to four times. A unique order idempotency key and payload hash prevent duplicate purchases. Existing orders are returned only to their owning session/account. The frontend retains the key across transport retries and recovers a saved order by key on checkout reload.
- Orders never use browser totals, discount amounts, customer IDs or payment state. Browser unknown fields are rejected.
- Login rotates session tokens and transfers a guest cart by adding quantities, capped to 99 and current SKU stock. Guest orders from that session are attached to the signed-in account. Guest identifiers are 256-bit random values, stored only in HttpOnly cookies; the database stores token hashes.
- Guest sessions expire after 30 days. No insecure email/order-number lookup is offered. Guest order access cannot be recovered in a different browser without an account.
- PKR minor units are authoritative; percentage discounts use integer rounding. Standard delivery is PKR 300, with the configured free-shipping threshold applied after discounts. Tax is not calculated, and new orders store a zero tax amount for schema compatibility. Existing historical orders retain their recorded totals.
- Coupon uses are lifetime order redemptions. Cancellation does not replenish coupon use. This avoids repeated coupon reuse through cancellation.

## States

Order: placed → confirmed → shipped → delivered. Placed/confirmed may become cancelled. Cancellation restores stock once, in the same transaction as the state transition. Repeating cancellation does not replenish twice. Shipping or delivering does not mark COD paid.

Fulfillment: unfulfilled / shipped / delivered / cancelled. Payment: unpaid / paid / refunded. Admin records actual COD receipt only after delivery. Cash refunds: requested → pending → completed or failed; failed is terminal, and a replacement refund request may be created. Completed refunds require a manual receipt reference and an explicit UI attestation that cash was returned. Refunds do not automatically restock returns. No online payment or refund is simulated.

## Seed and frontend compatibility

All 96 products retain their IDs. The stock total of each product is evenly split among its color/size Cartesian combinations; remainder units go to earlier combinations. Missing option lists become one empty/default option. Catalogue data is seed material only. New catalogue rows are inserted once; re-seeding does not overwrite edits or restock products. Stock movements record the initial allocation.

Original ratings and sample reviews/orders are excluded from live data. Ratings are recomputed from approved reviews. A verified purchase label requires a delivered order belonging to that reviewer and containing that product. New/edited reviews require moderation.

The bootstrap catalogue loads before the original design renders, allowing retained home/category/collection components to use real data without redesign. Search and pagination use database queries. For a much larger catalogue, replace the bootstrap with per-page queries; current retained size is 96 products.

## References consulted

- Prisma 6 transaction isolation and conflict retry: https://www.prisma.io/docs/orm/v6/prisma-client/queries/transactions
- Express security guidance: https://expressjs.com/en/advanced/best-practice-security.html
- PGlite socket runtime limitations (investigated for testing, not included in production architecture): https://pglite.dev/docs/pglite-socket
