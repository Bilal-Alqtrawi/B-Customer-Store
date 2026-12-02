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

- [ ] `NEXT_PUBLIC_*` values are baked in at build time: redeploy after changing them.
- [ ] Add the domain, then set `NEXT_PUBLIC_SITE_URL` and the Supabase Site URL to it.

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
- [ ] DevTools → Application → Cookies: `bc_customer` is HttpOnly + Secure and its value is unreadable; `bc_cart` has only ids/quantities.
- [ ] Open `/en/checkout` again: the form is prefilled. In a private window: `/en/orders` is empty, and "Track an order" with the number + email finds it.
- [ ] Cancel that pending order → status cancelled, stock is back.
- [ ] (Staging, test mode on) Pay by card `4242 4242 4242 4242` → success page shows Paid + `mock_…` reference; the order is `processing` with a TEST badge in the admin. `4000 0000 0000 0002` is declined and the cart is kept. `4000 0025 0000 3155` opens the 3-D Secure window.

Admin:
- [ ] Logged out, `/en/dashboard` redirects to `/en/login`.
- [ ] Customers page lists the test email with its order count and total.
- [ ] Logged in as admin: dashboard KPIs load, the test order is listed.
- [ ] Move the order pending → processing → shipped → delivered.
- [ ] Create a product with an image upload, see it in the store, then delete it.

Clean up: delete or archive the test product and test order data if needed.
