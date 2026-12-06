-- =============================================================================
-- DEMO MULTI-CATEGORY (demo data, NOT a migration) - one demo for every kind of shop.
-- Run AFTER demo_boutique.sql (keeps its dresses / shoes / bags). Needs 008, 009, 010, 013.
-- Run once in the Supabase SQL Editor. Safe to re-run (existing slugs are skipped).
--   * store name back to the default "B-Customer", generic home texts
--   * 6 more categories: perfumes, makeup, skin care, accessories, watches, home decor, men
--   * 24 products (SKU 'DEMO-11..34'), some with sizes / variant prices, a few low or sold out
--   * home showcase = 8 featured products, one or two per category
-- Images: DummyJSON demo CDN (hot-linked). Product names are generic (no real brands).
-- =============================================================================

BEGIN;

-- 1) Categories (reused when the slug already exists).
INSERT INTO public.categories (name, slug, title_en, title_ar, is_active, image_url) VALUES
  ('Perfumes',    'demo-perfumes',    'Perfumes',    'عطور',           TRUE, 'https://cdn.dummyjson.com/product-images/fragrances/chanel-coco-noir-eau-de/1.webp'),
  ('Makeup',      'demo-makeup',      'Makeup',      'مكياج',          TRUE, 'https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/1.webp'),
  ('Skin care',   'demo-skincare',    'Skin care',   'عناية بالبشرة',  TRUE, 'https://cdn.dummyjson.com/product-images/skin-care/olay-ultra-moisture-shea-butter-body-wash/1.webp'),
  ('Accessories', 'demo-accessories', 'Accessories', 'إكسسوارات',      TRUE, 'https://cdn.dummyjson.com/product-images/womens-jewellery/green-crystal-earring/1.webp'),
  ('Watches',     'demo-watches',     'Watches',     'ساعات',          TRUE, 'https://cdn.dummyjson.com/product-images/womens-watches/watch-gold-for-women/1.webp'),
  ('Home decor',  'demo-home',        'Home decor',  'ديكور منزلي',    TRUE, 'https://cdn.dummyjson.com/product-images/home-decoration/table-lamp/1.webp'),
  ('Men',         'demo-men',         'Men',         'رجالي',          TRUE, 'https://cdn.dummyjson.com/product-images/mens-shirts/man-plaid-shirt/1.webp')
ON CONFLICT (slug) DO UPDATE SET title_ar = EXCLUDED.title_ar, is_active = TRUE;

-- 2) Products. img = DummyJSON folder, n = number of photos.
--    Products with options start at stock 0: their stock lives in the variants (step 3).
INSERT INTO public.products
  (name, name_ar, slug, sku, description, description_ar, long_description, long_description_ar,
   price, stock, category_id, image_urls, is_active, is_featured, rating, review_count, options)
SELECT p.name, p.name_ar, p.slug, p.sku, p.d_en, p.d_ar, p.d_en, p.d_ar, p.price, p.stock,
       (SELECT id FROM public.categories WHERE slug = p.cat),
       ARRAY(SELECT 'https://cdn.dummyjson.com/product-images/' || p.img || '/' || g || '.webp' FROM generate_series(1, p.n) g),
       TRUE, FALSE, p.rating, p.reviews, p.options::jsonb
