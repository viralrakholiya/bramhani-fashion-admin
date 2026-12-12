# Storefront Admin Panel

A production-grade, reusable e-commerce admin panel built with Next.js (App Router), TypeScript, Tailwind CSS, and Prisma (MySQL / TiDB Cloud). Nothing is hardcoded to a single brand or product line—theme tokens, store branding, navigation menus, homepage sections, product attributes, shipping, payments, and feature flags are all persisted in the database.

---

## 1. Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS v4 + CSS custom properties from `src/config/admin-theme.ts`
- **Database & ORM:** TiDB Cloud (MySQL-compatible) + Prisma 7 (`@prisma/adapter-mariadb`)
- **Validation & Forms:** Zod + React Hook Form
- **Tables, Charts, Drag & Drop:** TanStack Table, Recharts, dnd-kit, Lucide Icons, Sonner
- **Auth & Media:** `jose` (signed httpOnly cookies), `bcryptjs`, `sharp`

---

## 2. Environment Variables

Copy `.env.example` to `.env` and configure your values. Never commit `.env` to version control.

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | MySQL / TiDB Cloud connection string (`mysql://USER:PASSWORD@HOST:4000/DB?sslaccept=strict`) |
| `AUTH_SECRET` | Random 32+ char secret (`openssl rand -base64 32`) for signing httpOnly admin session cookies |
| `SEED_ADMIN_NAME` | Display name for the seeded `OWNER` admin (defaults to `Store Owner`) |
| `SEED_ADMIN_EMAIL` | Email for the initial `OWNER` admin (required by `npm run db:seed`) |
| `SEED_ADMIN_PASSWORD` | Password (min 8 chars) for the initial `OWNER` admin (required by `npm run db:seed`) |
| `STORE_URL` | Base URL of the storefront Next.js app (e.g. `http://localhost:3000`) |
| `REVALIDATE_SECRET` | Shared secret sent in `x-revalidate-secret` to `${STORE_URL}/api/revalidate` |
| `UPLOAD_DIR` | Local filesystem directory for uploaded images in dev (default `./public/uploads`) |
| `PUBLIC_UPLOAD_URL` | Public URL prefix for local uploads in dev (default `/uploads`) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token (recommended on Vercel — auto-set when attaching a Vercel Blob store) |
| `CLOUDINARY_CLOUD_NAME` | Optional Cloudinary cloud name for cloud image hosting |
| `CLOUDINARY_API_KEY` | Optional Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional Cloudinary API secret (never stored in DB or logged) |
| `RAZORPAY_KEY_SECRET` | Server-only payment secret (never stored in DB or exposed to the client) |
| `SMTP_HOST` | SMTP server hostname for transactional emails (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | SMTP port (`465` uses TLS/SSL automatically; `587` uses STARTTLS) |
| `SMTP_USER` | SMTP login username / sender address |
| `SMTP_PASS` | SMTP password or app password (never stored in DB or logged) |
| `EMAIL_FROM_NAME` | Optional display name for outgoing order status emails (defaults to store name from `site` setting) |

---

## 3. Setup & First OWNER Admin

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Generate Prisma Client & sync schema:**
   ```bash
   npx prisma generate
   npx prisma db push
   ```
   > **Note (Prisma 7):** Connection configuration lives in `prisma.config.ts`, while `prisma/schema.prisma` holds every model and enum. `npm run build` automatically runs `prisma generate && next build` for Vercel and CI environments.

3. **Seed the first OWNER admin, default settings, menus, homepage & pages:**
   Ensure `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set in `.env`, then run:
   ```bash
   npm run db:seed
   ```
   Optional demo catalog, customers, orders, and reviews for testing:
   ```bash
   npm run db:seed:demo
   ```

4. **Start the development server:**
   ```bash
   npm run dev -- -p 3001
   ```
   Open `http://localhost:3001/login` and sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

---

## 4. Role Permissions (`OWNER`, `MANAGER`, `STAFF`)

Permissions are enforced server-side on every page and server action via `src/lib/permissions.ts`:

- **OWNER:** Full access to all modules, including Settings (`/settings`) and Admin User Management.
- **MANAGER:** Access to all storefront, catalog, order, customer, coupon, review, and content modules—blocked from Settings and Admin management.
- **STAFF:** Restricted strictly to **Orders**, **Products**, and their own **Profile**.

---

## 5. Connecting to the Storefront (`store/`)

### A. On-Demand Cache Revalidation (`POST ${STORE_URL}/api/revalidate`)
After mutations in admin services, `src/lib/revalidate.ts` sends a `POST` request to `${STORE_URL}/api/revalidate` (failing quietly with a warning log if the storefront is offline or unconfigured):

- **Headers:**
  - `Content-Type: application/json`
  - `x-revalidate-secret: <REVALIDATE_SECRET>`
- **Body:**
  ```json
  {
    "tags": ["products", "collections"],
    "paths": ["/", "/collections/all"]
  }
  ```
- **Manual trigger endpoint (Admin):** `POST /api/revalidate-trigger` (authenticated `OWNER` / `MANAGER`).

#### Tags & Paths Emitted by Module

| Admin Module | Tags Emitted | Paths Emitted |
| --- | --- | --- |
| Products (create/update/duplicate/delete/bulk/CSV import) | `products`, `collections` | `/`, `/collections/all` |
| Categories | `categories`, `products` | `/`, `/collections/all` |
| Collections | `collections`, `products` | `/`, `/collections/all` |
| Banners | `banners`, `homepage` | `/` |
| Homepage Builder | `homepage` | `/` |
| Navigation Menus | `menus` | `/` |
| Static Pages | `pages` | `/`, `/pages/<slug>` |
| Testimonials | `testimonials`, `homepage` | `/` |
| Product Reviews (approve/reject/delete) | `products` | `/`, `/collections/all` |
| Storefront Settings (`theme`, `site`, `shipping`, `payments`, `features`) | `settings` | `/` |

Your storefront's `POST /api/revalidate` handler should verify `request.headers.get("x-revalidate-secret") === process.env.REVALIDATE_SECRET`, then call `revalidateTag(tag)` for each item in `body.tags` and `revalidatePath(path)` for each item in `body.paths`.

### B. Shared `Setting` JSON Shapes (`src/types/settings.ts`)

Both projects share the JSON contracts stored in the `Setting` table by `key`:

- **`theme`** (`ThemeSettings`): `id`, `name`, `buttonStyle` (`"square" | "rounded" | "pill"`), `radius`, `colors` (`primary`, `primaryHover`, `primaryForeground`, `accent`, `accentForeground`, `background`, `surface`, `foreground`, `muted`, `mutedForeground`, `border`, `sale`, `success`, `danger`), `fonts` (`heading`, `body`).
- **`site`** (`SiteSettings`): `brand` (`name`, `shortName`, `tagline`, `description`, `logoLight`, `logoDark`, `favicon`, `ogImage`, `logoPosition`), `currency` (`code`, `symbol`, `locale`), `contact` (`email`, `phone`, `whatsappNumber`, `whatsappPrefill`, `address`, `hours`), `announcements[]` (`{ id, text, href, isActive }`), `socialLinks[]`.
- **`shipping`** (`ShippingSettings`): `freeThreshold`, `standardFee`, `expressFee`, `codFee`, `codEnabled`, `defaultEstimatedDays`, `pincodeRules[]`.
- **`payments`** (`PaymentSettings`): `codEnabled`, `onlineEnabled`, `provider`, `publicKeyId`, `upiEnabled` (secrets stay in `.env`).
- **`features`** (`FeatureSettings`): `wishlist`, `reviews`, `pincodeChecker`, `whatsappButton`, `newsletter`, `blog`, `quickView`.

---

## 6. Transactional Order Status Emails (`src/lib/email/`)

Customer status emails are sent via **Nodemailer** using the shared SMTP environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM_NAME`):

- **Trigger behavior:** Sent only when an order's status actually changes (and the order has an `email`), using the **Send email to customer** checkbox (checked by default) in the order fulfillment form on `/orders/[id]`.
- **Supported statuses:**
  - `CONFIRMED`: `"Your order is confirmed"` with item summary, shipping address, and track-order link (`${STORE_URL}/track-order?order=...`).
  - `SHIPPED`: Courier name, tracking ID, and direct track-order link.
  - `DELIVERED`: Delivery confirmation and an invitation + direct links to review purchased products (`${STORE_URL}/products/<slug>#reviews`).
  - `CANCELLED`: Cancellation notice and support details.
- **Resend:** Click **Resend last email** in the Fulfillment panel on `/orders/[id]` to re-send the email corresponding to the order's current fulfillment state.
- **Branding & reliability:** Uses the store name, logo, contact info, currency, and primary color from the `site` and `theme` settings; HTML-escapes all dynamic text; includes both HTML and plain-text versions; and fails quietly without logging secrets or blocking status updates if SMTP is unconfigured or unavailable.

---

## 7. CSV Import & Export

- **Product CSV Import (`/products/import`):** Download the template from `/api/export?type=product-template`, upload a `.csv` file (up to 2,000 rows / 5 MB), inspect row-by-row Zod validation errors, and optionally update existing products matched by `sku`.
- **CSV Exports:**
  - Products: `GET /api/export?type=products` (respects active filters)
  - Orders: `GET /api/export?type=orders` (respects active filters)
  - Subscribers: `GET /api/export?type=subscribers`

---

## 8. How to Add a New Setting

1. Add the TypeScript interface, default constant, and key name to `SettingKey` and `SettingsMap` in `src/types/settings.ts`.
2. Add the default row to `defaultSettings` in `prisma/seed.ts` (using `update: {}` on `upsert`).
3. Add a normalizer in `src/services/settings.ts` and a Zod schema + server action in `src/app/(panel)/settings/actions.ts` calling `saveSetting(...)`.
4. Add a tab or field in `src/app/(panel)/settings/SettingsClient.tsx`.
