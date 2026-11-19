# Admin dashboard correction

Only the admin frontend behavior was changed. Backend, database schema, storefront and checkout source are unchanged.

## Cause and correction

The admin page reused one data state across all sections. Clicking Orders after Dashboard rendered the dashboard object with `data.map` before the effect could clear it. Switching between populated list sections could similarly render incompatible rows. These exceptions blanked the React screen.

Each selected section now has its own mounted state. Late requests from an old section cannot populate a new section. Requests within a section are sequenced so older search results cannot overwrite newer results. Filters, editors and messages reset on navigation. Navigation is disabled during a save. Failed loads show an error and Retry instead of an endless loading message; unexpected top-level API response shapes are rejected. Search no longer sends duplicate reads or displays a misleading Saved message.

## Apply to your existing installation

1. Extract this archive into a separate folder.
2. Copy `frontend/src/pages/Admin.tsx` into the same location in your existing NOVAE project, replacing that file.
3. With Vite development (`npm run dev`), restart if necessary and refresh `/admin`.
4. For a built frontend, run `npm run build` in `frontend`, restart your app, then refresh the browser.
5. With Docker, rebuild from your EXISTING project folder using `docker compose up -d --build`. Keeping the same folder/project name preserves the existing volume association. Do not remove database volumes or run database seeding to apply this frontend fix.

No package or database changes are required. The entire project is included for convenience; use the single-file replacement above to retain your local configuration and data.

## Verification

- Frontend TypeScript check and production build: passed.
- Automated Chromium browser tests: all 11 sections with populated fixtures, return navigation, product edit request, order status request, delayed response during navigation, API failure/retry, invalid response and empty-state rendering: passed.
- No uncaught browser errors during the checks.
- Browser tests intercept the API with synthetic fixtures. They verify UI rendering and request wiring, not live database persistence. No live PostgreSQL instance or user deployment was tested.

To rerun the optional browser tests, start the frontend with `npm run dev`, install Playwright locally (`npm install --no-save playwright` and `npx playwright install chromium`), then run `node tests/admin-regression.cjs` from `frontend`. These tests use synthetic API responses and do not modify the database.
