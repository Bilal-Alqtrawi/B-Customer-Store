-- 011_order_notifications.sql  (Phase 12: launch readiness + order notifications)
--
-- * orders.locale       language the customer used at checkout (en | ar). The checkout
--                        Server Action sets it right after place_guest_order(); the
--                        customer confirmation email is sent in this language.
-- * Realtime on orders  the dashboard listens for INSERT to show a toast + sound + badge.
--                        Realtime respects RLS, so only staff who may SELECT orders
--                        (public.is_admin()) receive the events.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS locale TEXT NOT NULL DEFAULT 'en';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_locale_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_locale_check CHECK (locale IN ('en', 'ar'));
  END IF;
END $$;

-- Add orders to the Realtime publication (Supabase creates it; skip if missing or already added).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;
END $$;
