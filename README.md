# B·Customer

A bilingual (English / العربية) e-commerce store and its admin dashboard in one Next.js app, backed by Supabase.

- **Store**: product catalogue, categories, search, wishlist, cart, guest checkout, order tracking. Full RTL support in Arabic.
- **Admin dashboard**: products (bilingual content and a 4-image gallery), categories, orders with a status workflow, customers, analytics, notifications, activity log and settings.

## Features

### Store

- Server-rendered product pages with metadata, `hreflang` alternates and Product JSON-LD. A sitemap and `robots.txt` are generated.
- Amazon-style product page: gallery with hover thumbnails and zoom, swipe on phones, a keyboard-friendly lightbox, an "About this item" summary and a full description.
- Every product text follows the page language and falls back to English when the Arabic text is empty.
- Guest checkout without customer accounts. Orders are created and priced on the server and stock is checked. Customer details are kept in an encrypted cookie, and card data is never stored.
- Mock payment gateway with test cards (approve, decline, 3-D Secure and more) for staging.
- Smooth scrolling: a new page opens at the top, and back/forward returns to where you were.

### Admin

- Cookie-based Supabase auth with a route guard. Security is enforced by Postgres RLS (`is_admin()`), not only by the UI.
- Product editor with English and Arabic fields side by side. The gallery takes up to 4 images, supports drag-and-drop upload and reordering, and the first image is the cover.
- Order workflow: pending → processing → shipped (with tracking number) → delivered, plus cancel and refund.
- Dashboard KPIs, revenue chart, top products and low-stock alerts.
- Admin UI in 5 languages (en, ar, fr, es, de).

## Tech stack

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · TanStack Query 5 · next-intl (admin) · i18next (store) · Zod 4 · Motion · Lenis · Vitest

## Getting started

Requirements: Node 24+ (npm 11) and a Supabase project.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable (anon) key |
| `NEXT_PUBLIC_SITE_URL` | Public site URL (SEO, sitemap) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Used by the checkout Server Actions |
| `COOKIE_SECRET` | Server only, 32+ random characters. Encrypts the customer cookie |

### Database

Apply the SQL in [`supabase/migrations`](supabase/migrations) in order (001 → 009). Use either `supabase db push` or the Supabase SQL editor. Optional demo data is in [`supabase/seeds`](supabase/seeds). The full checklist, including how to create the first admin and turn off test payments, is in [DEPLOY.md](DEPLOY.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | Route types + `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |

CI (`.github/workflows/ci.yml`) runs typecheck, lint, tests and a production build on every push to `main` and on pull requests.

## Project layout

```text
src/app/(admin)/[locale]/   admin dashboard + login (own root layout)
src/app/(store)/[locale]/   public storefront (own root layout, en/ar)
src/storefront/             store components, features, services, i18n
src/features/, src/services/ admin features and Supabase API
src/server/                 Server Actions (checkout, cart, orders), server-only helpers
src/proxy.ts                i18n routing + admin route guard (Next 16 "middleware")
messages/                   admin translations
supabase/                   migrations, seeds, pgTAP tests
```

Design decisions and the phase history are in [DESIGN.md](DESIGN.md).

## Before going live

- Set `COOKIE_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` on the server.
- Turn **test payments off** (Admin → Settings) until a real payment provider is connected.
- Remove the demo data if you loaded it.

See [CHANGELOG.md](CHANGELOG.md) for release notes.
