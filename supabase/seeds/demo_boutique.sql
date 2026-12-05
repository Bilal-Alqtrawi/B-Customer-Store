-- =============================================================================
-- DEMO BOUTIQUE (demo data, NOT a migration) — for showing the app to shops.
-- Needs migrations 008, 009, 010 and 013. Run once in the Supabase SQL Editor.
--   * 3 categories (Dresses / Shoes / Bags) with Arabic titles
--   * 10 products (SKU 'DEMO-..') with sizes and colours and stock per combination
--   * store name "Lana Boutique / بوتيك لانا" + Arabic home-page texts
--   * OPTIONAL step 4: hide every non-demo product (reversible, see the end)
-- Images: DummyJSON demo CDN (hot-linked). Re-upload real photos for a real shop.
-- =============================================================================

BEGIN;

-- 1) Categories (reused when the slug already exists).
INSERT INTO public.categories (name, slug, title_en, title_ar, is_active, image_url) VALUES
  ('Dresses', 'demo-dresses', 'Dresses', 'فساتين', TRUE, 'https://cdn.dummyjson.com/product-images/womens-dresses/dress-pea/1.webp'),
  ('Shoes', 'demo-shoes', 'Shoes', 'أحذية', TRUE, 'https://cdn.dummyjson.com/product-images/womens-shoes/golden-shoes-woman/1.webp'),
  ('Bags', 'demo-bags', 'Bags', 'حقائب', TRUE, 'https://cdn.dummyjson.com/product-images/womens-bags/women-handbag-black/1.webp')
ON CONFLICT (slug) DO UPDATE SET title_ar = EXCLUDED.title_ar, is_active = TRUE;

-- 2) Products (skipped when the slug exists, so re-running is safe).
INSERT INTO public.products
  (name, name_ar, slug, sku, description, description_ar, long_description, long_description_ar,
   price, stock, category_id, image_urls, is_active, is_featured, rating, review_count, options)
SELECT p.name, p.name_ar, p.slug, p.sku, p.d_en, p.d_ar, p.d_en, p.d_ar, p.price, 0,
       (SELECT id FROM public.categories WHERE slug = p.cat), p.images, TRUE, p.featured, p.rating, p.reviews, p.options::jsonb