FROM (VALUES
  -- Perfumes
  ('Noir Eau de Parfum', 'عطر نوار أو دو بارفان', 'demo-noir-parfum', 'DEMO-11', 'Deep, elegant evening scent with amber and rose notes.', 'عطر مسائي عميق وأنيق بنفحات العنبر والورد.', 249, 0, 'demo-perfumes', 'fragrances/chanel-coco-noir-eau-de', 3, 4.7, 38,
   '[{"id": "osize", "name": {"en": "Size", "ar": "الحجم"}, "kind": "size", "values": [{"id": "v50", "label": {"en": "50 ml", "ar": "50 مل"}}, {"id": "v100", "label": {"en": "100 ml", "ar": "100 مل"}}]}]'),
  ('Bloom Eau de Parfum', 'عطر بلوم الزهري', 'demo-bloom-parfum', 'DEMO-12', 'Soft floral perfume with jasmine and tuberose.', 'عطر زهري ناعم بالياسمين ومسك الروم.', 219, 9, 'demo-perfumes', 'fragrances/gucci-bloom-eau-de', 3, 4.5, 21, '[]'),
  ('Fresh Unisex Cologne', 'كولونيا منعشة للجنسين', 'demo-fresh-cologne', 'DEMO-13', 'Light citrus cologne for every day, for him and her.', 'كولونيا حمضيات خفيفة للاستخدام اليومي، للرجال والنساء.', 159, 15, 'demo-perfumes', 'fragrances/calvin-klein-ck-one', 3, 4.4, 54, '[]'),
  ('Shine Fruity Perfume', 'عطر شاين بالفواكه', 'demo-shine-perfume', 'DEMO-14', 'Bright fruity perfume with mango and white flowers.', 'عطر فواكه مشرق بالمانجا والزهور البيضاء.', 189, 4, 'demo-perfumes', 'fragrances/dolce-shine-eau-de', 3, 4.3, 17, '[]'),
  -- Makeup
  ('Eyeshadow Palette with Mirror', 'باليت ظلال عيون مع مرآة', 'demo-eyeshadow-palette', 'DEMO-15', 'Matte and shimmer shades in one palette, with a mirror.', 'ألوان مطفية ولامعة في باليت واحدة مع مرآة.', 79, 20, 'demo-makeup', 'beauty/eyeshadow-palette-with-mirror', 1, 4.8, 66, '[]'),
  ('Classic Red Lipstick', 'أحمر شفاه كلاسيكي', 'demo-red-lipstick', 'DEMO-16', 'Long-lasting creamy red lipstick.', 'أحمر شفاه كريمي أحمر يدوم طويلاً.', 45, 30, 'demo-makeup', 'beauty/red-lipstick', 1, 4.6, 81, '[]'),
  ('Lash Volume Mascara', 'ماسكارا لرموش كثيفة', 'demo-volume-mascara', 'DEMO-17', 'Volume and length without clumps.', 'كثافة وطول للرموش بدون تكتّل.', 39, 25, 'demo-makeup', 'beauty/essence-mascara-lash-princess', 1, 4.3, 47, '[]'),
  ('Red Nail Polish', 'طلاء أظافر أحمر', 'demo-red-nail-polish', 'DEMO-18', 'Glossy red nail polish that dries fast.', 'طلاء أظافر أحمر لامع وسريع الجفاف.', 25, 0, 'demo-makeup', 'beauty/red-nail-polish', 1, 4.2, 18, '[]'),
  -- Skin care
  ('Shea Butter Body Wash', 'غسول جسم بزبدة الشيا', 'demo-shea-body-wash', 'DEMO-19', 'Rich body wash that keeps skin soft.', 'غسول جسم غني يحافظ على نعومة البشرة.', 49, 14, 'demo-skincare', 'skin-care/olay-ultra-moisture-shea-butter-body-wash', 3, 4.5, 33, '[]'),
  ('Natural Herbal Hand Soap', 'صابون يدين طبيعي بالأعشاب', 'demo-herbal-hand-soap', 'DEMO-20', 'Gentle hand soap with natural plant extracts.', 'صابون يدين لطيف بخلاصات نباتية طبيعية.', 29, 22, 'demo-skincare', 'skin-care/attitude-super-leaves-hand-soap', 3, 4.2, 19, '[]'),
  ('Body and Face Lotion', 'لوشن للجسم والوجه', 'demo-body-face-lotion', 'DEMO-21', 'Light daily lotion that absorbs fast.', 'لوشن يومي خفيف وسريع الامتصاص.', 39, 3, 'demo-skincare', 'skin-care/vaseline-men-body-and-face-lotion', 3, 4.3, 26, '[]'),
  -- Accessories
  ('Green Crystal Earrings', 'حلق كريستال أخضر', 'demo-green-crystal-earrings', 'DEMO-22', 'Sparkling green crystal drop earrings.', 'حلق متدلٍّ بكريستال أخضر لامع.', 69, 7, 'demo-accessories', 'womens-jewellery/green-crystal-earring', 3, 4.6, 24, '[]'),
  ('Tropical Earrings', 'حلق استوائي ملوّن', 'demo-tropical-earrings', 'DEMO-23', 'Colourful, light earrings for summer.', 'حلق ملوّن وخفيف للصيف.', 49, 10, 'demo-accessories', 'womens-jewellery/tropical-earring', 3, 4.4, 15, '[]'),
  ('Black Sunglasses', 'نظارة شمسية سوداء', 'demo-black-sunglasses', 'DEMO-24', 'Classic black frame with UV protection.', 'إطار أسود كلاسيكي مع حماية من الأشعة.', 89, 12, 'demo-accessories', 'sunglasses/black-sun-glasses', 3, 4.5, 31, '[]'),
  -- Watches
  ('Gold Women Watch', 'ساعة نسائية ذهبية', 'demo-gold-women-watch', 'DEMO-25', 'Slim gold watch with a metal bracelet.', 'ساعة ذهبية رفيعة بسوار معدني.', 399, 5, 'demo-watches', 'womens-watches/watch-gold-for-women', 3, 4.7, 28, '[]'),
  ('Brown Leather Watch', 'ساعة بحزام جلد بني', 'demo-brown-leather-watch', 'DEMO-26', 'Classic watch with a brown leather strap.', 'ساعة كلاسيكية بحزام جلد بني.', 249, 8, 'demo-watches', 'mens-watches/brown-leather-belt-watch', 3, 4.5, 36, '[]'),
  -- Home decor
  ('Table Lamp', 'أباجورة طاولة', 'demo-table-lamp', 'DEMO-27', 'Warm light lamp for the bedroom or living room.', 'أباجورة بإضاءة دافئة لغرفة النوم أو الصالون.', 149, 6, 'demo-home', 'home-decoration/table-lamp', 1, 4.6, 22, '[]'),
  ('Decorative Plant', 'نبتة ديكور صناعية', 'demo-decorative-plant', 'DEMO-28', 'Artificial plant that never needs water.', 'نبتة صناعية لا تحتاج إلى سقاية.', 89, 11, 'demo-home', 'home-decoration/house-showpiece-plant', 3, 4.7, 40, '[]'),
  ('Family Tree Photo Frame', 'برواز صور شجرة العائلة', 'demo-family-photo-frame', 'DEMO-29', 'Photo frame for the whole family, a lovely gift.', 'برواز صور لكل العائلة، هدية جميلة.', 79, 9, 'demo-home', 'home-decoration/family-tree-photo-frame', 1, 4.5, 18, '[]'),
  ('Ceramic Plant Pot', 'أصيص نباتات سيراميك', 'demo-ceramic-plant-pot', 'DEMO-30', 'Simple ceramic pot for small plants.', 'أصيص سيراميك بسيط للنباتات الصغيرة.', 35, 20, 'demo-home', 'home-decoration/plant-pot', 4, 4.2, 27, '[]'),
  -- Men
  ('Plaid Shirt', 'قميص كاروهات رجالي', 'demo-plaid-shirt', 'DEMO-31', 'Cotton plaid shirt for every day.', 'قميص كاروهات قطني للاستخدام اليومي.', 119, 0, 'demo-men', 'mens-shirts/man-plaid-shirt', 4, 4.5, 34,
   '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "sm", "label": {"en": "M", "ar": "M"}}, {"id": "sl", "label": {"en": "L", "ar": "L"}}, {"id": "sxl", "label": {"en": "XL", "ar": "XL"}}, {"id": "sxxl", "label": {"en": "XXL", "ar": "XXL"}}]}]'),
  ('Blue and Black Check Shirt', 'قميص مربعات أزرق وأسود', 'demo-check-shirt', 'DEMO-32', 'Soft check shirt with a regular fit.', 'قميص مربعات ناعم بقصّة عادية.', 109, 0, 'demo-men', 'mens-shirts/blue-&-black-check-shirt', 4, 4.3, 21,
   '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "sm", "label": {"en": "M", "ar": "M"}}, {"id": "sl", "label": {"en": "L", "ar": "L"}}, {"id": "sxl", "label": {"en": "XL", "ar": "XL"}}]}]'),
  ('Retro Running Trainers', 'حذاء رياضي ريترو', 'demo-retro-trainers', 'DEMO-33', 'Light retro trainers with a cushioned sole.', 'حذاء رياضي ريترو خفيف بنعل مريح.', 279, 0, 'demo-men', 'mens-shoes/puma-future-rider-trainers', 4, 4.8, 57,
   '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "s40", "label": {"en": "40", "ar": "40"}}, {"id": "s41", "label": {"en": "41", "ar": "41"}}, {"id": "s42", "label": {"en": "42", "ar": "42"}}, {"id": "s43", "label": {"en": "43", "ar": "43"}}, {"id": "s44", "label": {"en": "44", "ar": "44"}}]}]'),
  ('White and Red Sneakers', 'سنيكرز أبيض وأحمر', 'demo-white-red-sneakers', 'DEMO-34', 'Everyday sneakers in white with red details.', 'سنيكرز يومي باللون الأبيض مع تفاصيل حمراء.', 249, 0, 'demo-men', 'mens-shoes/sports-sneakers-off-white-&-red', 4, 4.6, 39,
   '[{"id": "osize", "name": {"en": "Size", "ar": "المقاس"}, "kind": "size", "values": [{"id": "s40", "label": {"en": "40", "ar": "40"}}, {"id": "s41", "label": {"en": "41", "ar": "41"}}, {"id": "s42", "label": {"en": "42", "ar": "42"}}, {"id": "s43", "label": {"en": "43", "ar": "43"}}, {"id": "s44", "label": {"en": "44", "ar": "44"}}]}]')
) AS p(name, name_ar, slug, sku, d_en, d_ar, price, stock, cat, img, n, rating, reviews, options)
WHERE NOT EXISTS (SELECT 1 FROM public.products x WHERE x.slug = p.slug);

