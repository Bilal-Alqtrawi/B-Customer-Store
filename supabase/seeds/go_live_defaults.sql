-- Demo readiness for the CURRENT database (not a migration; run once in the SQL Editor).
-- Needs migrations 005 and 010. Every value can be changed later in the dashboard.

BEGIN;

-- 1. Test (mock) payments OFF: checkout shows cash on delivery only.
UPDATE public.app_settings SET mock_payments_enabled = FALSE WHERE id;

-- 2. Shekels, tax included in prices, flat delivery fee, no free delivery.
--    Fill contact details so the contact page and footer show real ones.
UPDATE public.site_settings
SET currency                = 'ILS',
    tax_rate                = 0,
    shipping_fee            = 20,
    free_shipping_threshold = NULL
    -- , content = jsonb_set(content, '{contact}', '{"email":"you@example.com","phone":"+970 5X XXX XXXX","whatsapp":"+9705XXXXXXXX","address":{"en":"Ramallah","ar":"رام الله"}}', true)
WHERE id;

-- 3. The newsletter box does not send emails yet: hide it on the home page.
UPDATE public.landing_sections SET enabled = FALSE WHERE key = 'newsletter';

COMMIT;

-- Check:
SELECT mock_payments_enabled FROM public.app_settings;
SELECT currency, tax_rate, shipping_fee, free_shipping_threshold, content->'contact' AS contact FROM public.site_settings;
