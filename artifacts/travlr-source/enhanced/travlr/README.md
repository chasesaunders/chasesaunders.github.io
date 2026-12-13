# cs465-fullstack
CS 465 FULL STACK DEVELOPMENT

## Run locally

Requirements: Node.js 20 or newer and MongoDB running locally.

1. Install dependencies with `npm ci` in this folder and `npm ci` in `app_admin`.
2. Copy `.env.example` to `.env`. Set `JWT_SECRET` to a random value of at least 32 characters, and set a strong `ADMIN_PASSWORD` of at least 14 characters.
3. For an existing database, back it up, then run `npm run migrate:trip-prices` to preview conversions. Review and resolve any invalid values, then run `npm run migrate:trip-prices -- --apply`. The migration refuses to write if it finds an invalid price and verifies no string prices remain. For a new, empty database instead, seed sample trips with `node app_api/models/seed.js`; the seeder replaces all trip records, so do not run it on a database you need to preserve.
4. Create the first administrator with `npm run create-admin`.
5. Start the Express/MongoDB API with `npm start` (port 3000).
6. In a second terminal, start the admin SPA from `app_admin` with `npm start` (port 4200).

The public customer site is at `http://localhost:3000`; the Angular administrator site is at `http://localhost:4200`. Customers can search trips by resort and maximum price, browse stable cursor-paginated results, create an account, reserve a trip, and view or cancel reservations from the Travel page. Administrators sign in to manage trips and enable or disable customer accounts.

## Application structure

API routes apply request validation before invoking controllers. Controllers coordinate HTTP input and output, while trip and reservation services contain the corresponding operations. A shared error middleware formats safe API errors and logs unexpected server failures. The Angular admin screens display loading, success, empty, and error feedback for trip operations.

## Database design

Trip prices are stored as validated numeric amounts. Existing currency strings can be converted with the dry-run-first `migrate:trip-prices` command; invalid values are listed and block all writes until reviewed. Trip search applies the numeric maximum-price condition in MongoDB and uses stable keyset pagination ordered by departure date and unique trip code. The named `trip_search_page_price` compound index supports the page ordering and price-filter query. Use `npm run explain:trip-query` to compare execution statistics for a collection scan and the compound index on the configured database. The admin-only `GET /api/admin/reports/trips-by-resort` endpoint uses a MongoDB aggregation pipeline to return trip counts and average prices.

Trip search returns `{ items, limit, nextCursor, previousCursor }`; `limit` is capped at 50. Pass `cursor` to fetch the next page or `beforeCursor` to fetch the previous page. Resort matching remains case-insensitive substring matching, so MongoDB may evaluate that filter after applying the indexed sort.

## Trip recommendations

The public API endpoint `GET /api/trips/recommendations` accepts at least one of `destination`, `maxPrice`, or `preferredDays`, and an optional `k` from 1 to 50 (default 5). Destination and numeric maximum-price filters are applied in MongoDB. Recommendations score up to 50 points for a destination match, 30 points for price proximity to the maximum budget, and 20 points for trip-length proximity to the preferred number of days. Results are ordered by score descending, with trip code as a deterministic tie-breaker.

The ranking streams eligible candidates through a bounded min-heap of at most `k` trips. Across `n` eligible candidates, selection and final ordering take `O(n log k + k log k)` time and `O(k)` additional ranking space. Sorting all candidates would take `O(n log n)` time and `O(n)` additional ranking space. Run the tests with `npm test` to verify ranking, input bounds, tie ordering, empty/fewer-than-k results, and the API response.

## Security configuration

Customer registration always creates a customer role. Passwords are stored as salted PBKDF2 hashes using Node's crypto module. Passport Local verifies login credentials, and express-jwt validates bearer tokens on protected routes. The first admin is created only by the local bootstrap script. Set `JWT_SECRET` and `ADMIN_ORIGINS` in `.env` for each deployment. Never commit `.env` or deploy with the example values.

## Validation

Run backend/API integration tests with `npm test` from this folder. They use a separate `travlr_test` MongoDB database. Build the admin SPA with `npm run build` from `app_admin`.