-- 3) Variants (perfume 100 ml has its own price; a few sizes sold out to show it).
INSERT INTO public.product_variants (product_id, option_values, price, stock, is_active, image_index, sort_order)
SELECT (SELECT id FROM public.products WHERE slug = v.slug), v.opts, v.price, v.stock, TRUE, NULL, v.ord
FROM (VALUES
  ('demo-noir-parfum', ARRAY['v50']::text[], NULL::numeric, 6, 0),
  ('demo-noir-parfum', ARRAY['v100']::text[], 349::numeric, 4, 1),
  ('demo-plaid-shirt', ARRAY['sm']::text[], NULL, 5, 0),
  ('demo-plaid-shirt', ARRAY['sl']::text[], NULL, 7, 1),
  ('demo-plaid-shirt', ARRAY['sxl']::text[], NULL, 0, 2),
  ('demo-plaid-shirt', ARRAY['sxxl']::text[], NULL, 3, 3),
  ('demo-check-shirt', ARRAY['sm']::text[], NULL, 4, 0),
  ('demo-check-shirt', ARRAY['sl']::text[], NULL, 6, 1),
  ('demo-check-shirt', ARRAY['sxl']::text[], NULL, 2, 2),
  ('demo-retro-trainers', ARRAY['s40']::text[], NULL, 3, 0),
  ('demo-retro-trainers', ARRAY['s41']::text[], NULL, 5, 1),
  ('demo-retro-trainers', ARRAY['s42']::text[], NULL, 6, 2),
  ('demo-retro-trainers', ARRAY['s43']::text[], NULL, 0, 3),
  ('demo-retro-trainers', ARRAY['s44']::text[], NULL, 2, 4),
  ('demo-white-red-sneakers', ARRAY['s40']::text[], NULL, 4, 0),
  ('demo-white-red-sneakers', ARRAY['s41']::text[], NULL, 4, 1),
  ('demo-white-red-sneakers', ARRAY['s42']::text[], NULL, 7, 2),
  ('demo-white-red-sneakers', ARRAY['s43']::text[], NULL, 5, 3),
  ('demo-white-red-sneakers', ARRAY['s44']::text[], NULL, 1, 4)
) AS v(slug, opts, price, stock, ord)
ON CONFLICT (product_id, option_values) DO NOTHING;

