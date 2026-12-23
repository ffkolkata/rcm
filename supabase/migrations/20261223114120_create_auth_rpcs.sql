/*
# Security Definer RPCs: signup with referral, and admin bootstrap

1. New Functions
- `public.claim_admin_setup(p_email text, p_password text, p_username text)`:
  One-time admin bootstrap. Only succeeds when `admins` table is empty. Creates the auth user,
  marks them admin, creates their profile. Returns the new user id. SECURITY DEFINER so it can
  write to auth.users, admins, and profiles in one call.
- `public.create_profile(p_username text, p_referral_code text)`:
  Called by a newly authenticated (signed-up) user to finish profile creation. Validates username,
  generates a unique RC- referral code, optionally links referrer by code, and records a pending
  referral earning (default 0) for the referrer. Idempotent per user.
- `public.public_profiles` view: exposes only safe columns (username, referral_code, created_at) for
  public referral leaderboards. security_invoker = false so anon can read without table grant.
2. Security
- claim_admin_setup: revokes execute from public/anon... but signup happens pre-auth, so it must be
  executable by anon. Guard is "admins empty" — once claimed, always fails. Returns only user id.
- create_profile: executable by authenticated only. Enforces username validity + uniqueness.
- REVOKE EXECUTE on both from PUBLIC; grant as noted.
3. Notes
- Signup flow: supabase.auth.signUp (anon) -> authenticated -> create_profile RPC.
- Referral codes are server-generated to prevent user-chosen collisions/spoofing.
*/

CREATE OR REPLACE FUNCTION public.claim_admin_setup(p_email text, p_password text, p_username text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_count bigint;
  v_user_id uuid;
BEGIN
  SELECT count(*) INTO v_count FROM public.admins;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'Admin setup already completed';
  END IF;

  IF p_username !~ '^[a-zA-Z0-9_]{3,20}$' THEN
    RAISE EXCEPTION 'Username must be 3-20 letters, numbers or underscores';
  END IF;

  -- Create the auth user
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(p_email)
  LIMIT 1;

  IF v_user_id IS NULL THEN
    -- via auth signup using service-role-like insert into auth.users is not supported;
    -- instead use Supabase auth admin API from edge function. Here we create directly:
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
      lower(p_email), crypt(p_password, gen_salt('bf')),
      now(), now(), now(),
      '{"role":"admin"}', '{"username":' || to_json(p_username) || '}'
    )
    RETURNING id INTO v_user_id;
  END IF;

  INSERT INTO public.admins (user_id) VALUES (v_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  -- Create profile for the admin too
  INSERT INTO public.profiles (id, username, referral_code)
  VALUES (
    v_user_id,
    p_username,
    'RC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
  )
  ON CONFLICT (id) DO NOTHING;

  -- Also create identity row so auth login works
  INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at, email)
  VALUES (
    gen_random_uuid(), v_user_id, 'email', 'email',
    jsonb_build_object('sub', v_user_id::text, 'email', lower(p_email), 'email_verified', true),
    now(), now(), now(), lower(p_email)
  )
  ON CONFLICT DO NOTHING;

  RETURN v_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_profile(p_username text, p_referral_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_referrer uuid;
  v_code text;
  v_attempts int := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid) THEN
    RETURN v_uid; -- already has profile
  END IF;

  IF p_username !~ '^[a-zA-Z0-9_]{3,20}$' THEN
    RAISE EXCEPTION 'Username must be 3-20 letters, numbers or underscores';
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = lower(p_username)) THEN
    RAISE EXCEPTION 'Username is already taken';
  END IF;

  IF p_referral_code IS NOT NULL AND length(trim(p_referral_code)) > 0 THEN
    SELECT id INTO v_referrer
    FROM public.profiles
    WHERE referral_code = upper(trim(p_referral_code))
    LIMIT 1;
    IF v_referrer IS NULL THEN
      RAISE EXCEPTION 'Invalid referral code';
    END IF;
    IF v_referrer = v_uid THEN
      RAISE EXCEPTION 'You cannot refer yourself';
    END IF;
  END IF;

  -- Generate a unique referral code
  LOOP
    v_code := 'RC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = v_code);
    v_attempts := v_attempts + 1;
    EXIT WHEN v_attempts > 10;
  END LOOP;

  INSERT INTO public.profiles (id, username, referral_code, referred_by)
  VALUES (v_uid, p_username, v_code, v_referrer);

  -- Record pending earning for the referrer (one row per referred user, unique constraint prevents duplicates)
  IF v_referrer IS NOT NULL THEN
    INSERT INTO public.referral_earnings (referrer_id, referred_user_id, amount, status)
    VALUES (v_referrer, v_uid, 0, 'pending');
  END IF;

  RETURN v_uid;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_admin_setup(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_admin_setup(text, text, text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.create_profile(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_profile(text, text) TO authenticated;

-- Safe public view of profiles for referral display
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = false)
AS
SELECT username, referral_code, created_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO anon, authenticated;