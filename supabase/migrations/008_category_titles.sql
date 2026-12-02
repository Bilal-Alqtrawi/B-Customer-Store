-- 008: bilingual category titles (store shows title_ar on /ar, title_en on /en).
-- `name` stays as the canonical English name (sorting, slug, admin search) and
-- the admin keeps title_en equal to it.

alter table public.categories
  add column if not exists title_en text,
  add column if not exists title_ar text;

update public.categories set title_en = name where title_en is null;

-- Arabic titles for the demo categories (only when still empty).
update public.categories set title_ar = case lower(name)
    when 'electronics' then 'إلكترونيات'
    when 'fashion'     then 'أزياء'
    when 'clothing'    then 'ملابس'
    when 'home'        then 'المنزل'
    when 'home & living' then 'المنزل والمعيشة'
    when 'beauty'      then 'الجمال'
    when 'accessories' then 'إكسسوارات'
    when 'sports'      then 'رياضة'
    when 'books'       then 'كتب'
    else title_ar end
where title_ar is null;
