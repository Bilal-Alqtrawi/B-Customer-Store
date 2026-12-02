-- =============================================================================
-- SAMPLE PRODUCTS (demo data, NOT a migration)
-- Run once in the Supabase SQL Editor. Safe to re-run: existing slugs are skipped.
-- All sample rows use a SKU starting with 'SAMPLE-' so they are easy to find and remove.
-- Images come from images.unsplash.com (already allowed in next.config.ts remotePatterns).
-- =============================================================================

BEGIN;

-- 1) Make sure the four store categories exist (matched by name, so existing ones are reused).
INSERT INTO public.categories (name, slug, description)
SELECT v.name, v.slug, v.description
FROM (VALUES
  ('Electronics',   'electronics',  'Sound, vision and everyday tech.'),
  ('Fashion',       'fashion',      'Accessories and pieces to wear.'),
  ('Home & Garden', 'home-garden',  'Objects for a calmer home.'),
  ('Sports',        'sports',       'Gear for moving well.')
) AS v(name, slug, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public.categories c WHERE lower(c.name) = lower(v.name)
)
ON CONFLICT (slug) DO NOTHING;

-- 2) Products. Category is looked up by name.
INSERT INTO public.products
  (name, slug, sku, description, long_description, price, stock, category_id,
   image_urls, is_active, is_featured, rating, review_count)
SELECT
  p.name, p.slug, p.sku, p.description, p.long_description, p.price, p.stock,
  (SELECT c.id FROM public.categories c WHERE lower(c.name) = lower(p.category) ORDER BY c.created_at LIMIT 1),
  ARRAY['https://images.unsplash.com/' || p.photo || '?q=80&w=1200&auto=format&fit=crop'],
  TRUE, p.featured, p.rating, p.reviews
