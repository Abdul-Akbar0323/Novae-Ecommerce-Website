# Deployment, backup and remaining verification

## Before accepting real orders

1. Run the migration, seed twice, integration tests and browser acceptance checklist on PostgreSQL 16. Validate both Docker and native setup. They were not verified in the delivery environment.
2. Confirm merchant jurisdiction, PKR pricing, actual SKU stock, shipping destinations, the PKR 300 standard delivery charge and returns policy. The store does not calculate or add tax; verify applicable tax obligations separately.
3. Configure a TLS reverse proxy; set `NODE_ENV=production` and exact HTTPS `APP_ORIGIN`. Production uses `__Host-novae` Secure/HttpOnly/SameSite=Lax cookies. Never serve production authentication over HTTP.
4. Replace development Mailpit with real SMTP, verified sender identity and delivery monitoring. The provided worker retries up to 10 times with exponential backoff; inspect unsent EmailJob rows and alert on exhaustion. Use one app/worker replica until you add durable multi-worker claiming. Delivery is at-least-once, so rare duplicate emails are possible after crashes.
5. Use a restricted PostgreSQL runtime role and a separate migration role, secure DB connectivity, encrypted storage, managed secrets, offsite backups and a tested restore. Keep database and Mailpit ports private.
6. Review dependency advisories and pinned container versions. Pinned versions and successful compilation are not a security audit.
7. Verify reverse-proxy IP handling before enabling trusted proxies. Current default does not trust spoofable client headers; behind a proxy rate limits may be shared across users. For multiple app replicas, add a shared rate-limit store.
8. Add monitoring for 5xx errors, latency, stale unpaid orders, stock adjustments, payment reconciliation, queue failure, disk/database usage and backup failure. `/health` and `/ready` provide basic probes.
9. Define retention/deletion jobs for expired sessions/tokens, old email jobs, contacts and inactive newsletter subscriptions, and a privacy/data-request process. Current expiry is enforced on access; automatic archival/retention is not configured.
10. Perform accessibility, responsive, browser, performance and independent security testing. Do not call this production-ready until those gates pass.

## Online payments

All online methods are disabled in UI and rejected by the server. Needed inputs: merchant country, legal merchant account, supported currencies/settlement, provider choice and credentials. Hosted payment session creation, signed webhooks, event amount/currency verification, duplicate/out-of-order event handling, stock reservation TTL/release, late success reconciliation and provider-confirmed refunds still require implementation once a provider is selected. Reserved payment-event and refund models do not imply those integrations exist.

## Images

Local catalogue images are included. Admin uploads go to a persistent `uploads` volume and use generated filenames with supported format signatures and a 5 MB body cap. SVG/HTML is rejected. This implementation does not decode/re-encode images, scan malware, remove EXIF or resize huge images; add those operational controls before exposing uploads to a broader staff group. External HTTPS product images are accepted as metadata but the current CSP only permits the bundled local paths and images.unsplash.com: extend the image allowlist for trusted production hosts. Do not accept arbitrary untrusted hosts without review.

## Database backup and restore

Use PostgreSQL tools compatible with your server. From the project folder:

```sh
docker compose exec -T db pg_dump -U novae -d novae -Fc -f /tmp/novae.dump
docker compose cp db:/tmp/novae.dump ./novae-backup.dump
```

This uses a binary custom-format dump without PowerShell redirection corruption. The backup contains customer data: encrypt it, restrict access and never put it in source control or delivery ZIPs. Store uploads separately as well. Set a scheduled backup frequency appropriate to expected order volume.

Restore into a **separate empty verification database** first:

```sh
docker compose exec db createdb -U novae novae_restore
docker compose cp ./novae-backup.dump db:/tmp/restore.dump
docker compose exec db pg_restore -U novae -d novae_restore --no-owner /tmp/restore.dump
```

Verify record counts, order totals, relations, inventory and application access against the restored database. Do not overwrite the live database without an agreed maintenance and rollback plan. For uploads, back up the named volume using your container platform's volume snapshot/backup facility; test restoration with image access checks.

## Deploying changes

Back up first. Run Prisma migrations as a controlled release step; avoid several replicas migrating simultaneously. Build both projects with `npm ci` and `npm run build`. The backend serves the built frontend on the same origin. Keep `DATABASE_URL`, SMTP passwords and administrator bootstrap credentials only on the server. Do not set sensitive Vite-prefixed variables. Deploy application and migration changes compatibly; rollback the app only when the schema remains compatible.

## Known scope and UX limits

- Admin product metadata uses a validated JSON editor; dedicated staff-friendly fields are a subsequent UI improvement.
- Admin lists are capped at 100–200 rows; search exists for orders/customers, but deep pagination/export is not included.
- Bootstrap catalogue cache updates on full reload. Cart/checkout prices are always refreshed from the server. Price changes invalidate the reviewed quote.
- Guest wishlists are not persisted; sign-in is required. The former local wishlist is not migrated.
- Existing local-cart import is all-or-nothing and once per server cart. Invalid entries leave the original local-storage data intact and show an error; manually re-add valid items if needed.
- Single flat shipping configuration, no tax calculation, carrier API, multi-currency conversion, automated returns workflow or customer cancellation UI.
- Cash collection/refund completion relies on authorized staff recording real-world receipt/return of cash. No banking or provider reconciliation is implied.
- No live deployment was performed. The ZIP is the requested local source delivery.
