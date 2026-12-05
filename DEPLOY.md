# Deploy checklist

One Next.js app (admin + store) on Vercel, backed by one Supabase project.

## 1. Supabase (do this first)

Apply migrations **in order**. Each one runs once; never edit one that has been applied.

| # | File | Adds |
|---|------|------|
| 001 | `001_initial_schema.sql` | tables, RLS, `is_admin()`, new-user trigger, audit log |
| 002 | `002_secure_checkout.sql` | `place_order()` RPC, drops customer INSERT on orders/items/payments |
| 003 | `003_admin_analytics.sql` | dashboard RPCs, `audit_logs` insert policy |
| 004 | `004_admin_crud.sql` | `products`/`categories` storage buckets, role guard trigger, order/payment status RPCs, `cancel_my_order()` |
| 005 | `005_mock_payments.sql` | `app_settings` (test-mode switch) and `confirm_mock_payment()` for the mock gateway |
| 006 | `006_signup_phone.sql` | new-user trigger keeps the sign-up phone (only matters for old account data) |
| 007 | `007_guest_checkout.sql` | guest orders: `order_number`, `customer_*` columns, `place_guest_order()` / `guest_confirm_mock_payment()` / `guest_cancel_order()` (**service_role only**), `admin_customers()`, analytics from orders |
| 008 | `008_category_titles.sql` | bilingual category titles `title_en` / `title_ar` |
| 009 | `009_product_i18n_gallery.sql` | bilingual products (`name_ar`, `description_ar`, `long_description_ar`), gallery max 4 images (`image_urls[1]` = cover) |
| 010 | `010_store_content.sql` | dashboard controls the store: `site_settings` (currency, tax, shipping, name, logo, contact, socials, announcement, SEO), `store_pages`, `landing_sections`, public `site` image bucket; `place_guest_order()` now reads pricing from `site_settings` |
| 011 | `011_order_notifications.sql` | `orders.locale` (checkout language, for the confirmation email) and `orders` added to the Realtime publication (new-order alert in the dashboard) |
| 012 | `012_west_bank_defaults.sql` | column defaults only (new databases start with ILS, tax 0, delivery 20, no free delivery, test payments OFF). For an existing database run `supabase/seeds/go_live_defaults.sql` |
| 013 | `013_variants_zones_transfer.sql` | sizes/colours (`products.options`, `product_variants`, stock triggers, `admin_save_product_variants`), delivery zones (seeded West Bank / Jerusalem / Inside / Gaza off), `bank_transfer` payment method + private `receipts` bucket + `guest_attach_receipt`, new `place_guest_order(..., p_zone_id)`. If the editor says "unsafe use of new value", run the first `ALTER TYPE` line alone, then the rest |

- [ ] Run them: `supabase link --project-ref <ref>` then `supabase db push` (from the repo root), or paste each file into the SQL editor in order.
- [ ] Check: `select proname from pg_proc where proname in ('place_order','admin_dashboard_stats','admin_set_order_status','cancel_my_order');` returns 4 rows, and
      `select proname from pg_proc where proname like 'guest_%' or proname = 'place_guest_order';` returns 3 rows.
- [ ] Check: Storage shows the public `products` and `categories` buckets.
- [ ] Optional, locally: `supabase start && supabase test db` runs `supabase/tests/database/place_order.test.sql`.
- [ ] Make the first admin (SQL editor, runs as postgres so the role guard allows it):
      `update public.users set role = 'admin' where email = '<you>';`
- [ ] **Before real customers: turn test payments OFF** (Dashboard → Settings → Test payments, or
      `update public.app_settings set mock_payments_enabled = false;`). While it is on, any customer can mark
      their own card/PayPal order as paid. With it off the store offers cash on delivery only until a real
      provider (Stripe / Tap / Moyasar + webhook) is connected.
- [ ] Demo data only for dev/staging: `supabase/seeds/sample_products.sql`, then `sample_orders.sql`. Each file ends with the SQL that removes it.
- [ ] Auth is for **admin/staff only** (customers check out as guests). Auth → Providers: turn OFF Google/Facebook and
      "Allow new users to sign up"; create staff users from Authentication → Users → Add user, then set their role in SQL.
- [ ] Auth → URL configuration: Site URL `https://<your-domain>`.

## 2. Vercel