FROM (VALUES
  -- name, slug, sku, description, long_description, price, stock, category, unsplash photo id, featured, rating, reviews
  ('Studio Wireless Headphones', 'studio-wireless-headphones', 'SAMPLE-001',
   'Closed-back headphones with deep, balanced sound and 30-hour battery.',
   'Soft memory-foam cushions, active noise cancelling and a foldable frame that fits in the included case.',
   189.00, 24, 'Electronics', 'photo-1505740420928-5e560c06d30e', TRUE, 4.8, 126),
  ('Heritage Chronograph Watch', 'heritage-chronograph-watch', 'SAMPLE-002',
   'A classic chronograph with a sapphire glass face and leather strap.',
   'Stainless steel case, water resistant to 50 m, with a hand-stitched Italian leather strap.',
   249.00, 12, 'Fashion', 'photo-1523275335684-37898b6baf30', TRUE, 4.9, 88),
  ('Instant Film Camera', 'instant-film-camera', 'SAMPLE-003',
   'Point, shoot and hold the moment a minute later.',
   'Automatic exposure, built-in flash and a selfie mirror. Uses standard instant film packs.',
   129.00, 18, 'Electronics', 'photo-1526170375885-4d8ecf77b99f', TRUE, 4.6, 64),
  ('Crimson Runner Sneakers', 'crimson-runner-sneakers', 'SAMPLE-004',
   'Lightweight running sneakers with a responsive foam sole.',
   'Breathable knit upper, cushioned heel and a grippy rubber outsole for road and track.',
   119.00, 30, 'Sports', 'photo-1542291026-7eec264c27ff', TRUE, 4.7, 210),
  ('Amber Tortoise Sunglasses', 'amber-tortoise-sunglasses', 'SAMPLE-005',
   'Hand-polished acetate frames with polarized lenses.',
   'UV400 protection, spring hinges and a soft case with a microfiber cloth.',
   89.00, 40, 'Fashion', 'photo-1572635196237-14b3f281503f', FALSE, 4.5, 47),
  ('Voyager Canvas Backpack', 'voyager-canvas-backpack', 'SAMPLE-006',
   'Waxed canvas backpack with leather details and a padded laptop sleeve.',
   'Fits a 15-inch laptop, water resistant, with brass hardware and hidden back pocket.',
   99.00, 22, 'Fashion', 'photo-1553062407-98eeb64c6a62', TRUE, 4.6, 73),
  ('Oud Noir Eau de Parfum', 'oud-noir-eau-de-parfum', 'SAMPLE-007',
   'Warm oud, amber and a hint of rose. 100 ml.',
   'A long-lasting evening scent: top notes of saffron, a heart of rose and a base of oud and amber.',
   145.00, 15, 'Fashion', 'photo-1541643600914-78b084683601', TRUE, 4.9, 154),
  ('Monstera in Ceramic Pot', 'monstera-in-ceramic-pot', 'SAMPLE-008',
   'An easy-going indoor plant in a matte stone-glazed pot.',
   'Arrives potted and ready. Likes bright, indirect light and water once a week.',
   59.00, 9, 'Home & Garden', 'photo-1485955900006-10f4d324d411', FALSE, 4.4, 31),
  ('Arc Brass Table Lamp', 'arc-brass-table-lamp', 'SAMPLE-009',
   'A brushed brass lamp with a warm, dimmable glow.',
   'Touch dimmer with three levels, linen shade, and a weighted marble base.',
   135.00, 7, 'Home & Garden', 'photo-1507473885765-e6ed057f782c', TRUE, 4.7, 39),
  ('Stoneware Coffee Mug Set', 'stoneware-coffee-mug-set', 'SAMPLE-010',
   'Set of two hand-glazed stoneware mugs, 350 ml each.',
   'Every glaze is slightly different. Dishwasher and microwave safe.',
   34.00, 50, 'Home & Garden', 'photo-1514228742587-6b1558fcca3d', FALSE, 4.5, 58),
  ('Insulated Steel Bottle', 'insulated-steel-bottle', 'SAMPLE-011',
   'Keeps drinks cold for 24 hours or hot for 12. 750 ml.',
   'Double-wall vacuum insulation, leak-proof lid and a powder-coated finish that will not sweat.',
   29.00, 60, 'Sports', 'photo-1602143407151-7111542de6e8', FALSE, 4.6, 92),
  ('Pro Training Kit', 'pro-training-kit', 'SAMPLE-012',
   'Adjustable dumbbells, resistance bands and a carry bag.',
   'Everything for a full home workout: two adjustable dumbbells (2-12 kg) and three resistance bands.',
   159.00, 0, 'Sports', 'photo-1517836357463-d25dfeac3438', FALSE, 4.3, 19),
  ('Saddle Leather Handbag', 'saddle-leather-handbag', 'SAMPLE-013',
   'Structured full-grain leather handbag with a detachable strap.',
   'Suede-lined interior with three pockets and a magnetic closure. Ages beautifully.',
   219.00, 11, 'Fashion', 'photo-1548036328-c9fa89d128fa', TRUE, 4.8, 66),
  ('Smart Fitness Band', 'smart-fitness-band', 'SAMPLE-014',
   'Heart rate, sleep and steps in a slim, 7-day-battery band.',
   'Water resistant, with workout modes and phone notifications. Works with iOS and Android.',
   69.00, 35, 'Electronics', 'photo-1571019613454-1cb2f99b2d8b', FALSE, 4.4, 142)
) AS p(name, slug, sku, description, long_description, price, stock, category, photo, featured, rating, reviews)
ON CONFLICT (slug) DO NOTHING;

COMMIT;

-- Check:
-- SELECT name, price, stock, is_featured FROM public.products WHERE sku LIKE 'SAMPLE-%' ORDER BY sku;

-- Remove the samples later (fails for any sample that already has orders, because
-- order_items uses ON DELETE RESTRICT; archive those with is_active = false instead):
-- DELETE FROM public.products WHERE sku LIKE 'SAMPLE-%';
