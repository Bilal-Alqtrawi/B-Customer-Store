-- 009: bilingual product content + image gallery limit.
--
-- English stays in the existing columns (canonical, required by the admin):
--   name              = title (EN)
--   description       = short description (EN): cards, "About this item", SEO
--   long_description  = full description (EN): product page
-- Arabic twins are optional; the store falls back to English when empty.
--
-- image_urls is the gallery: at most 4 images, image_urls[1] is the cover.

alter table public.products
  add column if not exists name_ar             text,
  add column if not exists description_ar      text,
  add column if not exists long_description_ar text;

-- Keep only the first 4 images of older rows so the new check can be added.
update public.products
set image_urls = image_urls[1:4]
where cardinality(image_urls) > 4;

alter table public.products drop constraint if exists products_image_urls_max_4;
alter table public.products
  add constraint products_image_urls_max_4 check (cardinality(image_urls) <= 4);

-- Store search also matches the Arabic title.
create index if not exists idx_products_name_ar_trgm
  on public.products using gin (name_ar gin_trgm_ops);