- [ ] Import the repo. Framework: Next.js. Root directory: the repo root (this folder). Build command and output: defaults.
- [ ] Environment variables (Production **and** Preview):

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable (anon) key. **Never** the service-role key. |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-domain>` (no trailing slash). Used for canonical URLs, sitemap and robots. |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key. **Server only**: no `NEXT_PUBLIC_` prefix. Used by the checkout Server Actions. |
| `COOKIE_SECRET` | 32+ random characters. Encrypts the customer cookie. Changing it logs every device out of its saved details/orders. |
| `RESEND_API_KEY` | [Resend](https://resend.com) API key, **server only**. Without it no order emails are sent (orders still work). |
| `EMAIL_FROM` | Sender, e.g. `My Store <orders@my-domain.com>`. The domain must be verified in Resend (until then use `onboarding@resend.dev`, which only delivers to your own Resend account email). |
| `MERCHANT_NOTIFY_EMAIL` | Optional. Where new-order alerts go. Default: the contact email in Dashboard → Store → Settings. |
| `MERCHANT_EMAIL_LOCALE` | Optional `ar` (default) or `en`: language of the merchant alert. The customer email follows the language they used at checkout. |

- [ ] `NEXT_PUBLIC_*` values are baked in at build time: redeploy after changing them.
- [ ] Add the domain, then set `NEXT_PUBLIC_SITE_URL` and the Supabase Site URL to it.

## Go-live checklist (before the first real customer)

- [ ] Migrations 007–011 applied (table above), then the checks in section 1 pass.
- [ ] `COOKIE_SECRET` is set (32+ characters) in Vercel **and** `.env.local`. Without it "My orders on this device" and remember-me do not keep anything.
- [ ] Test payments OFF (Dashboard → Settings → Test payments). The store then offers cash on delivery only.
- [ ] Store defaults for the West Bank: run `supabase/seeds/go_live_defaults.sql` (test payments OFF, ILS, tax 0, delivery 20, newsletter section hidden), then fill contact email/phone/WhatsApp in Store → Settings.
- [ ] Demo rows removed: run `supabase/seeds/cleanup_demo_data.sql` (step 1 previews, step 2 deletes the lorem orders BC-100001..100005, `[sample data]` orders and the product "Mechelle Perkins"). If the sample catalogue was used, run the DELETE at the end of `seeds/sample_products.sql`.
- [ ] Store → Settings: store name, logo, contact email, **WhatsApp number in international format** (`+970…` / `+972…`), currency, shipping fee.
- [ ] Order alerts: `RESEND_API_KEY` + `EMAIL_FROM` set, sender domain verified. Place one COD test order and check: the merchant gets the alert email (with a "Send to my WhatsApp" button), the customer gets the confirmation in the store language, and an open dashboard shows a toast + sound + a badge on Orders.
- [ ] Supabase → Database → Publications: `supabase_realtime` includes `orders` (migration 011 adds it).
- [ ] Order sheet → "Print slip" prints one clean page (store name, customer, address, items, amount to collect).
- [ ] Delete that test order (cancel it first, then delete).

## 3. CI

`.github/workflows/ci.yml` runs `typecheck`, `lint`, `test` and `build` on pushes to `main` and on PRs. It builds with placeholders unless the repo has `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` secrets.

## 4. Production smoke test

Run after each production deploy. Use a test product and your own email.

Store (try `/en` and `/ar`):
- [ ] `/` loads; `/ar` is right-to-left.
- [ ] `/en/products` lists products with images; a category filter narrows the list.
- [ ] A product page loads; page source has a `<title>` and JSON-LD.
- [ ] `/robots.txt` and `/sitemap.xml` load and use the production domain.
- [ ] Without any account: add to cart → checkout with cash on delivery → success page shows a `BC-…` number; the order shows in `/en/orders` as pending; the product's stock dropped by the quantity.
- [ ] The merchant alert and the customer confirmation emails arrive (check spam the first time).
- [ ] DevTools → Application → Cookies: `bc_customer` is HttpOnly + Secure and its value is unreadable; `bc_cart` has only ids/quantities.
- [ ] Open `/en/checkout` again: the form is prefilled. In a private window: `/en/orders` is empty, and "Track an order" with the number + email finds it.
- [ ] Cancel that pending order → status cancelled, stock is back.
- [ ] (Staging, test mode on) Pay by card `4242 4242 4242 4242` → success page shows Paid + `mock_…` reference; the order is `processing` with a TEST badge in the admin. `4000 0000 0000 0002` is declined and the cart is kept. `4000 0025 0000 3155` opens the 3-D Secure window.

Admin:
- [ ] Logged out, `/en/dashboard` redirects to `/en/login`.
- [ ] Customers page lists the test email with its order count and total.
- [ ] Logged in as admin, with the dashboard open in another tab while you place the order: a toast + sound appear and Orders shows a badge.
- [ ] Logged in as admin: dashboard KPIs load, the test order is listed.
- [ ] Move the order pending → processing → shipped → delivered.
- [ ] Create a product with an image upload, see it in the store, then delete it.

Clean up: delete or archive the test product and test order data if needed.