-- 4) Home showcase: exactly these 8 are featured (one or two per category).
UPDATE public.products
SET is_featured = (sku IN ('DEMO-01', 'DEMO-09', 'DEMO-11', 'DEMO-15', 'DEMO-25', 'DEMO-27', 'DEMO-31', 'DEMO-33'))
WHERE is_featured OR sku IN ('DEMO-01', 'DEMO-09', 'DEMO-11', 'DEMO-15', 'DEMO-25', 'DEMO-27', 'DEMO-31', 'DEMO-33');

-- 5) Back to the B-Customer brand: no custom name (falls back to "B-Customer"),
--    generic hero + marquee texts (empty content = the built-in defaults).
UPDATE public.site_settings
SET content = (content - 'name')
  || jsonb_build_object('announcement', jsonb_build_object(
       'enabled', TRUE,
       'text', jsonb_build_object('en', 'Cash on delivery across the West Bank, Jerusalem and the 48 areas',
                                  'ar', 'الدفع عند الاستلام لكل مناطق الضفة والقدس والداخل'),
       'link', '/products'))
WHERE id;

UPDATE public.landing_sections SET content = '{}'::jsonb WHERE key IN ('hero', 'marquee');

COMMIT;

-- Check: products per demo category.
SELECT c.title_ar, count(p.*) AS products, count(p.*) FILTER (WHERE p.is_featured) AS featured
FROM public.categories c LEFT JOIN public.products p ON p.category_id = c.id AND p.is_active
WHERE c.slug LIKE 'demo-%' GROUP BY c.title_ar ORDER BY c.title_ar;

-- REMOVE later: same as demo_boutique.sql (sku LIKE 'DEMO-%', slug LIKE 'demo-%').
