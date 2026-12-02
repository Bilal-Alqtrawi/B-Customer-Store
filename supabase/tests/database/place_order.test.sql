-- pgTAP tests for public.place_order() (migration 002).
-- Run locally: `supabase start` then `supabase test db` (from b-customer-store/).
-- Everything runs in one transaction and is rolled back.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions;

SELECT plan(17);

-- Fixtures (as postgres) -------------------------------------------------------
-- auth.users insert fires handle_new_user(): creates public.users + carts rows.
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'buyer@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'empty@test.local');

INSERT INTO public.products (id, name, slug, price, stock, is_active) VALUES
  ('00000000-0000-0000-0000-0000000000b1', 'Test Lamp',  'test-lamp-pgtap',  30.00, 5, TRUE),
  ('00000000-0000-0000-0000-0000000000b2', 'Test Chair', 'test-chair-pgtap', 20.00, 1, TRUE);

-- The buyer tampers with unit_price: the RPC must ignore it.
INSERT INTO public.cart_items (cart_id, product_id, quantity, unit_price)
SELECT c.id, '00000000-0000-0000-0000-0000000000b1', 2, 0.01
FROM public.carts c WHERE c.user_id = '00000000-0000-0000-0000-0000000000a1';

CREATE TEMP TABLE t_result (order_id UUID) ON COMMIT DROP;
GRANT ALL ON t_result TO authenticated;

-- 1. Permissions ---------------------------------------------------------------
SELECT ok(
  NOT has_function_privilege('anon',
    'public.place_order(jsonb, public.payment_method, jsonb, text)', 'EXECUTE'),
  'anon cannot execute place_order');
SELECT ok(
  has_function_privilege('authenticated',
    'public.place_order(jsonb, public.payment_method, jsonb, text)', 'EXECUTE'),
  'authenticated can execute place_order');

SET LOCAL ROLE authenticated;

-- 2. Guards --------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '', true);
SELECT throws_ok(
  $$ SELECT public.place_order('{"city":"X"}', 'cash_on_delivery') $$,
  '28000', 'Not authenticated', 'rejects calls without a user');

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
SELECT throws_ok(
  $$ SELECT public.place_order('{}', 'cash_on_delivery') $$,
  '22023', 'Shipping address is required', 'rejects an empty shipping address');

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
SELECT throws_ok(
  $$ SELECT public.place_order('{"city":"X"}', 'cash_on_delivery') $$,
  '22023', 'Cart is empty', 'rejects an empty cart');

-- 3. Out of stock: nothing changes ---------------------------------------------
RESET ROLE;
UPDATE public.cart_items SET quantity = 3
WHERE product_id = '00000000-0000-0000-0000-0000000000b1';
UPDATE public.products SET stock = 2
WHERE id = '00000000-0000-0000-0000-0000000000b1';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
SELECT throws_ok(
  $$ SELECT public.place_order('{"city":"X"}', 'cash_on_delivery') $$,
  'P0001', 'One or more items are out of stock', 'rejects when stock is too low');

RESET ROLE;
SELECT is((SELECT stock FROM public.products WHERE id = '00000000-0000-0000-0000-0000000000b1'),
  2, 'stock untouched after a failed checkout');
SELECT is((SELECT count(*)::int FROM public.cart_items ci JOIN public.carts c ON c.id = ci.cart_id
           WHERE c.user_id = '00000000-0000-0000-0000-0000000000a1'),
  1, 'cart kept after a failed checkout');

-- Restore: qty 2, stock 5.
UPDATE public.cart_items SET quantity = 2
WHERE product_id = '00000000-0000-0000-0000-0000000000b1';
UPDATE public.products SET stock = 5
WHERE id = '00000000-0000-0000-0000-0000000000b1';

-- 4. Happy path ----------------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
INSERT INTO t_result
SELECT (public.place_order(
  '{"first_name":"Sam","city":"Town"}',
  'credit_card',
  '{"cardNumber":"4242424242424242","cvv":"123","maskedCard":"4242424242424242",
    "cardholderName":"Sam Lee","expiryDate":"12/30"}'
)).id;
RESET ROLE;

-- 2 x 30.00 = 60.00 subtotal, 10% tax = 6.00, free shipping (>= 50) -> 66.00
SELECT is((SELECT total_amount FROM public.orders WHERE id = (SELECT order_id FROM t_result)),
  66.00::numeric, 'total uses DB prices + tax, ignores cart unit_price');
SELECT is((SELECT shipping_amount FROM public.orders WHERE id = (SELECT order_id FROM t_result)),
  0.00::numeric, 'free shipping from 50');
SELECT is((SELECT status::text FROM public.orders WHERE id = (SELECT order_id FROM t_result)),
  'pending', 'order starts pending');
SELECT is((SELECT unit_price FROM public.order_items WHERE order_id = (SELECT order_id FROM t_result)),
  30.00::numeric, 'order item price comes from products');
SELECT is((SELECT stock FROM public.products WHERE id = '00000000-0000-0000-0000-0000000000b1'),
  3, 'stock decremented');
SELECT is((SELECT count(*)::int FROM public.cart_items ci JOIN public.carts c ON c.id = ci.cart_id
           WHERE c.user_id = '00000000-0000-0000-0000-0000000000a1'),
  0, 'cart cleared');
SELECT is((SELECT status::text FROM public.payments WHERE order_id = (SELECT order_id FROM t_result)),
  'pending', 'payment starts pending');
SELECT ok((SELECT NOT (payment_data ? 'cvv') AND NOT (payment_data ? 'cardNumber')
                  AND NOT (payment_data ? 'maskedCard')
           FROM public.payments WHERE order_id = (SELECT order_id FROM t_result)),
  'payment_data drops cvv, card number and a badly masked card');
SELECT is((SELECT payment_data->>'cardholderName' FROM public.payments
           WHERE order_id = (SELECT order_id FROM t_result)),
  'Sam Lee', 'payment_data keeps safe display fields');

SELECT * FROM finish();
ROLLBACK;