FROM (VALUES
  ('Black Corset Dress', 'فستان كورسيه أسود', 'demo-black-corset-dress', 'DEMO-01', 'Fitted corset top with a flowing black skirt, for evenings out.', 'كورسيه ضيّق مع تنورة سوداء منسدلة، مثالي للسهرات.', 189, 'demo-dresses', ARRAY['https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/1.webp','https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/2.webp','https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/3.webp','https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/4.webp']::text[], TRUE, 4.5, 17, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "ss", "label": {"en": "S", "ar": "S"}}, {"id": "sm", "label": {"en": "M", "ar": "M"}}, {"id": "sl", "label": {"en": "L", "ar": "L"}}, {"id": "sxl", "label": {"en": "XL", "ar": "XL"}}]}]'),
  ('Polka Dot Midi Dress', 'فستان ميدي منقّط', 'demo-polka-dot-midi-dress', 'DEMO-02', 'Light midi dress with a soft polka-dot print for every day.', 'فستان ميدي خفيف بنقوش ناعمة للاستخدام اليومي.', 149, 'demo-dresses', ARRAY['https://cdn.dummyjson.com/product-images/womens-dresses/dress-pea/1.webp','https://cdn.dummyjson.com/product-images/womens-dresses/dress-pea/2.webp','https://cdn.dummyjson.com/product-images/womens-dresses/dress-pea/3.webp','https://cdn.dummyjson.com/product-images/womens-dresses/dress-pea/4.webp']::text[], TRUE, 4.5, 11, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "ss", "label": {"en": "S", "ar": "S"}}, {"id": "sm", "label": {"en": "M", "ar": "M"}}, {"id": "sl", "label": {"en": "L", "ar": "L"}}]}]'),
  ('Tartan Winter Dress', 'فستان شتوي كاروهات', 'demo-tartan-dress', 'DEMO-03', 'Warm tartan dress with long sleeves and a relaxed fit.', 'فستان كاروهات دافئ بأكمام طويلة وقصّة مريحة.', 129, 'demo-dresses', ARRAY['https://cdn.dummyjson.com/product-images/tops/tartan-dress/1.webp','https://cdn.dummyjson.com/product-images/tops/tartan-dress/2.webp','https://cdn.dummyjson.com/product-images/tops/tartan-dress/3.webp','https://cdn.dummyjson.com/product-images/tops/tartan-dress/4.webp']::text[], FALSE, 4.3, 42, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "ss", "label": {"en": "S", "ar": "S"}}, {"id": "sm", "label": {"en": "M", "ar": "M"}}, {"id": "sl", "label": {"en": "L", "ar": "L"}}, {"id": "sxl", "label": {"en": "XL", "ar": "XL"}}]}]'),
  ('Summer Frock', 'فستان صيفي', 'demo-summer-frock', 'DEMO-04', 'Breezy summer frock in two colours.', 'فستان صيفي خفيف بلونين.', 99, 'demo-dresses', ARRAY['https://cdn.dummyjson.com/product-images/tops/blue-frock/1.webp','https://cdn.dummyjson.com/product-images/tops/blue-frock/2.webp','https://cdn.dummyjson.com/product-images/tops/blue-frock/3.webp','https://cdn.dummyjson.com/product-images/tops/blue-frock/4.webp']::text[], TRUE, 4.4, 45, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "ss", "label": {"en": "S", "ar": "S"}}, {"id": "sm", "label": {"en": "M", "ar": "M"}}, {"id": "sl", "label": {"en": "L", "ar": "L"}}]}, {"id": "ocolor", "name": {"en": "Colour", "ar": "اللون"}, "kind": "color", "values": [{"id": "cblue", "label": {"en": "Blue", "ar": "أزرق"}, "hex": "#3b82f6"}, {"id": "cpink", "label": {"en": "Pink", "ar": "وردي"}, "hex": "#f472b6"}]}]'),
  ('Grey Knit Dress', 'فستان تريكو رمادي', 'demo-grey-knit-dress', 'DEMO-05', 'Soft ribbed knit dress that you can dress up or down.', 'فستان تريكو مضلّع وناعم يناسب كل المناسبات.', 119, 'demo-dresses', ARRAY['https://cdn.dummyjson.com/product-images/tops/gray-dress/1.webp','https://cdn.dummyjson.com/product-images/tops/gray-dress/2.webp','https://cdn.dummyjson.com/product-images/tops/gray-dress/3.webp','https://cdn.dummyjson.com/product-images/tops/gray-dress/4.webp']::text[], FALSE, 4.3, 40, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "ss", "label": {"en": "S", "ar": "S"}}, {"id": "sm", "label": {"en": "M", "ar": "M"}}, {"id": "sl", "label": {"en": "L", "ar": "L"}}, {"id": "sxl", "label": {"en": "XL", "ar": "XL"}}]}, {"id": "ocolor", "name": {"en": "Colour", "ar": "اللون"}, "kind": "color", "values": [{"id": "cgrey", "label": {"en": "Grey", "ar": "رمادي"}, "hex": "#9ca3af"}, {"id": "cblack", "label": {"en": "Black", "ar": "أسود"}, "hex": "#111111"}]}]'),
  ('Golden Evening Heels', 'كعب سهرة ذهبي', 'demo-golden-evening-heels', 'DEMO-06', 'Elegant golden heels with a comfortable padded sole.', 'كعب ذهبي أنيق مع نعل مبطّن مريح.', 169, 'demo-shoes', ARRAY['https://cdn.dummyjson.com/product-images/womens-shoes/golden-shoes-woman/1.webp','https://cdn.dummyjson.com/product-images/womens-shoes/golden-shoes-woman/2.webp','https://cdn.dummyjson.com/product-images/womens-shoes/golden-shoes-woman/3.webp','https://cdn.dummyjson.com/product-images/womens-shoes/golden-shoes-woman/4.webp']::text[], TRUE, 4.4, 13, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "s36", "label": {"en": "36", "ar": "36"}}, {"id": "s37", "label": {"en": "37", "ar": "37"}}, {"id": "s38", "label": {"en": "38", "ar": "38"}}, {"id": "s39", "label": {"en": "39", "ar": "39"}}, {"id": "s40", "label": {"en": "40", "ar": "40"}}, {"id": "s41", "label": {"en": "41", "ar": "41"}}]}]'),
  ('Red Classic Pumps', 'حذاء أحمر كلاسيكي', 'demo-red-classic-pumps', 'DEMO-07', 'Classic red pumps with a mid heel for work and events.', 'حذاء أحمر كلاسيكي بكعب متوسط للعمل والمناسبات.', 139, 'demo-shoes', ARRAY['https://cdn.dummyjson.com/product-images/womens-shoes/red-shoes/1.webp','https://cdn.dummyjson.com/product-images/womens-shoes/red-shoes/2.webp','https://cdn.dummyjson.com/product-images/womens-shoes/red-shoes/3.webp','https://cdn.dummyjson.com/product-images/womens-shoes/red-shoes/4.webp']::text[], FALSE, 4.6, 12, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "s36", "label": {"en": "36", "ar": "36"}}, {"id": "s37", "label": {"en": "37", "ar": "37"}}, {"id": "s38", "label": {"en": "38", "ar": "38"}}, {"id": "s39", "label": {"en": "39", "ar": "39"}}, {"id": "s40", "label": {"en": "40", "ar": "40"}}]}]'),
  ('Everyday Flats', 'حذاء مسطّح يومي', 'demo-everyday-flats', 'DEMO-08', 'Light flats for walking all day.', 'حذاء مسطّح خفيف للمشي طوال اليوم.', 89, 'demo-shoes', ARRAY['https://cdn.dummyjson.com/product-images/womens-shoes/pampi-shoes/1.webp','https://cdn.dummyjson.com/product-images/womens-shoes/pampi-shoes/2.webp','https://cdn.dummyjson.com/product-images/womens-shoes/pampi-shoes/3.webp','https://cdn.dummyjson.com/product-images/womens-shoes/pampi-shoes/4.webp']::text[], FALSE, 4.4, 43, '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "s36", "label": {"en": "36", "ar": "36"}}, {"id": "s37", "label": {"en": "37", "ar": "37"}}, {"id": "s38", "label": {"en": "38", "ar": "38"}}, {"id": "s39", "label": {"en": "39", "ar": "39"}}, {"id": "s40", "label": {"en": "40", "ar": "40"}}, {"id": "s41", "label": {"en": "41", "ar": "41"}}]}, {"id": "ocolor", "name": {"en": "Colour", "ar": "اللون"}, "kind": "color", "values": [{"id": "cbeige", "label": {"en": "Beige", "ar": "بيج"}, "hex": "#d6c4a8"}, {"id": "cblack", "label": {"en": "Black", "ar": "أسود"}, "hex": "#111111"}]}]'),
  ('Black Leather Handbag', 'حقيبة يد جلد سوداء', 'demo-black-leather-handbag', 'DEMO-09', 'Structured handbag with a detachable strap.', 'حقيبة يد بتصميم أنيق وحزام قابل للفصل.', 199, 'demo-bags', ARRAY['https://cdn.dummyjson.com/product-images/womens-bags/women-handbag-black/1.webp','https://cdn.dummyjson.com/product-images/womens-bags/women-handbag-black/2.webp','https://cdn.dummyjson.com/product-images/womens-bags/women-handbag-black/3.webp']::text[], TRUE, 4.6, 60, '[{"id": "ocolor", "name": {"en": "Colour", "ar": "اللون"}, "kind": "color", "values": [{"id": "cblack", "label": {"en": "Black", "ar": "أسود"}, "hex": "#111111"}, {"id": "cbrown", "label": {"en": "Brown", "ar": "بني"}, "hex": "#7c4a2d"}]}]'),
  ('White Mini Backpack', 'حقيبة ظهر صغيرة بيضاء', 'demo-white-mini-backpack', 'DEMO-10', 'Compact faux-leather backpack for daily essentials.', 'حقيبة ظهر صغيرة من الجلد الصناعي لأغراضك اليومية.', 129, 'demo-bags', ARRAY['https://cdn.dummyjson.com/product-images/womens-bags/white-faux-leather-backpack/1.webp','https://cdn.dummyjson.com/product-images/womens-bags/white-faux-leather-backpack/2.webp','https://cdn.dummyjson.com/product-images/womens-bags/white-faux-leather-backpack/3.webp']::text[], FALSE, 4.6, 22, '[]')
) AS p(name, name_ar, slug, sku, d_en, d_ar, price, cat, images, featured, rating, reviews, options)
WHERE NOT EXISTS (SELECT 1 FROM public.products x WHERE x.slug = p.slug);

