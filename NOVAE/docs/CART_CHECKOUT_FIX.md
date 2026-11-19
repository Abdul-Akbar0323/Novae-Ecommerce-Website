# Add to Cart / Buy Now / checkout correction

Use the frontend and backend from this archive together. Updating only the frontend misses the new explicit session-rejection response.

## Update an existing Docker installation

1. Keep a backup of your current source folder and private `.env` configuration.
2. Extract this ZIP. Copy the contents of its `NOVAE` folder over the corresponding files in your existing project folder (the folder containing `compose.yaml`). Do not delete your `.env`.
3. In that same existing project folder, run:
   ```powershell
   docker compose up --build -d
   ```
4. Open `http://localhost:8080` and press Ctrl+F5.

Keep the same existing project folder/Compose project name so Docker uses your existing named volumes. Do not run `docker compose down -v`; it deletes data. The archive does not contain or overwrite your database data.

## Update a native Node/PostgreSQL installation

1. Stop the old backend and frontend terminals with Ctrl+C.
2. Copy updated source over the same project folder. Keep `backend/.env` and your PostgreSQL database.
3. Backend terminal:
   ```powershell
   cd backend
   npm ci
   npm run db:generate
   npm run build
   npm start
   ```
4. Frontend terminal:
   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```
5. Open `http://localhost:5173`, then Ctrl+F5. Vite now uses strict port 5173 so it cannot silently switch to a port rejected by the API.

For Vite development, set `APP_ORIGIN=http://localhost:5173` in `backend/.env`. For a built frontend served by the backend at port 3001, build the frontend and set `APP_ORIGIN=http://localhost:3001`. Restart the backend after changing `.env`. Always use the exact host/port you configured: localhost and 127.0.0.1 are different browser origins.

No schema migration or stock reset is needed for this patch. A fresh installation still needs the original migration and seed commands from README.

## What should happen

- Add to Cart waits for a saved server cart, then shows a success notification and updates the header count.
- The header Cart button shows real items, selected options and quantities, with View Cart and Proceed to Checkout.
- Buy Now saves the selected variant, then opens checkout. It stays on the product page on failure.
- Quantity controls and checkout are disabled while a cart update is pending.
- Failed cart loading shows an error and Retry instead of an empty cart.
- Delivery phone number is required because the server requires it.
- Disabled/out-of-stock variants cannot be purchased. Select another valid option or adjust real SKU inventory in admin.

The API and database must be running; a standalone frontend cannot save orders. If a failure remains, copy the exact displayed error and browser address. For Docker, `docker compose logs --tail=80 app` is also useful. Do not share `.env`, passwords or session cookies.

## Verification

Frontend and backend builds: passed. Automated focused/regression checks: 18 passed, zero failed, one database suite skipped. Live PostgreSQL and browser checkout are still unverified in this environment. Test one COD order locally before enabling real sales.
