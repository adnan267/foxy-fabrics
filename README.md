# Foxy Fabrics — E-commerce on Cloudflare

Next.js 16 (App Router) · TypeScript · Tailwind v4 · **Cloudflare Workers** (hosting) · **Cloudflare D1** (database) · **Cloudflare R2** (images) · Prisma 7.
Storefront + full admin panel at `/admin`. Everything (products, categories, homepage, banners, menus, pages, settings, orders) comes from the D1 database. No Neon, Cloudinary or Vercel needed.

## What is and is not included
- Storefront: home, shop, category, product (gallery + zoom, variants), search/filter/sort, wishlist, cart, checkout (guest + registered), order confirmation, order tracking, account, contact, policy pages, reviews (approved only), newsletter, floating WhatsApp button, SEO (metadata, sitemap, robots, Product + Breadcrumb JSON-LD).
- Admin (20 modules): Dashboard, Products, Categories, Orders, Customers, Reviews, Hero Slider, Homepage Banners, Featured Products, Homepage Sections, Store / WhatsApp / Payment / Shipping / SEO settings, Coupons, Newsletter Subscribers, Website Pages, Navigation Menus, Admin Users & Roles.
- **Payments:** Cash on Delivery works fully. Bank Transfer, JazzCash and Easypaisa are *manual* (customer pays to your account and enters the reference; you verify and mark the order Paid). **No online payment gateway is integrated.**
- **WhatsApp:** floating chat button + "confirm on WhatsApp" link only (no Business API).
- **Email:** optional order-confirmation email through Resend (`RESEND_API_KEY`, `MAIL_FROM`). Without it, no email is sent.

## 1. One-time Cloudflare setup
```bash
npm install
npx wrangler login

# database
npx wrangler d1 create foxy-fabrics-db
#   -> copy the printed database_id into wrangler.jsonc  (d1_databases[0].database_id)

# image storage
npx wrangler r2 bucket create foxy-fabrics-media

# secret used to sign login sessions (any random string of 32+ characters)
npx wrangler secret put AUTH_SECRET
```
In `wrangler.jsonc` also set `vars.NEXT_PUBLIC_SITE_URL` to your real address (e.g. `https://foxyfabrics.pk`; until you have a domain use the `*.workers.dev` URL after the first deploy). If you rename the Worker, change `name` and `services[0].service` together.

Optional email: `npx wrangler secret put RESEND_API_KEY` and add `MAIL_FROM` (a sender verified in Resend) under `vars`.

## 2. Create tables and first admin
```bash
npm run db:migrate          # creates the tables in your remote D1 database
```
Create a file `.env` (never committed) with the first admin's details — nothing is hardcoded:
```
SEED_ADMIN_NAME="Your Name"
SEED_ADMIN_EMAIL="you@example.com"
SEED_ADMIN_PASSWORD="at-least-10-characters"
```
```bash
npm run db:seed             # roles, categories, 4 DRAFT products, homepage sections, banners, menus, policy pages, your admin
```
Re-running the seed is safe (it never overwrites an existing admin or edited data). Remove the password from `.env` afterwards.

## 3. Brand photos and logo (from your Google Drive folder)
1. Download the Drive folder "Foxy Fabrics" to `./brand-assets` so it contains `Logo/`, `Bathrobe/`, `Bedsheet/`, `Suiting/Men`, `Suiting/Women`.
2. `npm run import:assets`
   - copies the **original logo, unmodified,** to `public/logo.png`
   - uploads product photos to your R2 bucket and links them to the products in D1.
Until then the site shows text fallbacks instead of photos. (You can also upload photos any time in Admin → Products.)

## 4. Deploy
```bash
npm run deploy              # builds with OpenNext and publishes to Cloudflare Workers
```
Open the `*.workers.dev` URL it prints, then log in at `/admin/login`. To use your own domain: Cloudflare dashboard → Workers & Pages → foxy-fabrics → Settings → Domains & Routes → Add custom domain. Deploy again after you change `public/logo.png`.

## 5. Before you go live (important)
- Products are seeded as **drafts with price 0** — no prices were invented. In *Admin → Products* set price, stock and photos, then tick **Published**.
- Fill *Store Settings* (phone, e-mail, address, social links), *WhatsApp*, *Payment* (account details) and *Shipping*.
- The policy pages are **template text** — review them in *Website Pages*.
- "Razai & Covers" was not seeded (no source assets); add it in *Categories* and *Navigation Menus*.

## Local development (optional)
```bash
cp .dev.vars.example .dev.vars     # local secrets
npm run db:migrate:local
npm run db:seed:local
npm run preview                    # builds and runs the real Workers runtime at http://localhost:8787
npm run import:assets -- --local   # photos into the local bucket/database
```

## Things to know about D1
- **No multi-statement transactions.** D1 cannot run Prisma interactive transactions, so checkout reserves stock with guarded atomic updates (two buyers can never take the last unit) and undoes them if a later step fails. Cancelling/returning an order restocks it exactly once. Product saves are validated first and then written in order.
- **Limits** (Cloudflare Free plan): 100,000 Worker requests/day, D1 5 GB / 5 M row reads per day, R2 10 GB. The built Worker is ~2.3 MiB gzipped, under the 3 MiB Free-plan limit; if you add big libraries you may need the Workers Paid plan ($5/month).
- **Images** are stored in R2 and served from `/media/…`. Next.js image optimisation is turned off, so upload reasonably sized photos (under ~500 KB each is ideal).
- **Changing the database later:** edit `prisma/schema.prisma`, then add a new numbered `.sql` file in `migrations/` (see Prisma's "Cloudflare D1" guide for `prisma migrate diff`) and run `npm run db:migrate`. `scripts/gen-migration.py` is only the offline generator used for the first migration.

## Security notes
Passwords hashed with bcrypt (cost 12); sessions are signed JWTs in an httpOnly, SameSite cookie; the user and role are re-read from the database on every request; every admin page, action and API route checks permissions on the server; inputs validated with Zod; login, register, checkout, review, newsletter and upload endpoints are rate-limited; uploads are verified by file signature; checkout recalculates prices and stock on the server; secrets live in Cloudflare secrets, never in the browser bundle.