-- 3) One variant per size/colour combination (stock 2..9, a few sold out to show it).
INSERT INTO public.product_variants (product_id, option_values, price, stock, is_active, image_index, sort_order) VALUES
  ((SELECT id FROM public.products WHERE slug = 'demo-black-corset-dress'), ARRAY['ss']::text[], NULL, 8, TRUE, NULL, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-black-corset-dress'), ARRAY['sm']::text[], NULL, 0, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-black-corset-dress'), ARRAY['sl']::text[], NULL, 8, TRUE, NULL, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-black-corset-dress'), ARRAY['sxl']::text[], NULL, 0, TRUE, NULL, 3),
  ((SELECT id FROM public.products WHERE slug = 'demo-polka-dot-midi-dress'), ARRAY['ss']::text[], NULL, 4, TRUE, NULL, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-polka-dot-midi-dress'), ARRAY['sm']::text[], NULL, 0, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-polka-dot-midi-dress'), ARRAY['sl']::text[], NULL, 3, TRUE, NULL, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-tartan-dress'), ARRAY['ss']::text[], NULL, 5, TRUE, NULL, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-tartan-dress'), ARRAY['sm']::text[], NULL, 8, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-tartan-dress'), ARRAY['sl']::text[], NULL, 3, TRUE, NULL, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-tartan-dress'), ARRAY['sxl']::text[], NULL, 2, TRUE, NULL, 3),
  ((SELECT id FROM public.products WHERE slug = 'demo-summer-frock'), ARRAY['ss','cblue']::text[], NULL, 7, TRUE, 0, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-summer-frock'), ARRAY['ss','cpink']::text[], NULL, 5, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-summer-frock'), ARRAY['sm','cblue']::text[], NULL, 3, TRUE, 0, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-summer-frock'), ARRAY['sm','cpink']::text[], NULL, 2, TRUE, NULL, 3),
  ((SELECT id FROM public.products WHERE slug = 'demo-summer-frock'), ARRAY['sl','cblue']::text[], NULL, 4, TRUE, 0, 4),
  ((SELECT id FROM public.products WHERE slug = 'demo-summer-frock'), ARRAY['sl','cpink']::text[], NULL, 5, TRUE, NULL, 5),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['ss','cgrey']::text[], NULL, 3, TRUE, 0, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['ss','cblack']::text[], NULL, 2, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['sm','cgrey']::text[], NULL, 0, TRUE, 0, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['sm','cblack']::text[], NULL, 4, TRUE, NULL, 3),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['sl','cgrey']::text[], NULL, 9, TRUE, 0, 4),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['sl','cblack']::text[], NULL, 8, TRUE, NULL, 5),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['sxl','cgrey']::text[], NULL, 8, TRUE, 0, 6),
  ((SELECT id FROM public.products WHERE slug = 'demo-grey-knit-dress'), ARRAY['sxl','cblack']::text[], NULL, 6, TRUE, NULL, 7),
  ((SELECT id FROM public.products WHERE slug = 'demo-golden-evening-heels'), ARRAY['s36']::text[], NULL, 6, TRUE, NULL, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-golden-evening-heels'), ARRAY['s37']::text[], NULL, 9, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-golden-evening-heels'), ARRAY['s38']::text[], NULL, 6, TRUE, NULL, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-golden-evening-heels'), ARRAY['s39']::text[], NULL, 5, TRUE, NULL, 3),
  ((SELECT id FROM public.products WHERE slug = 'demo-golden-evening-heels'), ARRAY['s40']::text[], NULL, 4, TRUE, NULL, 4),
  ((SELECT id FROM public.products WHERE slug = 'demo-golden-evening-heels'), ARRAY['s41']::text[], NULL, 9, TRUE, NULL, 5),
  ((SELECT id FROM public.products WHERE slug = 'demo-red-classic-pumps'), ARRAY['s36']::text[], NULL, 4, TRUE, NULL, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-red-classic-pumps'), ARRAY['s37']::text[], NULL, 4, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-red-classic-pumps'), ARRAY['s38']::text[], NULL, 2, TRUE, NULL, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-red-classic-pumps'), ARRAY['s39']::text[], NULL, 5, TRUE, NULL, 3),
  ((SELECT id FROM public.products WHERE slug = 'demo-red-classic-pumps'), ARRAY['s40']::text[], NULL, 9, TRUE, NULL, 4),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s36','cbeige']::text[], NULL, 5, TRUE, 0, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s36','cblack']::text[], NULL, 9, TRUE, NULL, 1),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s37','cbeige']::text[], NULL, 5, TRUE, 0, 2),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s37','cblack']::text[], NULL, 2, TRUE, NULL, 3),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s38','cbeige']::text[], NULL, 2, TRUE, 0, 4),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s38','cblack']::text[], NULL, 7, TRUE, NULL, 5),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s39','cbeige']::text[], NULL, 8, TRUE, 0, 6),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s39','cblack']::text[], NULL, 3, TRUE, NULL, 7),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s40','cbeige']::text[], NULL, 6, TRUE, 0, 8),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s40','cblack']::text[], NULL, 3, TRUE, NULL, 9),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s41','cbeige']::text[], NULL, 6, TRUE, 0, 10),
  ((SELECT id FROM public.products WHERE slug = 'demo-everyday-flats'), ARRAY['s41','cblack']::text[], NULL, 8, TRUE, NULL, 11),
  ((SELECT id FROM public.products WHERE slug = 'demo-black-leather-handbag'), ARRAY['cblack']::text[], NULL, 3, TRUE, 0, 0),
  ((SELECT id FROM public.products WHERE slug = 'demo-black-leather-handbag'), ARRAY['cbrown']::text[], NULL, 2, TRUE, NULL, 1)
