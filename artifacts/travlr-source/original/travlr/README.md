# cs465-fullstack
CS 465 FULL STACK DEVELOPMENT

## Run locally

Requirements: Node.js 20 or newer and MongoDB running locally.

1. Install dependencies with `npm ci` in this folder and `npm ci` in `app_admin`.
2. Copy `.env.example` to `.env`. Set `JWT_SECRET` to a random value of at least 32 characters, and set a strong `ADMIN_PASSWORD` of at least 14 characters.
3. Seed the sample travel packages with `node app_api/models/seed.js`.
4. Create the first administrator with `npm run create-admin`.
5. Start the Express/MongoDB API with `npm start` (port 3000).
6. In a second terminal, start the admin SPA from `app_admin` with `npm start` (port 4200).

The public customer site is at `http://localhost:3000`; the Angular administrator site is at `http://localhost:4200`. Customers can search trips by resort and maximum price, create an account, reserve a trip, and view or cancel reservations from the Travel page. Administrators sign in to manage trips and enable or disable customer accounts.

## Security configuration

Customer registration always creates a customer role. Passwords are stored as salted PBKDF2 hashes using Node's crypto module. Passport Local verifies login credentials, and express-jwt validates bearer tokens on protected routes. The first admin is created only by the local bootstrap script. Set `JWT_SECRET` and `ADMIN_ORIGINS` in `.env` for each deployment. Never commit `.env` or deploy with the example values.

## Validation

Run backend/API integration tests with `npm test` from this folder. They use a separate `travlr_test` MongoDB database. Build the admin SPA with `npm run build` from `app_admin`.
