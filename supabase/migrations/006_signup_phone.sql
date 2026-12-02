-- =============================================================================
-- 006: keep the phone number entered on store sign-up.
-- The store sends { full_name, phone_number } as user metadata; before this,
-- handle_new_user() only copied full_name and avatar_url.
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url, phone_number, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    NEW.raw_user_meta_data->>'avatar_url',
    NULLIF(left(trim(NEW.raw_user_meta_data->>'phone_number'), 30), ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.carts (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