ON CONFLICT (product_id, option_values) DO NOTHING;

-- The bag without options keeps its own stock.
UPDATE public.products SET stock = 12 WHERE slug = 'demo-white-mini-backpack';

-- 4) Boutique branding + Arabic home texts (change anything later in Store → Settings / Landing).
UPDATE public.site_settings
SET content = content
  || jsonb_build_object('name', jsonb_build_object('en', 'Lana Boutique', 'ar', 'بوتيك لانا'))
  || jsonb_build_object('announcement', jsonb_build_object(
       'enabled', TRUE,
       'text', jsonb_build_object('en', 'Cash on delivery across the West Bank, Jerusalem and the 48 areas',
                                  'ar', 'الدفع عند الاستلام لكل مناطق الضفة والقدس والداخل'),
       'link', '/products'))
WHERE id;

UPDATE public.landing_sections SET content = jsonb_build_object(
  'en', jsonb_build_object('hero.eyebrow', 'Lana Boutique — Ramallah', 'hero.titleLine1', 'New season', 'hero.titleLine2', 'dresses', 'hero.titleAccent', 'made to shine.',
                           'hero.description', 'Dresses, shoes and bags picked for you. Order online, pay on delivery.', 'hero.shopNow', 'Shop the collection',
                           'image.hero', 'https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/1.webp'),
  'ar', jsonb_build_object('hero.eyebrow', 'بوتيك لانا — رام الله', 'hero.titleLine1', 'فساتين', 'hero.titleLine2', 'الموسم الجديد', 'hero.titleAccent', 'لتتألقي.',
                           'hero.description', 'فساتين وأحذية وحقائب مختارة لكِ. اطلبي أونلاين وادفعي عند الاستلام.', 'hero.shopNow', 'تسوّقي التشكيلة',
                           'image.hero', 'https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/1.webp'))
