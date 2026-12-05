# Changelog

All notable changes to this project are documented here. Versions follow [Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-12-05

### Store
- Added West Bank delivery zones with server-side zone fees and configurable free-shipping thresholds.
- Added bank transfer/e-wallet payments with private transfer receipts, reference numbers and admin verification.
- Added product sizes and colours with variant-specific images, prices and stock.
- Added a configurable announcement bar and dashboard-controlled landing sections, pages and SEO.
- Added bilingual customer confirmation emails and WhatsApp links for checkout and order tracking.

### Admin
- Added Store administration for settings, landing content, bilingual pages and delivery zones.
- Added printable courier order slips.
- Added live new-order notifications with browser sound, dashboard toast and order badges.
- Added transfer receipt review and order verification actions.
- Added product option and variant management.

### Database (`supabase/migrations`)
- Added migrations 010-013 for editable store content, order notifications, West Bank defaults, delivery zones, transfer payments and product variants.

## [1.0.0] - 2026-12-02

First release: the store and the admin dashboard in one Next.js 16 app.

### Store
- Bilingual storefront (English / Arabic with full RTL): home, product listing with filters and search, product pages, wishlist, cart, checkout, order tracking and information pages (shipping, returns, privacy, terms, FAQ, contact).
- Product content in both languages: title, short description ("About this item") and full description with bullet points. Arabic falls back to English when empty.
- Amazon-style gallery: up to 4 images, the first is the cover, hover thumbnails, zoom, swipe on phones and a full-screen lightbox. Product cards show the second image on hover.
- Guest checkout through Server Actions: server-side pricing and stock locking, an encrypted customer cookie and no card data stored. Order numbers look like `BC-100001`.
- Mock payment gateway with test cards for staging (test mode switch in the admin).
- SEO: server-rendered product pages, localized metadata, `hreflang`, Product JSON-LD, sitemap and robots.
- Smooth scrolling that opens new pages at the top and restores the position on back/forward.

### Admin
- Supabase auth with a route guard and RLS-based authorization (`is_admin()`).
- Products: bilingual editor with English and Arabic side by side, character counters and a 4-image gallery manager (upload, drag to reorder, set cover). Products that have orders are archived instead of deleted.
- Categories with English/Arabic titles and images.
- Orders: status workflow with a tracking number on shipping, payment status, TEST badge for mock payments.
- Dashboard KPIs, revenue and orders charts, top products, low-stock and pending-order notifications, activity log.
- Admin UI in English, Arabic, French, Spanish and German. `lang`/`dir` are set on `<html>`, so dialogs are RTL in Arabic.

### Database (`supabase/migrations`)
- 001–009: schema and RLS, secure checkout RPCs, analytics RPCs, storage buckets, mock payments, guest checkout, bilingual categories, and bilingual products with the 4-image gallery limit.

### Known limitations
- Payments are simulated. Connect a real provider (with a webhook) before taking real money.
- The checkout rate limiter is in-memory (per server instance).
