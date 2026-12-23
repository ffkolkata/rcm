/*
# Create is_admin helper function

1. New Functions
- `public.is_admin()` returns boolean. True when the current authenticated user's id exists in `public.admins`.
  - SECURITY DEFINER with locked search_path so it can read `admins` regardless of the caller's own policy on admins.
  - STABLE so it can be used in RLS policy checks.
2. Security
- REVOKE EXECUTE from PUBLIC/anon; GRANT EXECUTE to authenticated (used by RLS policies).
*/

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  RETURN EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid());
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;