WHERE key = 'hero';

UPDATE public.landing_sections SET content = jsonb_build_object(
  'en', jsonb_build_object('home.marquee', E'New season\nCash on delivery\nSizes S to XL\nDelivery to all areas\nEasy exchange'),
  'ar', jsonb_build_object('home.marquee', E'الموسم الجديد\nالدفع عند الاستلام\nمقاسات من S إلى XL\nتوصيل لكل المناطق\nتبديل سهل'))
WHERE key = 'marquee';

COMMIT;

-- 5) OPTIONAL: show only the demo boutique (hides the other products, does not delete them).
-- UPDATE public.products SET is_active = FALSE WHERE sku IS DISTINCT FROM NULL AND sku NOT LIKE 'DEMO-%' AND is_active;
-- UPDATE public.products SET is_active = FALSE WHERE sku IS NULL AND is_active;
-- UPDATE public.categories SET is_active = FALSE WHERE slug NOT LIKE 'demo-%';

-- Check:
SELECT p.sku, p.name_ar, p.stock, count(v.*) AS variants
FROM public.products p LEFT JOIN public.product_variants v ON v.product_id = p.id
WHERE p.sku LIKE 'DEMO-%' GROUP BY p.sku, p.name_ar, p.stock ORDER BY p.sku;

-- REMOVE the demo later (orders that used demo products block the delete: archive those instead):
-- DELETE FROM public.products WHERE sku LIKE 'DEMO-%' AND id NOT IN (SELECT product_id FROM public.order_items);
-- UPDATE public.products SET is_active = FALSE WHERE sku LIKE 'DEMO-%';
-- DELETE FROM public.categories WHERE slug LIKE 'demo-%' AND id NOT IN (SELECT category_id FROM public.products WHERE category_id IS NOT NULL);
