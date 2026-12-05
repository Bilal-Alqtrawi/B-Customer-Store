-- =============================================================================
-- 012: Defaults for a new West Bank merchant (demo readiness, 2026-12-05)
--
-- Only column DEFAULTS change here, so a fresh database starts with:
--   currency ILS, tax 0 (prices include tax), delivery fee 20, no free delivery,
--   test (mock) payments OFF.
-- Existing rows are NOT touched. For the current database run
-- supabase/seeds/go_live_defaults.sql (or change it in Store → Settings).
-- =============================================================================

ALTER TABLE public.site_settings
  ALTER COLUMN currency                SET DEFAULT 'ILS',
  ALTER COLUMN tax_rate                SET DEFAULT 0,
  ALTER COLUMN shipping_fee            SET DEFAULT 20,
  ALTER COLUMN free_shipping_threshold SET DEFAULT NULL;

ALTER TABLE public.app_settings
  ALTER COLUMN mock_payments_enabled SET DEFAULT FALSE;

ALTER TABLE public.orders   ALTER COLUMN currency SET DEFAULT 'ILS';
ALTER TABLE public.payments ALTER COLUMN currency SET DEFAULT 'ILS';
